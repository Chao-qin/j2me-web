// 家园/温泉数据（r=51 type=1 仓库 / type=2 温泉；r=52 温泉可领物品）。
//
// 客户端只有这两个请求构造点（全工程无第二处 r=51/52）：
//   ai.a((byte)1) → r=51&type=1&pid（bi.java:9026 浏览家园仓库）
//   ai.a((byte)2) → r=51&type=2&pid（bi.java:9075 升级温泉）
//   ai.I()        → r=52&pid（bi.java:9082 领取温泉物品）
// 响应：ai.m @ ai.java:2976（bt）/ ai.l @ ai.java:2951（id+名称列表）。
import * as items from './items.js';

export const SPA_ITEMS = [
  { id: 20001, name: '金创药' },
  { id: 20002, name: '凝神丹' },
];

// 家园仓库基础容量 + 每级增量（客户端窗口 219 用 `ai.aT` 判断「仓库已满」）。
export const WAREHOUSE_BASE_CAPACITY = 20;
export const WAREHOUSE_CAPACITY_PER_LEVEL = 10;

export function homeOf(player) {
  if (!player) return null;
  if (!player.home || typeof player.home !== 'object') {
    player.home = { warehouseLevel: 1, spaLevel: 1, lastSpaDay: '' };
  }
  player.home.warehouseLevel ||= 1;
  player.home.spaLevel ||= 1;
  if (player.home.lastSpaDay == null) player.home.lastSpaDay = '';
  if (!Array.isArray(player.home.warehouse)) player.home.warehouse = [];
  return player.home;
}

/** 家园仓库容量：基础 20 + 每级 10（xhome_upgrade1 升一级多 10 格）。 */
export function warehouseCapacity(player) {
  const h = homeOf(player);
  const level = Math.max(1, Number(h?.warehouseLevel) || 1);
  return WAREHOUSE_BASE_CAPACITY + (level - 1) * WAREHOUSE_CAPACITY_PER_LEVEL;
}

/** 家园仓库里的物品行（uid 同时给客户端数字 af 和字符串 uid）。 */
export function warehouseOf(player) {
  const h = homeOf(player);
  if (!h) return [];
  h.warehouseSeq = Math.max(0, Math.trunc(Number(h.warehouseSeq) || 0));
  return h.warehouse;
}

/**
 * r=49（ai.n @ ai.java:3006）行：客户端每条先读 i32 uid（bu.af），再读 bu。
 * 这里按 bagRowsOf 生成完整 bu，再把 slot 改成仓库下标、补 uidNum。
 */
export function warehouseRows(player) {
  const wh = warehouseOf(player);
  // ★ bu.af = uidNum：客户端 `xhomestore_get <uid>` 用它取回（bi.java:15485）。
  //   老存档/手工数据的仓库行没有 uidNum → r=49 全发 0，取回永远只能取第一条。
  //   这里按 warehouseSeq backfill 成唯一正整数。
  let seq = Math.max(0, Math.trunc(Number(player?.home?.warehouseSeq) || 0));
  for (const row of wh) {
    if (!(Number(row.uidNum) > 0)) row.uidNum = ++seq;
  }
  if (player?.home && seq !== Math.trunc(Number(player.home.warehouseSeq) || 0)) {
    player.home.warehouseSeq = seq;
  }
  const rows = items.bagRowsOf({ bag: wh, worn: {} });
  return rows.map((row, i) => ({
    ...row,
    slot: i,
    uidNum: Number(wh[i]?.uidNum) || 0,
  }));
}

/** xhomestore_put <slot> <defId>：背包 → 家园仓库（整叠移动）。 */
export function putToWarehouse(player, slot, defId) {
  const wh = warehouseOf(player);
  if (!wh) return { ok: false, reason: 'no_player' };
  if (wh.length >= warehouseCapacity(player)) return { ok: false, reason: 'warehouse_full' };
  const bag = Array.isArray(player.bag) ? player.bag : [];
  const wantSlot = Number(slot);
  const wantDef = Number(defId);
  let idx = bag.findIndex((row, i) => (20 + i) === wantSlot && Number(row.defId) === wantDef);
  if (idx < 0) idx = bag.findIndex(row => Number(row.defId) === wantDef);
  if (idx < 0) return { ok: false, reason: 'not_in_bag', defId: wantDef };
  const source = bag[idx];
  const count = Math.max(1, Number(source.count) || 1);
  if (!items.removeItem(player, source.uid, count)) return { ok: false, reason: 'remove_failed' };
  const h = homeOf(player);
  h.warehouseSeq = Math.max(0, Math.trunc(Number(h.warehouseSeq) || 0)) + 1;
  wh.push({
    uid: `wh_${player.id}_${h.warehouseSeq}`,
    uidNum: h.warehouseSeq,
    defId: wantDef,
    count,
    at: Date.now(),
  });
  return {
    ok: true, defId: wantDef, count, uidNum: h.warehouseSeq,
    warehouseCount: wh.length, capacity: warehouseCapacity(player),
  };
}

/** xhomestore_get <af>：家园仓库 → 背包。 */
export function takeFromWarehouse(player, uidNum) {
  const wh = warehouseOf(player);
  if (!wh) return { ok: false, reason: 'no_player' };
  const id = Number(uidNum) || 0;
  const i = wh.findIndex(row => Number(row.uidNum) === id);
  if (i < 0) return { ok: false, reason: 'not_in_warehouse', uidNum: id };
  const row = wh[i];
  items.addItem(player, row.defId, Number(row.count) || 1);
  wh.splice(i, 1);
  return {
    ok: true, defId: Number(row.defId), count: Number(row.count) || 1,
    warehouseCount: wh.length, capacity: warehouseCapacity(player),
  };
}

/** xhome_register <pid>：申请/登记幸福窝（家园）。 */
export function registerHome(player) {
  const h = homeOf(player);
  if (!h) return { ok: false, reason: 'no_player' };
  if (h.registered) return { ok: false, reason: 'already_registered' };
  h.registered = true;
  h.registeredAt = Date.now();
  return { ok: true, warehouseLevel: h.warehouseLevel, spaLevel: h.spaLevel };
}

/** 温泉每日领一次；返回结果（由 xcommands 包成统一响应）。 */
export function claimSpaItem(player, id, addItem) {
  const h = homeOf(player);
  if (!h) return { ok: false, reason: 'no_player' };
  const def = SPA_ITEMS.find(x => Number(x.id) === Number(id)) || SPA_ITEMS[0];
  const day = new Date().toISOString().slice(0, 10);
  if (h.lastSpaDay === day) return { ok: false, reason: 'already_today', defId: def.id };
  addItem(player, def.id, 1);
  h.lastSpaDay = day;
  return { ok: true, defId: def.id, name: def.name, count: 1, day };
}
