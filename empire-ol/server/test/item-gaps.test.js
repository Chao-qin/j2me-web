// 上一轮确认未接的 5 类 ce 命令：
//   ce14 e=14 分解装备 / e=16 鉴定物品
//   ce39 e=1/e=2 仓库1/2/3 存取
//   ce13 e=2 删除任务
//   ce12 e=30/32/113 设置同步
import test from 'node:test';
import assert from 'node:assert/strict';
import * as items from '../src/items.js';
import { dispatchCommands } from '../src/activities.js';

items.setCatalog([
  { id: 43001, name: '待分解剑', type: 12, level: 10, stats: { atk: 20 }, maxDurability: 100, price: 100 },
  { id: 44001, name: '附魔卷轴·锋锐', type: 0, level: 1, price: 200 },
  { id: 44002, name: '附魔卷轴·坚壁', type: 0, level: 1, price: 200 },
]);

function newPlayer(extra = {}) {
  return {
    id: 'gap1', name: '缺', level: 10, gold: 1000, copper: 1000,
    bag: [], worn: {}, hp: 100, maxHp: 100, mp: 50, maxMp: 50,
    str: 10, vit: 10, intel: 10, wis: 10, agi: 10, dex: 10,
    ...extra,
  };
}

test('ce14 e=14：分解装备扣铜、删装备、给附魔材料', () => {
  const p = newPlayer({ copper: 1000 });
  const row = items.addItem(p, 43001, 1);
  items.initItemRuntime(row, items.catalogDef(43001));
  const cost = items.decomposeCostOf(items.catalogDef(43001));
  const r = dispatchCommands(p, [{ type: 14, fields: { e: 14, f: 0, g: 20, m: 43001 } }]);
  assert.equal(r.length, 1);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(r[0].kind, 'item_decompose');
  assert.equal(r[0].cost, cost);
  assert.equal(p.copper, 1000 - cost);
  assert.equal(items.findInBagByDefId(p, 43001), null, '装备已删除');
  assert.ok(items.findInBagByDefId(p, 44001), '获得附魔卷轴');
});

test('ce14 e=14：铜币不足不分解', () => {
  const p = newPlayer({ copper: 1 });
  items.addItem(p, 43001, 1);
  const r = dispatchCommands(p, [{ type: 14, fields: { e: 14, g: 20, m: 43001 } }]);
  assert.equal(r[0].ok, false);
  assert.equal(r[0].reason, 'insufficient_copper');
  assert.ok(items.findInBagByDefId(p, 43001), '物品仍在');
});

test('ce39 e=1/e=2：放入/取出仓库1，未开通报错', () => {
  const p = newPlayer({ warehouse: [] });
  items.addItem(p, 43001, 3);
  const put = dispatchCommands(p, [{ type: 39, fields: { e: 1, f: 0, i: 20, j: 2 } }]);
  assert.equal(put[0].ok, true, JSON.stringify(put[0]));
  assert.equal(put[0].kind, 'warehouse_put');
  assert.equal(p.warehouse.length, 1);
  assert.equal(p.warehouse[0].count, 2);
  assert.equal(items.findInBagByDefId(p, 43001).count, 1, '背包剩 1');

  const take = dispatchCommands(p, [{ type: 39, fields: { e: 2, f: 0, i: 0, j: 1 } }]);
  assert.equal(take[0].ok, true, JSON.stringify(take[0]));
  assert.equal(take[0].kind, 'warehouse_take');
  assert.equal(p.warehouse[0].count, 1);
  assert.equal(items.findInBagByDefId(p, 43001).count, 2);

  const closed = newPlayer({ id: 'gap2' });
  const fail = dispatchCommands(closed, [{ type: 39, fields: { e: 1, f: 2, i: 20, j: 1 } }]);
  assert.equal(fail[0].ok, false);
  assert.equal(fail[0].reason, 'warehouse_not_open');
});

test('ce14 e=16：鉴定未鉴定物品；已鉴定返回 already', () => {
  const p = newPlayer();
  const row = items.addItem(p, 43001, 1);
  row.identified = false;
  let rows = items.bagRowsOf(p);
  assert.equal(rows[0].A & 0x10, 0x10, '未鉴定 → A bit 0x10');
  const r = dispatchCommands(p, [{ type: 14, fields: { e: 16, g: 20, m: 43001 } }]);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(r[0].kind, 'item_identify');
  assert.equal(row.identified, true);
  assert.equal(items.bagRowsOf(p)[0].A & 0x10, 0, '已鉴定清 bit');
  const again = dispatchCommands(p, [{ type: 14, fields: { e: 16, g: 20, m: 43001 } }]);
  assert.equal(again[0].already, true);
});

test('ce13 e=2：删除未完成任务', () => {
  const p = newPlayer({ quests: { 123: { state: 'active', progress: 1 }, 124: { state: 'done', progress: 1 } } });
  const r = dispatchCommands(p, [{ type: 13, fields: { e: 2, l: p.id, m: 123 } }]);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(r[0].kind, 'quest_delete');
  assert.equal(p.quests['123'], undefined);
  const done = dispatchCommands(p, [{ type: 13, fields: { e: 2, l: p.id, m: 124 } }]);
  assert.equal(done[0].ok, false);
  assert.equal(done[0].reason, 'cannot_delete');
});

test('ce12 e=30/32/113：设置原样落库', () => {
  const p = newPlayer();
  const r = dispatchCommands(p, [
    { type: 12, fields: { e: 32, l: p.id, m: 4096 } },
    { type: 12, fields: { e: 113, l: p.id, m: 7 } },
  ]);
  assert.equal(r.length, 2);
  assert.equal(r[0].kind, 'client_setting');
  assert.equal(p.settings['32'], 4096);
  assert.equal(p.settings['113'], 7);
});