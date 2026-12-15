// 农场玩法：升级（积分/道具）、雇守卫、偷菜（xfarmupgrade/xfarmguarder/xfarmsteal）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleShopFarm } from '../src/handlers.js';
import * as farm from '../src/farm.js';
import * as items from '../src/items.js';
import { dispatchXCommand } from '../src/xcommands.js';

function newPlayer(tag = 'farm') {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const p = accounts.createPlayer(`uid-${t}`, `农${t.slice(-6)}`, {}).player;
  const r = farm.create(p, 1);
  assert.equal(r.ok, true);
  return p;
}

function readyAll(p) {
  for (const b of p.farm.buildings) { b.state = 'growing'; b.endAt = Date.now() - 1000; }
}

const deps = () => ({ resolvePlayer: id => accounts.findPlayer(String(id)), players: accounts.state.players || [] });

test('农场升级：积分（mode1）与矿洞水晶（mode2）', () => {
  const p = newPlayer('up');
  p.farm.points = 500;
  const r1 = farm.upgrade(p, 0, 1);
  assert.equal(r1.ok, true, JSON.stringify(r1));
  assert.equal(p.farm.buildings[0].level, 2);
  assert.equal(p.farm.points, 400, '扣 100 农场点');

  items.addItem(p, farm.FARM_UPGRADE_ITEM, 5);
  const r2 = farm.upgrade(p, 0, 2);
  assert.equal(r2.ok, true, JSON.stringify(r2));
  assert.equal(p.farm.buildings[0].level, 3);
  const row = items.findInBagByDefId(p, farm.FARM_UPGRADE_ITEM);
  assert.equal(Number(row.count), 3, '等级 2 → 消耗 2 个水晶');

  const list = farm.listRows(p.farm);
  assert.equal(list[0].u, 300, 'Mode1 积分需求 = 3 级 ×100');
  assert.equal(list[0].v, 3, 'Mode2 道具需求 = 3 级 ×1');
  assert.equal(list[0].w, '矿洞水晶');
});

test('农场守卫：扣积分、24 小时有效；积分不足失败', () => {
  const p = newPlayer('guard');
  p.farm.points = 1200;
  const r = farm.hireGuard(p, 1);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(p.farm.points, 200);
  assert.equal(p.farm.guard.name, '初级守卫');
  assert.ok(p.farm.guard.expiresAt - Date.now() > 23 * 3600_000);
  assert.equal(farm.hireGuard(p, 4).reason, 'insufficient_points');
});

test('农场点受控发放：grantPoints 只接受正数、100 万封顶，可直接雇守卫', () => {
  const p = newPlayer('grant');
  assert.equal(farm.grantPoints(p, 0).reason, 'bad_amount');
  assert.equal(farm.grantPoints(p, -5).reason, 'bad_amount');
  const g = farm.grantPoints(p, 900);
  assert.equal(g.ok, true, JSON.stringify(g));
  assert.equal(p.farm.points, 900);
  assert.equal(g.granted, 900);

  // 第二次发放超过上限：只加到 1,000,000
  const cap = farm.grantPoints(p, 2_000_000);
  assert.equal(cap.ok, true);
  assert.equal(p.farm.points, 1_000_000);
  assert.equal(cap.granted, 999_100);

  // 从「受控发放」的点数直接走真实雇佣入口（不靠测试直接写 points）
  const h = farm.hireGuard(p, 1);
  assert.equal(h.ok, true, JSON.stringify(h));
  assert.equal(p.farm.points, 999_000, '初级守卫 1000 点');
  assert.equal(p.farm.guard.type, 1);

  // 没有农场的玩家不可发放
  const q = accounts.createPlayer(`uid-${Date.now()}-nf`, '无农场', {}).player;
  assert.equal(farm.grantPoints(q, 100).reason, 'no_farm');
});

