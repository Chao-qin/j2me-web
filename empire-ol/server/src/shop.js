// 商店买卖 + 金币扣减（经济闭环第一块）。
//
// 商品目录来自 world.json 的 catalogs.shops → 运行时 map.shopItems：
//   { id, name, price, n, v1: price, ... }
// 购买/出售都通过 economy 记账，ref 相同幂等。
import * as items from './items.js';
import { spendGold, findLedgerByRef, goldOf, recordMoney, moneyOf } from './economy.js';
import { liveops } from './liveopsStore.js';

const MAX_COUNT = 99;

/** 商店库存：内容里的 stock/restockSec 生效；未配置 = 无限。 */
export function stockOf(map, row, now = Date.now()) {
  if (row?.stock == null) return null;
  const key = `${map?.id ?? 0}:${row.id}`;
  const max = Math.max(0, Math.trunc(Number(row.stock) || 0));
  const periodMs = Math.max(0, Number(row.restockSec) || 0) * 1000;
  const saved = liveops.state.shopStock?.[key];
  if (!saved) return { key, count: max, at: now, max };
  let count = Math.max(0, Math.trunc(Number(saved.count) || 0));
  let at = Number(saved.at) || now;
  if (periodMs > 0 && now - at >= periodMs && count < max) {
    const steps = Math.floor((now - at) / periodMs);
    count = Math.min(max, count + steps * max);
    at += steps * periodMs;
  }
  return { key, count, at, max };
}

function shopRows(map) {
  return Array.isArray(map?.shopItems) ? map.shopItems : [];
}

/**
 * 三段价（金/银/铜）：客户端商店行 `cb` 的 as/at/au，购买时逐项本地扣
 * （ce.java:1419-1445）。
 */
export function pricesOf(map, defId) {
  const row = shopRows(map).find(x => Number(x.id) === Number(defId));
  if (!row) {
    const def = items.catalogDef(defId);
    return { gold: Math.max(0, Math.floor(Number(def?.price ?? 1) || 1)), silver: 0, copper: 0 };
  }
  const pick = (...vals) => {
    for (const v of vals) if (v != null) return Math.max(0, Math.floor(Number(v) || 0));
    return 0;
  };
  // cb 的价格字段是 as/at/au（ai.java:4056-4058）；v1/v2/v3 是 r=80 的
  // 商品行字段（v2/v3 另有含义，不能当银/铜价）。
  return {
    gold: pick(row.as, row.v1, row.price, 0),
    silver: pick(row.at, 0),
    copper: pick(row.au, 0),
  };
}

/** 兼容旧调用：金币单价。 */
export function priceOf(map, defId) {
  return pricesOf(map, defId).gold;
}

/**
 * 材料需求：cb 行三段 `aj/ak/al`、`am/an/ao`、`ap/aq/ar`（id/名/数量）。
 * 客户端 e=6 购买前按这些字段校验并扣背包（ce.java:1431-1445）。
 */
export function materialsOf(map, defId) {
  const row = shopRows(map).find(x => Number(x.id) === Number(defId));
  if (!row) return [];
  const out = [];
  for (const [idKey, cntKey] of [['aj', 'al'], ['am', 'ao'], ['ap', 'ar']]) {
    const id = Math.trunc(Number(row[idKey]) || 0);
    const count = Math.trunc(Number(row[cntKey]) || 0);
    if (id > 0 && count > 0) out.push({ defId: id, count });
  }
  return out;
}

export function listShop(map, player = null) {
  return shopRows(map).map(row => {
    const stock = stockOf(map, row);
    return {
      id: Number(row.id),
      defId: Number(row.id),
      name: row.name ?? '',
      desc: row.desc ?? '',
      price: priceOf(map, row.id),
      count: Number(row.n ?? row.count ?? 1) || 1,
      stock: stock ? stock.count : null,
      restockSec: Number(row.restockSec) || 0,
      owned: player ? Number(items.findInBagByDefId(player, row.id)?.count ?? 0) : 0,
      raw: row,
    };
  });
}

function normCount(count) {
  return Math.max(1, Math.min(MAX_COUNT, Math.trunc(Number(count) || 1)));
}

/**
 * 购买：扣金币 → 进背包。
 * @returns {{ok:boolean, reason?:string, total?:number, entry?:object, item?:object, gold?:number}}
 */
export function buy(player, map, { defId, count = 1, ref = null } = {}) {
  const id = Number(defId) || 0;
  const n = normCount(count);
  const row = shopRows(map).find(x => Number(x.id) === id);
  if (!row) return { ok: false, reason: 'not_for_sale' };
  if (ref != null) {
    const existing = findLedgerByRef(player, ref);
    if (existing) return { ok: true, duplicate: true, total: -existing.delta, entry: existing, gold: goldOf(player) };
  }
  const stock = stockOf(map, row);
  if (stock && stock.count < n) return { ok: false, reason: 'out_of_stock', stock: stock.count };
  const unit = pricesOf(map, id);
  const total = unit.gold * n;
  const silver = unit.silver * n;
  const copper = unit.copper * n;
  // 材料校验（客户端同一套：aj/al、am/ao、ap/ar）
  const mats = materialsOf(map, id).map(m => ({ defId: m.defId, count: m.count * n }));
  for (const m of mats) {
    const have = items.findInBagByDefId(player, m.defId);
    if (!have || Number(have.count) < m.count) {
      return { ok: false, reason: 'insufficient_material', need: m, total, gold: goldOf(player) };
    }
  }
  // ★ 三段价一次扣：任一币种不足整体失败（不做部分扣款），与客户端本地扣减同口径。
  const pay = recordMoney(player, { gold: -total, silver: -silver, copper: -copper }, {
    reason: 'shop_buy', ref: ref ?? `shop_buy:${id}:${Date.now()}`,
  });
  if (!pay.ok) return { ok: false, reason: pay.reason, total, gold: goldOf(player) };
  for (const m of mats) {
    const have = items.findInBagByDefId(player, m.defId);
    if (have) items.removeItem(player, have.uid, m.count);
  }
  if (stock) {
    if (!liveops.state.shopStock) liveops.state.shopStock = {};
    liveops.state.shopStock[stock.key] = { count: stock.count - n, at: stock.at };
    liveops.save();
  }
  const item = items.addItem(player, id, n);
  items.syncPlayerRows(player);
  return {
    ok: true, total, silverPaid: silver, copperPaid: copper, materials: mats,
    entry: pay.entry, item, gold: goldOf(player),
  };
}

