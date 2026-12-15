// 佣兵/士兵：r=45 我的佣兵、r=46 候选/详情、xrentplayer / xremovesoldier。
// 客户端证据：bi.java:13124/5772/5779/11515/11572/11589、ai.java:2194/2235/2262。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor, handleMercenary, handleMap } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as mercenary from '../src/mercenary.js';
import { goldOf, grantGold } from '../src/economy.js';
import { world } from '../src/world.js';
import * as push from '../src/push.js';

const created = [];

function newPlayer(tag = 'merc') {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const acc = accounts.createPlayer(`uid-${t}`, `佣${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  created.push(acc.id);
  return acc;
}

test.after(() => {
  for (const id of created) { try { accounts.removePlayer(id); } catch { /* ignore */ } }
});

function deps() {
  return { resolvePlayer: id => accounts.findPlayer(id), players: accounts.state.players || [] };
}

function parseBvList(buf) {
  assert.equal(buf[0], 45);
  assert.equal(buf.readInt16BE(1), 0, 'status');
  const n = buf[4];
  let p = 5;
  const rows = [];
  // 只解析第一行的 bk/名字（完整 bv 很长，本文件不需要逐字段对拍）
  for (let i = 0; i < Math.min(n, 1); i++) {
    const id = buf.readInt32BE(p); p += 4;
    p += 4;                                  // ba
    p += 1;                                  // bj
    const len = buf.readUInt16BE(p); p += 2;
    const name = buf.subarray(p, p + len).toString('utf8'); p += len;
    rows.push({ id, name });
  }
  return { n, rows };
}

function parseCandidates(buf) {
  assert.equal(buf[0], 46);
  const n = buf[4];
  let p = 5;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const id = buf.readInt32BE(p); p += 4;
    const len = buf.readUInt16BE(p); p += 2;
    const name = buf.subarray(p, p + len).toString('utf8'); p += len;
    const klass = buf[p]; p += 1;
    const level = buf[p]; p += 1;
    rows.push({ id, name, klass, level });
  }
  assert.equal(p, buf.length, '候选列表字节完全消费');
  return { n, rows };
}

test('r=45 我的佣兵：初始为空；租用后出现（窗口 e 的 bv 行）', () => {
  const me = newPlayer('hire');
  const empty = parseBvList(handleMercenary({ r: '45', type: '1', pid: String(me.id) }));
  assert.equal(empty.n, 0, '没有佣兵时 0 行（客户端提示 You do not hire any mercenaries）');

  const target = newPlayer('tgt');
  grantGold(me, 5000, { reason: 'test' });
  const r = dispatchXCommand(me, `xrentplayer ${target.id} 1 1 2 1 500 0 0 测试雇佣`, deps());
  assert.equal(r.result.ok, true, JSON.stringify(r.result));
  assert.equal(goldOf(me), 4500, '按租金扣金币');

  const buf = handleMercenary({ r: '45', type: '1', pid: String(me.id) });
  assert.equal(buf[0], 45);
  assert.equal(buf[4], 1, '1 个佣兵');
  const id = buf.readInt32BE(5);
  assert.ok(id >= 1000, 'bv 行 id = 佣兵实体 id（>=1000，ai.g() 只处理 bk>=1000）');
  assert.notEqual(id, Number(target.id), '不能直接用目标 pid（和真实角色实体撞号/可能 <1000）');
  assert.equal(id, mercenary.listHired(me)[0].id, 'r=45 行 id 必须等于实体 id（窗口 e 据此显示 Play）');
  const len = buf.readUInt16BE(14);
  assert.equal(buf.subarray(16, 16 + len).toString('utf8'), target.name, 'bv 行名字 = 被租角色');
});

test('r=46 type=1：候选列表排除自己并带职业/等级（ai.d）', () => {
  const me = newPlayer('pick');
  const other = newPlayer('pick2');
  const buf = handleMercenary({ r: '46', type: '1', pid: String(me.id) });
  const { rows } = parseCandidates(buf);
  assert.ok(rows.length >= 1);
  assert.ok(rows.every(r => r.id !== Number(me.id)), '不能租自己');
  // 共享 data 目录里角色很多（handler 默认只取 20 个），字段断言直接用大 limit 的计算结果
  const all = mercenary.listCandidates(me, accounts.state.players || [], 1000);
  const row = all.find(r => r.id === Number(other.id));
  assert.ok(row, '包含其他角色');
  assert.equal(row.name, other.name);
  assert.equal(row.level, Number(other.level));
});

test('r=46 type=2：详情带技能 bz 与三币种租金（ai.c）', () => {
  const me = newPlayer('detail');
  const target = newPlayer('detail-t');
  target.skills = [{ id: 1, level: 3 }, { id: 2, level: 1 }];
  const buf = handleMercenary({ r: '46', type: '2', pid: String(me.id), sid: String(target.id) });
  assert.equal(buf[0], 46);
  assert.equal(buf.readInt16BE(1), 0);
  // 头部：0=46 1-2=status 3=丢弃 4=al 5=am 6=nSkills
  const nSkills = buf[6];
  assert.ok(nSkills >= 1, '至少有 1 条技能');
  // 尾部（bz 之后）：i32×3 租金 + u8 税率 + i16 租期 + i32 广告时长 = 19 字节
  const tail = buf.subarray(buf.length - 19);
  assert.ok(tail.readInt32BE(0) >= 500, `租金 >= 500（${tail.readInt32BE(0)}）`);
  assert.equal(tail.readUInt8(12), 10, '税率 10%');
  assert.equal(tail.readInt16BE(13), 180, '租期 180 分钟');
  assert.equal(tail.readInt32BE(15), 60, '广告时长 60 分钟');
});

test('xrentplayer：不能租自己/重复租/金币不足/超上限', () => {
  const me = newPlayer('rules');
  const t1 = newPlayer('r1');
  const t2 = newPlayer('r2');
  const t3 = newPlayer('r3');
  const t4 = newPlayer('r4');
  assert.equal(dispatchXCommand(me, `xrentplayer ${me.id} 1 1 2 1 0 0 0 x`, deps()).result.reason, 'cannot_rent_self');
  assert.equal(dispatchXCommand(me, `xrentplayer ${t1.id} 1 1 2 1 500 0 0 x`, deps()).result.reason, 'insufficient_gold');

  grantGold(me, 100000, { reason: 'test' });
  assert.equal(dispatchXCommand(me, `xrentplayer ${t1.id} 1 1 2 1 500 0 0 x`, deps()).result.ok, true);
  assert.equal(dispatchXCommand(me, `xrentplayer ${t1.id} 1 1 2 1 500 0 0 x`, deps()).result.reason, 'already_hired');
  assert.equal(dispatchXCommand(me, `xrentplayer ${t2.id} 1 1 2 1 500 0 0 x`, deps()).result.ok, true);
  assert.equal(dispatchXCommand(me, `xrentplayer ${t3.id} 1 1 2 1 500 0 0 x`, deps()).result.ok, true);
  assert.equal(dispatchXCommand(me, `xrentplayer ${t4.id} 1 1 2 1 500 0 0 x`, deps()).result.reason, 'mercenary_full');
});

test('xremovesoldier：解雇后列表减少；重复解雇返回 not_hired', () => {
  const me = newPlayer('fire');
  const target = newPlayer('fire-t');
  grantGold(me, 5000, { reason: 'test' });
  dispatchXCommand(me, `xrentplayer ${target.id} 1 1 2 1 500 0 0 x`, deps());
  assert.equal(mercenary.listHired(me).length, 1);
  const eid = mercenary.listHired(me)[0].id;   // 协议行的 id 就是 eid
  const r = dispatchXCommand(me, `xremovesoldier ${target.id}`, deps());
  assert.equal(r.result.ok, true);
  assert.equal(mercenary.listHired(me).length, 0);
  // 客户端按实体 id 删除（bi.java:19450）
  const rows = push.drain(String(me.id), 10);
  assert.ok(rows.some(x => x.text === `xalter_remove_soldier ${eid}`),
    `应推移除指令：${rows.map(x => x.text).join(' | ')}`);
  assert.equal(dispatchXCommand(me, `xremovesoldier ${target.id}`, deps()).result.reason, 'not_hired');
});
test('出战佣兵以 r13 bit8 实体下发：bF=主人、bk = r45 行 id（窗口 e 显示 Play）', () => {
  const me = newPlayer('merc-follow');
  const target = newPlayer('merc-follow-t');
  playerFor(target.id, world.getMap(1));
  grantGold(me, 5000, { reason: 'test' });
  assert.equal(dispatchXCommand(me, `xrentplayer ${target.id} 1 1 2 1 500 0 0 x`, deps()).result.ok, true);
  const row = mercenary.listHired(me)[0];
  // 未出战：不下发实体
  assert.equal(mercenary.entityRows(me, { x: 4, y: 6 }, () => target).length, 0);
  assert.equal(dispatchXCommand(me, `xsoldierjoin ${row.id}`, deps()).result.ok, true);
  const ents = mercenary.entityRows(me, { x: 4, y: 6, width: 16, height: 12 }, () => target);
  assert.equal(ents.length, 1);
  assert.equal(ents[0].id, row.id, '实体 bk = r=45 行 id');
  assert.ok(ents[0].id >= 1000);
  assert.equal(ents[0].bF, Number(me.id), 'bF = 主人 pid → 客户端 ai.g() 收进 bJ');
  assert.equal(ents[0].name, target.name);
  assert.equal(ents[0].x, 5, '站在主人右边一格');
  // r13 bit8/9 里必须真的带这个实体（客户端渲染/名字）
  const me2 = accounts.findPlayer(me.id);
  const buf = handleMap({ r: '13', pid: String(me.id), map: '1', b: '768' });
  const eid = Buffer.alloc(4); eid.writeInt32BE(row.id);
  const owner = Buffer.alloc(4); owner.writeInt32BE(Number(me.id));
  assert.ok(buf.includes(eid), 'bit8/9 段应包含佣兵实体 id');
  assert.ok(buf.includes(owner), 'bit8 段应包含主人 pid（bF）');
  assert.ok(me2.mercenaries[0].active === true);
});

test('xsoldierjoin / xsoldierkick：出战状态切换（窗口 e 的已加入/离开队伍）', () => {
  const me = newPlayer('active');
  const target = newPlayer('active-t');
  grantGold(me, 5000, { reason: 'test' });
  dispatchXCommand(me, `xrentplayer ${target.id} 1 1 2 1 500 0 0 x`, deps());
  const eid = mercenary.listHired(me)[0].id;
  assert.equal(dispatchXCommand(me, `xsoldierjoin ${eid}`, deps()).result.ok, true);
  assert.equal(me.mercenaries[0].active, true);
  assert.equal(dispatchXCommand(me, `xsoldierkick ${eid}`, deps()).result.ok, true);
  assert.equal(me.mercenaries[0].active, false);
  assert.equal(dispatchXCommand(me, 'xsoldierjoin 999999', deps()).result.reason, 'not_hired');
});
