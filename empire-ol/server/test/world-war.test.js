// 世界大战（窗口 ad 127）闭环：r=26 国家列表 → xjoinworldwar 宣战 → r=27 战况。
//
// 客户端证据：
//   bi.java:13160  主菜单「世界大战」→ ai.u() = r=26&pid=
//   bi.java:7010   case 26 → new ad()，行 = p(a 数字国家id, b 状态, c 争夺时间,
//                  d 国战时间文本, e 防守方, h 国家战场, i 进攻方 …)
//   ai.java:3919   r=26 解析：u8 26, i16 n, n×p, 尾部 i32 bc（我的国家数字 id）
//   bi.java:1086   参战确认 → `xjoinworldwar <p.a> <p.a()>`（第二参是日期，不是金币）
//   ai.java:1620   r=27 type=1&wmap=&warDate=；ai.java:3961 解析战况表
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleWorldWarList, handleBattleReport, handlePList } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as social from '../src/social.js';
import { liveops } from '../src/liveopsStore.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return accounts.createPlayer(`uid-${t}`, `战${t.slice(-6)}`, {}).player;
}
const deps = () => ({ resolvePlayer: id => accounts.findPlayer(id), players: accounts.state.players || [] });

function parseR26(buf) {
  let p = 0;
  const head = buf.readUInt8(p++);
  const n = buf.readInt16BE(p); p += 2;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const a = buf.readInt32BE(p); p += 4;
    let len = buf.readUInt16BE(p); p += 2;
    const b = buf.subarray(p, p + len).toString('utf8'); p += len;
    const c = buf.readBigInt64BE(p); p += 8;
    len = buf.readUInt16BE(p); p += 2;
    const d = buf.subarray(p, p + len).toString('utf8'); p += len;
    len = buf.readUInt16BE(p); p += 2;
    const e = buf.subarray(p, p + len).toString('utf8'); p += len;
    const f = buf.readUInt8(p++); const g = buf.readUInt8(p++);
    len = buf.readUInt16BE(p); p += 2;
    const h = buf.subarray(p, p + len).toString('utf8'); p += len;
    len = buf.readUInt16BE(p); p += 2;
    const ii = buf.subarray(p, p + len).toString('utf8'); p += len;
    const money = [0, 1, 2, 3, 4, 5].map(() => { const v = buf.readInt32BE(p); p += 4; return v; });
    const pp = buf.readInt16BE(p); p += 2;
    const q = buf.readInt16BE(p); p += 2;
    rows.push({ a, b, c, d, e, f, g, h, i: ii, money, p: pp, q });
  }
  const myNumId = buf.readInt32BE(p); p += 4;
  return { head, rows, myNumId, consumed: p, total: buf.length };
}

test('r=26 世界大战：列出别国（数字 id/名称/日期）+ 尾部我的国家 id', () => {
  const a = newPlayer('ww-a');
  const b = newPlayer('ww-b');
  const na = social.createNation(a, `甲${Date.now() % 100000}`);
  const nb = social.createNation(b, `乙${Date.now() % 100000}`);
  assert.equal(na.ok, true);
  assert.equal(nb.ok, true);

  const got = parseR26(handleWorldWarList({ pid: String(a.id) }));
  assert.equal(got.head, 26);
  assert.equal(got.consumed, got.total, 'r=26 字节完全消费（含尾部 bc）');
  assert.equal(got.myNumId, social.nationNumId(na.nation), '尾部 = 我的国家数字 id');
  const mine = got.rows.find(r => r.a === social.nationNumId(nb.nation));
  assert.ok(mine, '列表包含对方国家');
  // 客户端：列表两列 = p.d（时间）/ p.b+「战斗」；详情 = 国战时间 p.d、
  // 国家战场 p.h、进攻方 p.i、防守方 p.e（ad.java:20-29 / bi.java:1015-1031）。
  assert.match(mine.d, /^\d{2}-\d{2} \d{2}:\d{2}$/, 'd = 国战时间文本');
  assert.equal(mine.e, nb.nation.name, 'e = 防守方（目标国）');
  assert.equal(mine.i, na.nation.name, 'i = 进攻方（我国）');
  assert.ok(mine.h.endsWith('据点'), 'h = 国家战场（据点）');
  assert.ok(!got.rows.some(r => r.a === social.nationNumId(na.nation)), '不列自己的国家');
  assert.ok(Number(mine.c) > 1_600_000_000_000n, '争夺时间是完整毫秒（big64，不是被 |0 截断）');
});

