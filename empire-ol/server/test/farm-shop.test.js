// 农场商店（shop id 3000..3999）：r=80 只出农场点单价；ce type15 e=1/e=2 扣/加 farm.points。
// 客户端证据：
//   ai.java:4745-4753  r=80 的 id 落在 3000..3999 → 第三个 i32 赋给 bu.Y（农场点单价）
//   ce.java:1277-1284  购买：c(109) 校验 + 本地扣 Y×数量
//   ce.java:1291-1294  出售：本地加 B×数量（B 就是 bu.B）
import test from 'node:test';
import assert from 'node:assert/strict';
import * as shop from '../src/shop.js';
import * as items from '../src/items.js';
import * as activities from '../src/activities.js';
import * as farm from '../src/farm.js';
import { accounts, handleShop } from '../src/handlers.js';
import { world } from '../src/world.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `农店${t.slice(-6)}`, {}).player;
}

/** 合成一张农场商店（shopId 3001），单价 7 农场点；price 故意给 999 金确保不被误用。 */
function farmMap() {
  return {
    id: 901,
    shopItems: [{ id: 20001, name: '农场货', shopId: 3001, farmPoints: 7, price: 999 }],
  };
}

const deps = map => ({ map, resolvePlayer: id => accounts.findPlayer(String(id)), persist: () => {} });

test('shop.isFarmShopId / farmPriceOf：3000..3999 才按农场点计价', () => {
  assert.equal(shop.isFarmShopId(3001), true);
  assert.equal(shop.isFarmShopId(2999), false);
  assert.equal(shop.isFarmShopId(4000), false);
  assert.equal(shop.farmPriceOf(farmMap(), 20001), 7);
  // 没有 farmPoints 时退回 v3/price
  assert.equal(shop.farmPriceOf({ shopItems: [{ id: 1, v3: 5 }] }, 1), 5);
  assert.equal(shop.farmPriceOf({ shopItems: [{ id: 1, price: 3 }] }, 1), 3);
});

test('buyWithFarmPoints：扣农场点、入背包；点数不足不扣不加', () => {
  const p = newPlayer('buy');
  farm.create(p, 1);
  p.farm.points = 10;
  const r = shop.buyWithFarmPoints(p, farmMap(), { defId: 20001, count: 1 });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.pointsPaid, 7);
  assert.equal(p.farm.points, 3);
  assert.ok((p.bag || []).some(x => Number(x.defId) === 20001), '物品已入包');

  const poor = shop.buyWithFarmPoints(p, farmMap(), { defId: 20001, count: 1 });
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'insufficient_points');
  assert.equal(p.farm.points, 3, '失败不扣点');

  const noFarm = newPlayer('buy-nofarm');
  assert.equal(shop.buyWithFarmPoints(noFarm, farmMap(), { defId: 20001 }).reason, 'no_farm');
});

test('sellForFarmPoints：按 bu.B 加农场点并扣背包', () => {
  items.setCatalog([{ id: 30001, name: '农场产物', type: 35, level: 1 }]);
  const p = newPlayer('sell');
  farm.create(p, 1);
  items.addItem(p, 30001, 2);
  const r = shop.sellForFarmPoints(p, farmMap(), { defId: 30001, count: 2 });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.total, 2, 'B=1 × 2 件');
  assert.equal(p.farm.points, 2);
  assert.equal(items.findInBagByDefId(p, 30001), null, '物品已移除');
});

test('ce type15 e=1 走农场店：扣 farm.points，不扣金币', () => {
  const p = newPlayer('ce-buy');
  farm.create(p, 1);
  p.farm.points = 10;
  p.gold = 500;
  const out = activities.dispatchCommands(p, [{
    type: 15, fields: { e: 1, i: 3001, j: 0, f: 1, g: 1 },
  }], deps(farmMap()));
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  assert.equal(p.farm.points, 3, '扣 7 农场点');
  assert.equal(p.gold, 500, '金币不变');
});

test('ce type15 e=2 走农场店：加 farm.points，不发金币', () => {
  items.setCatalog([{ id: 30002, name: '农场产物2', type: 35, level: 1 }]);
  const p = newPlayer('ce-sell');
  farm.create(p, 1);
  items.addItem(p, 30002, 3);
  const slot = items.bagRowsOf(p).find(r => Number(r.id) === 30002).slot;
  const out = activities.dispatchCommands(p, [{
    type: 15, fields: { e: 2, i: 3001, j: slot, f: 2 },
  }], deps(farmMap()));
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  assert.equal(p.farm.points, 2, '2 件 × B=1');
  assert.equal(items.findInBagByDefId(p, 30002).count, 1, '剩 1 件');
});

test('r=80&shop=3001：回显 shop id，行尾三段价 = 0/0/农场点单价', () => {
  const p = newPlayer('r80');
  const m1 = world.getMap(1);
  const before = m1.shopItems;
  m1.shopItems = [{ id: 20001, name: '农场货', shopId: 3001, farmPoints: 7, price: 999 }];
  try {
    const resp = handleShop({ pid: String(p.id), shop: '3001', type: '1' });
    assert.equal(resp[0], 80);
    assert.equal(resp.readInt32BE(1), 3001, '回显农场店 id');
    assert.equal(resp.readUInt8(6), 1, '只出该店 1 件');
    const tail = resp.subarray(resp.length - 12);
    assert.equal(tail.readInt32BE(0), 0, 'V = 0');
    assert.equal(tail.readInt32BE(4), 0, 'W = 0');
    assert.equal(tail.readInt32BE(8), 7, 'Y（第三个 i32）= 农场点单价');
  } finally {
    m1.shopItems = before;
  }
});

test('r=80&shop=<未配置的农场店>：空列表，不回落到普通商品', () => {
  const p = newPlayer('r80-empty');
  const resp = handleShop({ pid: String(p.id), shop: '3002', type: '1' });
  assert.equal(resp[0], 80);
  assert.equal(resp.readInt32BE(1), 3002, '仍回显 shop id');
  assert.equal(resp.readUInt8(6), 0, '没有该农场店 → 0 行，不能把普通商品按农场点卖');
});