test('偷菜：无守卫可偷；守卫需按等级击败；自己的农场不可偷', () => {
  const owner = newPlayer('steal-owner');
  const thief = newPlayer('steal-thief');
  thief.level = 2;
  readyAll(owner);
  const before = items.findInBagByDefId(thief, owner.farm.buildings[0].product.defId);
  const ok = farm.steal(thief, owner, 0);
  assert.equal(ok.ok, true, JSON.stringify(ok));
  assert.equal(owner.farm.buildings[0].state, 'idle');
  const after = items.findInBagByDefId(thief, ok.defId);
  assert.ok(after, '偷到的产物进背包');
  assert.ok(Number(after.count) >= Number(before?.count ?? 0) + ok.count);

  // 守卫：2 级小偷 20 伤害 < 初级守卫 40 HP → 失败并留残血
  owner.farm.points = 1000;
  farm.hireGuard(owner, 1);
  readyAll(owner);
  const fail = farm.steal(thief, owner, 0);
  assert.equal(fail.ok, false);
  assert.equal(fail.reason, 'guard');
  assert.equal(owner.farm.guard.hp, 20);
  // 4 级 40 伤害 → 击败守卫并偷到
  thief.level = 4;
  const win = farm.steal(thief, owner, 0);
  assert.equal(win.ok, true, JSON.stringify(win));
  assert.equal(owner.farm.guard, null);

  const own = farm.steal(owner, owner, 0);
  assert.equal(own.reason, 'own_farm');
});

test('xfarm* 命令：upgrade/guarder/steal 走聊天命令通道', () => {
  const owner = newPlayer('cmd-owner');
  const thief = newPlayer('cmd-thief');
  owner.farm.points = 3000;
  readyAll(owner);

  assert.equal(dispatchXCommand(owner, 'xfarmupgrade 0 1', deps()).result.ok, true);
  assert.equal(dispatchXCommand(owner, 'xfarmguarder 1', deps()).result.ok, true);
  assert.equal(owner.farm.guard.type, 1);

  thief.farmVisitOwner = Number(owner.id);
  thief.level = 99;
  const stolen = dispatchXCommand(thief, 'xfarmsteal 0', deps()).result;
  assert.equal(stolen.ok, true, JSON.stringify(stolen));
  assert.equal(owner.farm.guard, null, '守卫被击败');

  // 未进入他人农场时不可偷
  thief.farmVisitOwner = 0;
  assert.equal(dispatchXCommand(thief, 'xfarmsteal 1', deps()).result.reason, 'no_farm_visit');
});

test('r=105 status3：g=0 空闲/1 生产/2 可收获；d=守卫保护剩余秒数', () => {
  const p = newPlayer('prot');
  assert.equal(farm.produce(p, 0, { workers: 1 }).ok, true);
  const growing = farm.detailRow(p.farm, 0);
  assert.equal(growing.g, 1, '生产中（字符串 968）');
  assert.equal(growing.d, 0, '无守卫 → Harvest protection 0');
  assert.equal(growing.biE, 0);
  assert.equal(growing.biHSeconds, 0);
  // 到期未收：客户端 cs.a() case 2 = “Has been harvested”（字符串 971）
  p.farm.buildings[0].endAt = Date.now() - 1000;
  const ready = farm.detailRow(p.farm, 0);
  assert.equal(ready.g, 2, '成熟可收获');
  assert.equal(ready.seconds, 0);

  // 守卫 24h：d = 剩余保护秒数（字符串 1295/1304）
  p.farm.points = 1200;
  assert.equal(farm.hireGuard(p, 1).ok, true);
  const guarded = farm.detailRow(p.farm, 0);
  assert.ok(guarded.d > 23 * 3600 && guarded.d <= 24 * 3600, `保护时长 ${guarded.d}`);
  assert.equal(farm.harvest(p, 0).ok, true);
  const idle = farm.detailRow(p.farm, 0);
  assert.equal(idle.g, 0, '收获后空闲（字符串 972）');
  assert.ok(idle.d > 23 * 3600, '保护仍在（与建造状态无关）');
});

test('r=105 status=3 详情：i/k 是当前产物，不再 No props', () => {
  const p = newPlayer('detail');
  assert.equal(farm.produce(p, 0, { workers: 1 }).ok, true);
  const row = farm.detailRow(p.farm, 0);
  assert.equal(row.i, 20002, '池塘产物 defId');
  assert.equal(row.k, '凝神丹', '产物名');
  assert.equal(row.j, 0);
  assert.equal(row.l, '');
});