test('xjoinworldwar <国家数字id> <日期>：国王宣战成功，列表变「交战中」，r=27 有战况', () => {
  const a = newPlayer('ww-lead');
  const b = newPlayer('ww-target');
  const c = newPlayer('ww-member');
  const na = social.createNation(a, `攻${Date.now() % 100000}`);
  const nb = social.createNation(b, `守${Date.now() % 100000}`);
  assert.equal(na.ok, true);
  assert.equal(nb.ok, true);
  social.joinNation(c, na.nation.id);

  const numId = social.nationNumId(nb.nation);
  const date = '2026-12-14';
  // 非国王不能宣战
  assert.equal(dispatchXCommand(c, `xjoinworldwar ${numId} ${date}`, deps()).result.reason, 'no_permission');

  const r = dispatchXCommand(a, `xjoinworldwar ${numId} ${date}`, deps());
  assert.equal(r.result.ok, true, JSON.stringify(r.result));
  assert.equal(r.result.war.attackerNationId, na.nation.id);
  assert.equal(r.result.war.defenderNationId, nb.nation.id);
  assert.equal(r.result.war.reserveGold, 0, '客户端不带金额 → 不冻结国库');

  // 重复宣战
  assert.equal(dispatchXCommand(a, `xjoinworldwar ${numId} ${date}`, deps()).result.reason, 'already_at_war');

  // 窗口列表的状态列
  const got = parseR26(handleWorldWarList({ pid: String(a.id) }));
  const row = got.rows.find(x => x.a === numId);
  assert.ok(row);
  assert.equal(row.b, '正在', '第二列渲染为「正在战斗」');
  assert.equal(row.e, nb.nation.name, '交战后防守方');
  assert.equal(row.i, na.nation.name, '交战后进攻方');
  assert.ok(Number(row.money[0]) >= 0, '备战费用（金，j）');

  // r=27 type=1（已参战国家列表）与 type=2（观战）
  const t1 = handleBattleReport({ type: '2' });
  assert.equal(t1[0], 27);
  const mode = t1.readUInt8(3);
  assert.equal(mode, 2);
});


function parseR25(buf) {
  let p = 0;
  assert.equal(buf.readUInt8(p++), 25);
  const n = buf.readInt16BE(p); p += 2;
  const rows = [];
  for (let k = 0; k < n; k++) {
    const a = buf.readInt32BE(p); p += 4;
    const m = buf.readInt32BE(p); p += 4;
    let len = buf.readUInt16BE(p); p += 2;
    const i = buf.subarray(p, p + len).toString('utf8'); p += len;
    const nn = buf.readInt32BE(p); p += 4;
    len = buf.readUInt16BE(p); p += 2;
    const e = buf.subarray(p, p + len).toString('utf8'); p += len;
    len = buf.readUInt16BE(p); p += 2;
    const d = buf.subarray(p, p + len).toString('utf8'); p += len;
    const j = buf.readInt32BE(p); p += 4;
    p += 4 + 4;
    len = buf.readUInt16BE(p); p += 2;
    const h = buf.subarray(p, p + len).toString('utf8'); p += len;
    const o = buf.readInt32BE(p); p += 4;
    const bl = buf.readUInt8(p); p += 1;
    rows.push({ a, m, i, n: nn, e, d, j, h, o, bl });
  }
  return { rows, consumed: p, total: buf.length };
}

