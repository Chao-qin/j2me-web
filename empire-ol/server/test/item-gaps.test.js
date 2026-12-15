// 上一轮确认未接的 5 类 ce 命令：
//   ce14 e=14 分解装备 / e=16 鉴定物品
//   ce39 e=1/e=2 仓库1/2/3 存取
//   ce13 e=2 删除任务
//   ce12 e=30/32/113 设置同步
import test from 'node:test';
import assert from 'node:assert/strict';
import * as items from '../src/items.js';
import { dispatchCommands } from '../src/activities.js';
import { accounts, handleWarehouse } from '../src/handlers.js';

items.setCatalog([
  { id: 43001, name: '待分解剑', type: 12, level: 10, stats: { atk: 20 }, maxDurability: 100, price: 100, gemSlots: 2 },
  { id: 44001, name: '附魔卷轴·锋锐', type: 0, level: 1, price: 200 },
  { id: 44002, name: '附魔卷轴·坚壁', type: 0, level: 1, price: 200 },
  { id: 47001, name: '红宝石', type: 0, level: 1, price: 50 },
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

  const take = dispatchCommands(p, [{ type: 39, fields: { e: 2, f: 0, i: 50, j: 1 } }]);
  assert.equal(take[0].ok, true, JSON.stringify(take[0]));
  assert.equal(take[0].kind, 'warehouse_take');
  assert.equal(p.warehouse[0].count, 1);
  assert.equal(p.warehouse[0].slot, 50, '仓库槽从 50 起');
  assert.equal(items.findInBagByDefId(p, 43001).count, 2);

  const legacy = newPlayer({ id: 'gap3', warehouse: [{ id: 516, name: '蓝宝石', slot: 50, count: null }] });
  const got = dispatchCommands(legacy, [{ type: 39, fields: { e: 2, f: 0, i: 50, j: 1 } }]);
  assert.equal(got[0].ok, true, JSON.stringify(got[0]));
  assert.equal(items.findInBagByDefId(legacy, 516).count, 1, '兼容旧行 id/slot/count=null');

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

test('ce20 e=0：宝石镶嵌（装备槽 f、宝石槽 g）', () => {
  const p = newPlayer();
  const equip = items.addItem(p, 43001, 1);
  items.initItemRuntime(equip, items.catalogDef(43001));
  items.addItem(p, 47001, 1);
  const r = dispatchCommands(p, [{ type: 20, fields: { e: 0, f: 20, g: 21 } }]);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(equip.gemSlots[0], 47001);
  assert.equal(items.findInBagByDefId(p, 47001), null, '消耗 1 颗宝石');
});

test('type15 e=2：商店卖出按 20 起的槽位取背包行', () => {
  const p = newPlayer({ gold: 0 });
  items.addItem(p, 20001, 2);
  const map = { id: 1, shopItems: [] };
  const r = dispatchCommands(p, [{ type: 15, fields: { e: 2, f: 1, g: 1, i: 1, j: 20 } }], { map });
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(items.findInBagByDefId(p, 20001).count, 1);
  assert.ok(Number(p.copper) > 0, '卖出得到铜币（bu.B）');
  assert.equal(Number(p.gold) || 0, 0, '出售不再发金币');
});

test('ce12 活动地图进入：m=地图 id 时调用 enterMap(gx,gy)', () => {
  const p = newPlayer();
  const calls = [];
  const deps = {
    isMap: id => Number(id) === 999,
    enterMap: (pl, id, gx, gy) => { calls.push({ id, gx, gy }); return { ok: true, mapId: id }; },
  };
  const r = dispatchCommands(p, [{ type: 12, fields: { e: 10, i: 3, m: 999 } }], deps);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.deepEqual(calls, [{ id: 999, gx: 10, gy: 3 }]);
});

test('ce12 e=15：金币扣款（融合天赋确认）', () => {
  const p = newPlayer({ gold: 100 });
  const r = dispatchCommands(p, [{ type: 12, fields: { e: 15, l: p.id, m: -20 } }]);
  assert.equal(r[0].ok, true, JSON.stringify(r[0]));
  assert.equal(r[0].kind, 'gold_change');
  assert.equal(p.gold, 80);
  const poor = dispatchCommands(p, [{ type: 12, fields: { e: 15, l: p.id, m: -1000 } }]);
  assert.equal(poor[0].ok, false);
  assert.equal(poor[0].reason, 'insufficient_gold');
  assert.equal(p.gold, 80, '失败不扣款');
});


test('r=42 仓库行：玩家存入的 {defId,count} 补齐 id/name/slot', () => {
  const t = `wh-wire-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const p = accounts.createPlayer(`uid-${t}`, `仓${t.slice(-5)}`, {}).player;
  accounts.updatePlayer(p.id, { warehouse: [{ defId: 43001, count: 2, slot: 50 }] });
  const b = handleWarehouse({ pid: String(p.id), store: '1' });
  assert.equal(b[0], 42);
  assert.equal(b[3], 1, 'mode 回显');
  assert.equal(b[4], 1, '1 行');
  assert.equal(b.readUInt16BE(5), 43001, 'bu.id 来自 defId（i16 按 u16 截断）');
  assert.ok(b.includes(Buffer.from('待分解剑', 'utf8')), 'bu.name 来自目录');
});