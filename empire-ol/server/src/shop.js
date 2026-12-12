// 商店买卖 + 金币扣减（经济闭环第一块）。
//
// 商品目录来自 world.json 的 catalogs.shops → 运行时 map.shopItems：
//   { id, name, price, n, v1: price, ... }
// 购买/出售都通过 economy 记账，ref 相同幂等。
import * as items from './items.js';
import { grantGold, spendGold, findLedgerByRef, goldOf } from './economy.js';
import { liveops } from './liveopsStore.js';

const MAX_COUNT = 99;
const SELL_RATE = 0.5;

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

export function priceOf(map, defId) {
  const row = shopRows(map).find(x => Number(x.id) === Number(defId));
  if (row) return Math.max(0, Math.floor(Number(row.v1 ?? row.price ?? 0) || 0));
  const def = items.catalogDef(defId);
  return Math.max(0, Math.floor(Number(def?.price ?? 1) || 1));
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
  const total = priceOf(map, id) * n;
  const pay = spendGold(player, total, { reason: 'shop_buy', ref: ref ?? `shop_buy:${id}:${Date.now()}` });
  if (!pay.ok) return { ok: false, reason: pay.reason, total, gold: goldOf(player) };
  if (stock) {
    if (!liveops.state.shopStock) liveops.state.shopStock = {};
    liveops.state.shopStock[stock.key] = { count: stock.count - n, at: stock.at };
    liveops.save();
  }
  const item = items.addItem(player, id, n);
  items.syncPlayerRows(player);
  return { ok: true, total, entry: pay.entry, item, gold: goldOf(player) };
}

/**
 * 出售：扣背包 → 加金币（50% 回收价）。
 * @returns {{ok:boolean, reason?:string, total?:number, entry?:object, gold?:number}}
 */
export function sell(player, map, { defId, count = 1, ref = null } = {}) {
  const id = Number(defId) || 0;
  const n = normCount(count);
  const row = items.findInBagByDefId(player, id);
  if (!row || Number(row.count) < n) return { ok: false, reason: 'not_enough_items' };
  if (ref != null) {
    const existing = findLedgerByRef(player, ref);
    if (existing) return { ok: true, duplicate: true, total: existing.delta, entry: existing, gold: goldOf(player) };
  }
  const total = Math.max(1, Math.floor(priceOf(map, id) * n * SELL_RATE));
  const removed = items.removeItem(player, row.uid, n);
  if (!removed) return { ok: false, reason: 'remove_failed' };
  const entry = grantGold(player, total, { reason: 'shop_sell', ref: ref ?? `shop_sell:${id}:${Date.now()}` });
  items.syncPlayerRows(player);
  return { ok: true, total, entry, gold: goldOf(player) };
}
