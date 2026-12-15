// ce type14（客户端本地背包变更的事后上报）：移动/使用/丢弃/修理/绑定。
//
// 客户端构造（ce.java:570 `ce.b(byte,byte,byte,int,int)` → o=14）：
//   e=4 移动背包格   bi.java:17048/17564（av.d(980)「移动」）
//   e=5 使用物品     bi.java:6331/6454（药品/复活道具）
//   e=6 丢弃         bi.java:17234（av.d(52)/152/153）
//   e=7 修理装备     bi.java:17131/14470（av.d(1011)/1012）
//   e=8 绑定物品     bi.java:14490（av.d(114)「绑定」）
import test from 'node:test';
import assert from 'node:assert/strict';
import * as items from '../src/items.js';
import { dispatchCommands } from '../src/activities.js';

items.setCatalog([
  { id: 42010, name: '同步长剑', type: 12, level: 1, stats: { atk: 10 }, maxDurability: 100, price: 100 },
]);

function newPlayer(extra = {}) {
  return { id: 'sync1', name: '同', level: 1, gold: 0, copper: 10000, bag: [], worn: {}, hp: 10, maxHp: 100, mp: 0, maxMp: 50, ...extra };
}
const cmd = fields => ({ type: 14, fields });

test('type14 e=4：背包格移动（源槽 f → 目标槽 g）', () => {
  const p = newPlayer();
  items.addItem(p, 20001, 1);
  items.addItem(p, 20002, 1);
  assert.deepEqual(p.bag.map(r => r.defId), [20001, 20002]);
  const r = dispatchCommands(p, [cmd({ e: 4, f: 20, g: 21, m: 20001 })]);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(r[0].kind, 'item_move');
  assert.deepEqual(p.bag.map(r2 => r2.defId), [20002, 20001], '21 号槽前移');
});

test('type14 e=5：使用药品扣 1 个并回血', () => {
  const p = newPlayer();
  items.addItem(p, 20001, 2);
  const r = dispatchCommands(p, [cmd({ e: 5, f: 0, g: 20, m: 20001 })]);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(r[0].kind, 'item_use');
  assert.equal(r[0].hp, 70, '10 + 60');
  assert.equal(p.hp, 70);
  assert.equal(items.findInBagByDefId(p, 20001).count, 1, '只扣 1 个');
});

test('type14 e=6：丢弃（1 个 / 全部）', () => {
  const p = newPlayer();
  items.addItem(p, 20001, 3);
  const r1 = dispatchCommands(p, [cmd({ e: 6, f: 1, g: 20, m: 20001 })]);
  assert.equal(r1[0].ok, true, JSON.stringify(r1[0]));
  assert.equal(items.findInBagByDefId(p, 20001).count, 2);
  const r2 = dispatchCommands(p, [cmd({ e: 6, f: 2, g: 20, m: 20001 })]);
  assert.equal(r2[0].ok, true);
  assert.equal(items.findInBagByDefId(p, 20001), null, '丢全部');
});

test('type14 e=7：修理单件与全部，按耐久差扣铜币', () => {
  const p = newPlayer();
  const row = items.addItem(p, 42010, 1);
  items.initItemRuntime(row, items.catalogDef(42010));
  row.durability = 60;
  const before = p.copper;
  const r = dispatchCommands(p, [cmd({ e: 7, f: 0, g: 20, m: 42010 })]);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(r[0].kind, 'item_repair');
  assert.equal(row.durability, row.maxDurability, '耐久拉满');
  assert.ok(p.copper < before, '扣了铜币');

  // 全部修理：穿在身上的装备（worn uid）
  const sword = items.addItem(p, 42010, 1);
  items.equip(p, sword.uid);
  items.initItemRuntime(sword, items.catalogDef(42010));
  sword.durability = 50;
  const r2 = dispatchCommands(p, [cmd({ e: 7, f: 0, g: -1, m: -1 })]);
  assert.equal(r2[0].ok, true, JSON.stringify(r2[0]));
  assert.ok(r2[0].repaired.includes(42010));
  assert.equal(sword.durability, sword.maxDurability);
});

test('type14 e=8：绑定物品（bound=true）', () => {
  const p = newPlayer();
  items.addItem(p, 20001, 1);
  assert.equal(items.isTradeable(items.findInBagByDefId(p, 20001)), true);
  const r = dispatchCommands(p, [cmd({ e: 8, f: 0, g: 20, m: 20001 })]);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(r[0].kind, 'item_bind');
  assert.equal(items.findInBagByDefId(p, 20001).bound, true);
  assert.equal(items.isTradeable(items.findInBagByDefId(p, 20001)), false);
});
test('type39 e=3/4：开通仓库1（350金）/仓库2（280金）', () => {
  const p = newPlayer({ gold: 1000 });
  const r1 = dispatchCommands(p, [{ type: 39, fields: { e: 3 } }]);
  assert.equal(r1[0].ok, true, JSON.stringify(r1[0]));
  assert.equal(r1[0].container, 'warehouse');
  assert.equal(r1[0].cost, 350);
  assert.ok(Array.isArray(p.warehouse));
  assert.equal(p.gold, 650);

  const r2 = dispatchCommands(p, [{ type: 39, fields: { e: 4 } }]);
  assert.equal(r2[0].ok, true, JSON.stringify(r2[0]));
  assert.equal(r2[0].container, 'warehouse2');
  assert.equal(r2[0].cost, 280);
  assert.ok(Array.isArray(p.warehouse2));
  assert.equal(p.gold, 370);

  const again = dispatchCommands(p, [{ type: 39, fields: { e: 3 } }]);
  assert.equal(again[0].already, true, '已开通不重复扣费');
  assert.equal(p.gold, 370);

  const poor = newPlayer({ id: 'sync-poor', gold: 100 });
  const fail = dispatchCommands(poor, [{ type: 39, fields: { e: 3 } }]);
  assert.equal(fail[0].ok, false);
  assert.equal(fail[0].reason, 'insufficient_gold');
  assert.equal(poor.warehouse, undefined);
});