// ── 农场商店（shop id 3000..3999）──────────────────────────────────
// 客户端证据：r=80 的 id 走 `ai.j(id)`（=3000..3999）时，三段价只读第三个数
// 作为 `bu.Y`（农场点单价，ai.java:4745-4753）；购买校验/本地扣减、
// 出售本地加点见 ce.java:1277-1284 / 1291-1294。农场所属玩家必须有 farm。
export function isFarmShopId(id) {
  const n = Math.trunc(Number(id) || 0);
  return n >= 3000 && n <= 3999;
}

/** 农场点单价：内容 `farmPoints` 优先，退回 `v3`/`price`（与 r=80 第三个 i32 同源）。 */
export function farmPriceOf(map, defId) {
  const row = shopRows(map).find(x => Number(x.id) === Number(defId));
  if (!row) return 0;
  return Math.max(0, Math.trunc(Number(row.farmPoints ?? row.v3 ?? row.price ?? 0) || 0));
}

/** 农场点购买：扣 farm.points → 进背包（镜像 ce.java:1277-1284 的本地扣点）。 */
export function buyWithFarmPoints(player, map, { defId, count = 1 } = {}) {
  const id = Number(defId) || 0;
  const n = normCount(count);
  const row = shopRows(map).find(x => Number(x.id) === id);
  if (!row) return { ok: false, reason: 'not_for_sale' };
  const stock = stockOf(map, row);
  if (stock && stock.count < n) return { ok: false, reason: 'out_of_stock', stock: stock.count };
  const farm = player?.farm;
  if (!farm || !Array.isArray(farm.buildings)) return { ok: false, reason: 'no_farm' };
  const points = Math.max(0, Math.trunc(Number(farm.points) || 0));
  const total = farmPriceOf(map, id) * n;
  if (points < total) {
    return { ok: false, reason: 'insufficient_points', need: total, points };
  }
  farm.points = points - total;
  if (stock) {
    if (!liveops.state.shopStock) liveops.state.shopStock = {};
    liveops.state.shopStock[stock.key] = { count: stock.count - n, at: stock.at };
    liveops.save();
  }
  const item = items.addItem(player, id, n);
  items.syncPlayerRows(player);
  return { ok: true, total, pointsPaid: total, points: farm.points, item };
}

/**
 * 农场店出售：扣背包 → 加农场点。
 * 客户端本地加的是 `bu.B × 数量`（ce.java:1291-1294），服务端用
 * items.copperValueOf 取同一个 B，避免两边数值不一致。
 */
export function sellForFarmPoints(player, map, { defId, count = 1 } = {}) {
  const id = Number(defId) || 0;
  const n = normCount(count);
  const row = items.findInBagByDefId(player, id);
  if (!row || Number(row.count) < n) return { ok: false, reason: 'not_enough_items' };
  const farm = player?.farm;
  if (!farm || !Array.isArray(farm.buildings)) return { ok: false, reason: 'no_farm' };
  const per = items.copperValueOf(items.catalogDef(id) || {});
  const total = Math.max(1, per * n);
  const removed = items.removeItem(player, row.uid, n);
  if (!removed) return { ok: false, reason: 'remove_failed' };
  farm.points = Math.max(0, Math.trunc(Number(farm.points) || 0)) + total;
  items.syncPlayerRows(player);
  return { ok: true, total, points: farm.points, count: n };
}

/**
 * 出售：扣背包 → **加铜币** `bu.B × 数量`。
 *
 * 客户端证据（12-15 复核，之前按金价发是错的）：
 *   - `bi.java:15640-15644`：出售确认框文案 `av.d(341)`（得到了 铜币）+ `bu.B × 数量`；
 *   - `ce.java:1281-1284`：非农场店出售本地 `bv.a(17, B×数量)`（17 = 铜币）。
 * 所以服务端必须发同一个数、同一种货币：B 由 `items.copperValueOf(def)` 给出，
 * 也就是背包行 `bu.B`（装备=分解费，其它=1；内容可直接配 `B` 调高售价）。
 * @returns {{ok:boolean, reason?:string, total?:number, copper?:number}}
 */
export function sell(player, map, { defId, count = 1 } = {}) {
  const id = Number(defId) || 0;
  const n = normCount(count);
  const row = items.findInBagByDefId(player, id);
  if (!row || Number(row.count) < n) return { ok: false, reason: 'not_enough_items' };
  const per = items.copperValueOf(items.catalogDef(id) || {});
  const total = Math.max(1, per * n);
  const removed = items.removeItem(player, row.uid, n);
  if (!removed) return { ok: false, reason: 'remove_failed' };
  recordMoney(player, { copper: total }, { reason: 'shop_sell' });
  items.syncPlayerRows(player);
  return { ok: true, total, copper: moneyOf(player).copper };
}