test('r=25 国战列表：时间/进攻方/防守方 + 应战/胜利标记', () => {
  const a = newPlayer('l25-a');
  const b = newPlayer('l25-b');
  const na = social.createNation(a, `攻${Date.now() % 100000}`);
  const nb = social.createNation(b, `守${Date.now() % 100000}`);
  assert.equal(na.ok, true);
  assert.equal(nb.ok, true);
  const numA = social.nationNumId(na.nation);
  const numB = social.nationNumId(nb.nation);
  liveops.state.nations[na.nation.id].treasury = 500;
  const decl = social.declareWar(a, nb.nation.id, 100);
  assert.equal(decl.ok, true, JSON.stringify(decl));

  const got = parseR25(handlePList({ pid: String(a.id) }));
  assert.equal(got.consumed, got.total, 'r25 字节完全消费');
  const row = got.rows.find(r => r.i === na.nation.name && r.e === nb.nation.name);
  assert.ok(row, '国战列表应含本场战争');
  assert.match(row.d, /^\d{2}-\d{2} \d{2}:\d{2}$/, 'd = 争夺时间文本');
  assert.equal(row.m, numA, 'm = 进攻方数字 id');
  assert.equal(row.n, numB, 'n = 防守方数字 id');
  assert.equal(row.o, -1, '未结算时 o = -1');
  assert.equal(row.bl, 1, '未结算 → 客户端显示「应战」');
  assert.equal(row.j, 100, '备战费用');
  assert.ok(row.h.endsWith('据点'), 'h = 国家战场');

  // 结算后：o = 胜方数字 id（客户端按 o==m/n 显示胜利）
  social.settleWar(decl.war.id, na.nation.id);
  const after = parseR25(handlePList({ pid: String(a.id) })).rows
    .find(r => r.i === na.nation.name && r.e === nb.nation.name);
  assert.ok(after);
  assert.equal(after.o, numA, '胜方数字 id');
  assert.equal(after.bl, 0, '已结算不再显示「应战」');
});

test('r=26 战争状态 m/n/o：无战争不误报胜利；结算后 o=胜方 id', () => {
  const a = newPlayer('ww-st-a');
  const b = newPlayer('ww-st-b');
  const na = social.createNation(a, `态${Date.now() % 100000}`);
  const nb = social.createNation(b, `势${Date.now() % 100000}`);
  assert.equal(na.ok, true);
  assert.equal(nb.ok, true);
  const myNum = social.nationNumId(na.nation);
  const tgtNum = social.nationNumId(nb.nation);

  // 无战争：m/n 是双方 id，o=0（客户端：「不接受战争」，不是「进攻方胜利」）
  let row = parseR26(handleWorldWarList({ pid: String(a.id) })).rows.find(r => r.a === tgtNum);
  assert.deepEqual(row.money.slice(3), [myNum, tgtNum, -1]);

  // 宣战（prep/battle）：仍无胜方
  const joined = dispatchXCommand(a, `xjoinworldwar ${tgtNum} 2026-12-14`, deps()).result;
  assert.equal(joined.ok, true, JSON.stringify(joined));
  row = parseR26(handleWorldWarList({ pid: String(a.id) })).rows.find(r => r.a === tgtNum);
  assert.deepEqual(row.money.slice(3), [myNum, tgtNum, -1], '进行中 o=-1');

  // 结算给进攻方
  social.settleWar(joined.war.id, na.nation.id);
  row = parseR26(handleWorldWarList({ pid: String(a.id) })).rows.find(r => r.a === tgtNum);
  assert.deepEqual(row.money.slice(3), [myNum, tgtNum, myNum], 'o=进攻方 id → 客户端显示进攻方胜利');

  // 再打一局并结算给防守方
  const again = dispatchXCommand(a, `xjoinworldwar ${tgtNum} 2026-12-15`, deps()).result;
  assert.equal(again.ok, true, JSON.stringify(again));
  social.settleWar(again.war.id, nb.nation.id);
  row = parseR26(handleWorldWarList({ pid: String(a.id) })).rows.find(r => r.a === tgtNum);
  assert.deepEqual(row.money.slice(3), [myNum, tgtNum, tgtNum], 'o=防守方 id → 显示防守方胜利');
});
