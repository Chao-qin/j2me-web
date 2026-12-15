// 普通商店出售：客户端按 bu.B 加**铜币**（ce.java:1281-1284 / bi.java:15642），
// 服务端必须发同一个数、同一种货币，否则窗口提示与实际入账不一致。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts } from '../src/handlers.js';
import * as shop from '../src/shop.js';
import * as items from '../src/items.js';
import { moneyOf, goldOf } from '../src/economy.js';
import { world } from '../src/world.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `卖${t.slice(-6)}`, {}).player;
}

const map = world.getMap(1);

test('普通物品：背包行 bu.B = 出售到账铜币（B×数量）', () => {
  const p = newPlayer('sell-n');
  items.addItem(p, 513, 3);
  const row = items.bagRowsOf(p).find(r => Number(r.id) === 513);
  assert.equal(row.B, items.copperValueOf(items.catalogDef(513)));
  const copper0 = moneyOf(p).copper;
  const gold0 = goldOf(p);
  const r = shop.sell(p, map, { defId: 513, count: 2 });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.total, row.B * 2, '客户端会显示/加 B×数量');
  assert.equal(moneyOf(p).copper, copper0 + row.B * 2);
  assert.equal(goldOf(p), gold0, '不得再发金币');
});

test('装备：B = 分解费（铜），出售同样只发铜币', () => {
  items.setCatalog([{ id: 10090, name: '短剑', type: 12, level: 1 }]);
  const p = newPlayer('sell-e');
  items.addItem(p, 10090, 1);
  const row = items.bagRowsOf(p).find(r => Number(r.id) === 10090);
  assert.equal(row.B, items.decomposeCostOf(items.catalogDef(10090)));
  const copper0 = moneyOf(p).copper;
  const r = shop.sell(p, map, { defId: 10090, count: 1 });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.total, row.B);
  assert.equal(moneyOf(p).copper, copper0 + row.B);
});

test('数量不足：不扣物品、不发钱', () => {
  const p = newPlayer('sell-x');
  items.addItem(p, 513, 1);
  const copper0 = moneyOf(p).copper;
  const r = shop.sell(p, map, { defId: 513, count: 2 });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not_enough_items');
  assert.equal(moneyOf(p).copper, copper0);
  assert.equal(items.findInBagByDefId(p, 513).count, 1);
});