test('r=105 status=2 升级需求 u/v/w/B：与 xfarmupgrade 的实际消耗一致', () => {
  const p = newPlayer('reqrow');
  const b = handleShopFarm({ pid: String(p.id), type: '2' });
  assert.equal(b[0], 105);
  assert.equal(b.readInt16BE(1), 2);
  assert.equal(b.readUInt8(3), 4, '4 个建筑');
  // csRecord：a,c,b(u8) p(i32) s(u8) t,u,0,v,w,0,x,y,B,z,A
  let q = 4;
  q += 3 + 4 + 1;                       // a,c,b,p,s
  assert.equal(b.readInt32BE(q), 0, 't = 黄金 0'); q += 4;
  assert.equal(b.readInt32BE(q), 100, 'u = 农场点 = 等级×100'); q += 4;
  q += 4;                                // 丢弃 i32
  assert.equal(b.readInt32BE(q), 1, 'v = 矿洞水晶数量 = 等级'); q += 4;
  let len = b.readUInt16BE(q); q += 2;
  assert.equal(b.subarray(q, q + len).toString('utf8'), '矿洞水晶'); q += len;
  q += 4;                                // 丢弃 i32
  assert.equal(b.readInt32BE(q), 0, 'x = 第二个物品数量 0'); q += 4;
  len = b.readUInt16BE(q); q += 2;
  assert.equal(b.subarray(q, q + len).toString('utf8'), '', 'y = 第二物品名为空'); q += len;
  assert.equal(b.readInt32BE(q), 1, 'B = 需求等级 1'); q += 4;
  assert.equal(b.readInt32BE(q), 0, 'z = 升级时间 0'); q += 4;
  assert.equal(b.readInt32BE(q), 0, 'A = 升级时间 0');

  // 与真实升级消耗对齐：mode1 需要 level×100 农场点，mode2 需要 level 个道具
  const r1 = farm.upgrade(p, 0, 1);
  assert.equal(r1.ok, false);
  assert.equal(r1.reason, 'insufficient_points');
  assert.equal(r1.need, 100, 'u = 实际扣的农场点');
  const r2 = farm.upgrade(p, 0, 2);
  assert.equal(r2.ok, false);
  assert.equal(r2.reason, 'insufficient_item');
  assert.equal(r2.need, 1, 'v = 实际扣的道具数');
});

test('r=105 status=1 生产总览：生产中的槽 g=1/seconds，其它 g=0，尾部农场名', () => {
  const p = newPlayer('timer');
  assert.equal(farm.produce(p, 0, { workers: 1 }).ok, true);
  const b = handleShopFarm({ pid: String(p.id), type: '1' });
  assert.equal(b[0], 105);
  assert.equal(b.readInt16BE(1), 1);
  let q = 3;
  const n = b.readUInt8(q++);
  assert.equal(n, 4, '4 个建筑槽');
  const rows = [];
  for (let i = 0; i < n; i++) {
    rows.push({ a: b.readUInt8(q), c: b.readUInt8(q + 1), g: b.readUInt8(q + 2), sec: b.readInt32BE(q + 3) });
    q += 7;
  }
  assert.deepEqual(rows.map(r => r.a), [0, 1, 2, 3]);
  assert.equal(rows[0].g, 1, 'slot0 生产中');
  assert.ok(rows[0].sec > 0, '剩余秒数 > 0');
  for (let i = 1; i < 4; i++) assert.equal(rows[i].g, 0, `slot${i} 空闲`);
  const len = b.readUInt16BE(q); q += 2;
  assert.equal(b.subarray(q, q + len).toString('utf8'), p.farm.name, '尾部 = 农场名');
  q += len;
  assert.equal(b.readUInt8(q), 0, 't.b = 0（无农场等级）'); q += 1;
  assert.equal(b.readInt32BE(q), 0, 't.c = 0'); q += 4;
  assert.equal(q, b.length, 'r=105 status=1 字节完全消费');
});

test('r=105 status=2 等级 2：农场点 200 / 矿洞水晶 2，和 xfarmupgrade 消耗一致', () => {
  const p = newPlayer('req2');
  const b0 = p.farm.buildings[0];
  b0.level = 2;
  const row = farm.listRows(p.farm)[0];
  assert.equal(row.u, 200, 'u = 等级×100');
  assert.equal(row.v, 2, 'v = 等级');
  assert.equal(row.w, '矿洞水晶');
  assert.equal(row.B, 1);
  // 与真实扣费一致
  const r1 = farm.upgrade(p, 0, 1);
  assert.equal(r1.reason, 'insufficient_points');
  assert.equal(r1.need, 200);
  const r2 = farm.upgrade(p, 0, 2);
  assert.equal(r2.reason, 'insufficient_item');
  assert.equal(r2.need, 2);
});
