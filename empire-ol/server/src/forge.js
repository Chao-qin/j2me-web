// 锻造 / r=108 配方列表 + ce type15 e=7 制作
//
// 客户端证据：
//   bi.java:5816   NPC 窗口码 `ai.k(s2)==10`（4800..4899）→ `ai.x(s2)` = r=108&shop=<code>
//   bi.java:7232   响应 `ai.d(byte[])`（ai.java:4027）→ cc(169) 窗口「锻造物品」(av.d(977))
//   cc.java:164    j==169 时显示 `av.d(977)+":"+cb.c(true)`（锻造需求：材料/价格/耗时）
//   bi.java:17682  锻造按钮 → `ce.b((byte)7, 0, ai.u, ai.M, n2, pid)`（n2 = 配方下标）
//   ai.java:4027  cb 行 = bu + 3 组材料(id/name/count) + 三币价格 as/at/au
//
// 本模块只做「配方 → 扣材料/三币 → 产出」；成品直接进背包，客户端靠
// xalter_bag_change / ce type14 e=1 / xalter_money* 增量刷新（不走静默）。
import * as items from './items.js';
import * as economy from './economy.js';
import { world } from './world.js';
import * as push from './push.js';

/** 内容包 catalogs.forge：{ id:成品, materials:[{id,count}], gold/silver/copper } */
export function recipes() {
  const list = world.catalogs()?.forge;
  return Array.isArray(list) ? list : [];
}

/** 合成（r=76、cc(135)，菜单 av.d(885)）。 */
export function synthRecipes() {
  const list = world.catalogs()?.synth;
  return Array.isArray(list) ? list : [];
}

function matSlot(row, n, id, count) {
  row[['aj', 'am', 'ap'][n]] = Number(id) || 0;
  row[['ak', 'an', 'aq'][n]] = items.catalogDef(id).name || '';
  row[['al', 'ao', 'ar'][n]] = Number(count) || 1;
}

/** r=108 行：bu 是成品，材料最多 3 组（cb.c(true) 按 aj/am/ap 显示）。 */
export function recipeRows() {
  return rowsOf(recipes());
}

export function synthRows() {
  return rowsOf(synthRecipes());
}

function rowsOf(list) {
  return list.map((rec) => {
    const def = items.catalogDef(rec.id);
    const row = {
      id: Number(rec.id) || 0,
      name: def.name || rec.name || '',
      desc: def.desc || '',
      type: Number(def.type) || 0,
      count: 1,
      n: 1,
      as: Math.max(0, Number(rec.gold) || 0),
      at: Math.max(0, Number(rec.silver) || 0),
      au: Math.max(0, Number(rec.copper) || 0),
      aj: 0, ak: '', al: 0,
      am: 0, an: '', ao: 0,
      ap: 0, aq: '', ar: 0,
    };
    (rec.materials || []).slice(0, 3).forEach((m, i) => matSlot(row, i, m.id, m.count));
    return row;
  });
}

function countInBag(player, defId) {
  return (player?.bag || [])
    .filter(r => Number(r.defId) === Number(defId))
    .reduce((a, r) => a + (Number(r.count) || 0), 0);
}

/** ce type15 e=7：按配方下标制作。返回 {ok, reason}；推送由 items/economy 自动发出。 */
export function craft(player, index) {
  return craftRecipe(player, recipes()[Math.trunc(Number(index) || 0)], 'forge');
}

export function craftSynth(player, index) {
  return craftRecipe(player, synthRecipes()[Math.trunc(Number(index) || 0)], 'synth');
}

function craftRecipe(player, rec, kind = 'forge') {
  if (!rec) return { ok: false, reason: 'recipe_not_found' };
  const mats = (rec.materials || []).slice(0, 3);
  for (const m of mats) {
    const need = Math.max(1, Number(m.count) || 1);
    const have = countInBag(player, m.id);
    if (have < need) {
      return { ok: false, reason: 'missing_material', defId: Number(m.id), need, have };
    }
  }
  const price = {
    gold: Math.max(0, Number(rec.gold) || 0),
    silver: Math.max(0, Number(rec.silver) || 0),
    copper: Math.max(0, Number(rec.copper) || 0),
  };
  const pay = economy.recordMoney(player, {
    gold: -price.gold, silver: -price.silver, copper: -price.copper,
  }, { reason: kind, ref: `${kind}:${rec.id}:${player.id}:${Date.now()}` });
  if (!pay.ok) return pay;

  for (const m of mats) {
    let left = Math.max(1, Number(m.count) || 1);
    while (left > 0) {
      const row = (player.bag || []).find(r => Number(r.defId) === Number(m.id) && Number(r.count) > 0);
      if (!row) break;
      const take = Math.min(left, Number(row.count) || 1);
      items.removeItem(player, row.uid, take);
      left -= take;
    }
  }
  items.addItem(player, rec.id, 1);
  const name = items.catalogDef(rec.id).name || rec.name || '';
  try { push.notify(player.id, `${kind === 'synth' ? '合成' : '锻造'}成功：${name}`, { name: kind === 'synth' ? '合成' : '锻造' }); } catch { /* 通知失败不影响产出 */ }
  return { ok: true, defId: Number(rec.id) || 0, name, price };
}
