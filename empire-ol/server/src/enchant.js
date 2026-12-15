// 附魔 / 消除附魔（ce type20 e=5/e=6）
//
// 客户端证据：
//   w.java:618-621  装备详情菜单加入「附魔」(887) /「消除附魔」(886)
//   bi.java:9672    附魔列表：只列背包 20..49 槽里 defId 44000..44999 的卷轴
//   bi.java:14515   j=137 → `ce.a((byte)5, 装备槽, 卷轴槽, 装备id, 卷轴id, pid)`（type20）
//   bi.java:17200   消除附魔要求背包有 46587；`ce.a((byte)6, 卷轴槽, 装备槽, 卷轴id, 装备id, pid)`
//   ai.java:1246    bu 的附魔字段 ag/ah/ai（bagRowsOf 下发）
import * as items from './items.js';
import { recordMoney } from './economy.js';

const SCROLL_MIN = 44000;
const SCROLL_MAX = 45000;
export const REMOVE_SCROLL_ID = 46587;

function rowAt(player, slot, defId) {
  const bag = player?.bag || [];
  const idx = Number(slot) >= 20 ? Number(slot) - 20 : -1;
  if (idx >= 0 && bag[idx] && Number(bag[idx].defId) === Number(defId)) return bag[idx];
  return bag.find(r => Number(r.defId) === Number(defId) && Number(r.count) > 0) || null;
}

function isEnchantScroll(def) {
  const id = Number(def?.id) || 0;
  return (id >= SCROLL_MIN && id < SCROLL_MAX) || Number(def?.enchantId) > 0;
}

/** e=5：把卷轴的附魔写到装备行（ag=enchantId, ah=value, ai=extra），消耗 1 张。 */
export function apply(player, itemSlot, scrollSlot, itemId, scrollId) {
  const item = rowAt(player, itemSlot, itemId);
  const scroll = rowAt(player, scrollSlot, scrollId);
  if (!item || !scroll) return { ok: false, reason: 'not_in_bag' };
  const sdef = items.catalogDef(scroll.defId);
  if (!isEnchantScroll(sdef)) return { ok: false, reason: 'not_scroll' };
  if (items.isWorn(player, scroll.uid)) return { ok: false, reason: 'scroll_worn' };
  const enchantId = Number(sdef.enchantId ?? sdef.attr1Id ?? 0) || 0;
  const enchantValue = Number(sdef.enchantValue ?? sdef.attr1Val ?? 0) || 0;
  if (!enchantId || !enchantValue) return { ok: false, reason: 'bad_scroll' };
  item.enchantId = enchantId;
  item.enchantValue = enchantValue;
  item.enchantExtra = Math.trunc(Number(item.enchantExtra) || 0);
  if (!items.removeItem(player, scroll.uid, 1)) return { ok: false, reason: 'consume_failed' };
  return {
    ok: true, kind: 'enchant', itemId: Number(item.defId), scrollId: Number(scroll.defId),
    enchantId, enchantValue,
  };
}

/**
 * ce type14 e=14：分解装备（bi.java:17675，av.d(884)「分解装备」）。
 * - 费用 = items.decomposeCostOf(def) 铜币，与客户端 bu.B 同源；
 * - 扣铜后删除装备，产物见 items.decomposeYieldOf（内容可配 decomposeTo）。
 */
export function decompose(player, slot, itemId) {
  const item = rowAt(player, slot, itemId);
  if (!item) return { ok: false, reason: 'not_in_bag' };
  const def = items.catalogDef(item.defId);
  if (items.kindOf(def) !== items.KIND.EQUIP) return { ok: false, reason: 'not_equipment' };
  if (items.isWorn(player, item.uid)) return { ok: false, reason: 'equipment_worn' };
  const cost = items.decomposeCostOf(def);
  const pay = recordMoney(player, { copper: -cost }, { reason: 'equip_decompose', ref: `decompose:${player.id}:${item.uid}` });
  if (!pay.ok) return { ok: false, reason: pay.reason || 'insufficient_copper', cost };
  const yields = items.decomposeYieldOf(def);
  if (!items.removeItem(player, item.uid, 1)) return { ok: false, reason: 'remove_failed' };
  const got = [];
  for (const y of yields) {
    items.addItem(player, y.defId, y.count);
    got.push({ defId: y.defId, count: y.count });
  }
  return {
    ok: true, kind: 'item_decompose', defId: Number(def.id), cost,
    materials: got, copper: Number(pay.balance?.copper) || 0,
  };
}

/** e=6：消耗 46587，清空装备行的附魔字段。 */
export function remove(player, scrollSlot, itemSlot, scrollId, itemId) {
  const scroll = rowAt(player, scrollSlot, scrollId);
  const item = rowAt(player, itemSlot, itemId);
  if (!scroll || Number(scroll.defId) !== REMOVE_SCROLL_ID) return { ok: false, reason: 'need_remove_scroll' };
  if (!item) return { ok: false, reason: 'not_in_bag' };
  if (!item.enchantId && !item.enchantValue) return { ok: false, reason: 'not_enchanted' };
  item.enchantId = 0;
  item.enchantValue = 0;
  item.enchantExtra = 0;
  if (!items.removeItem(player, scroll.uid, 1)) return { ok: false, reason: 'consume_failed' };
  return { ok: true, kind: 'enchant_remove', itemId: Number(item.defId), scrollId: REMOVE_SCROLL_ID };
}
