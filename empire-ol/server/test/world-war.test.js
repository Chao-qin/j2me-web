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
import { statsOf } from '../src/playerStats.js';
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
  // r=26 窗口是 ad（bi.java:7000 → new ad()），字段语义见 ad.java:96-140：
  // d=争夺时间、e=报名截止、h=在线战斗、i=当前占领、q/p=可宣战国家数。
  assert.match(mine.d, /^\d{2}-\d{2} \d{2}:\d{2}$/, 'd = 争夺时间文本');
  assert.match(mine.e, /^\d{2}-\d{2} \d{2}:\d{2}$/, 'e = 报名截止文本');
  assert.equal(mine.i, nb.nation.name, 'i = 当前占领（默认自己）');
  assert.ok(mine.h.endsWith('据点'), 'h = 在线战斗（战场名）');
  assert.deepEqual(mine.money.slice(3), [0, 0, 0], 'm/n/o = 木/铁/石，未实现为 0');
  assert.ok(mine.q <= mine.p, 'q/p = 可宣战/其它国家数');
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
  assert.equal(statsOf(accounts.findPlayer(a.id)).nationContrib, 1, '宣战累计国家贡献');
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
  assert.match(row.e, /^\d{2}-\d{2} \d{2}:\d{2}$/, '报名截止仍是时间文本');
  assert.equal(row.i, nb.nation.name, '未结算前当前占领仍是目标国');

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

test('r=26 可宣战数 q/p、当前占领 i、结算后据点易主', () => {
  const a = newPlayer('ww-st-a');
  const b = newPlayer('ww-st-b');
  const na = social.createNation(a, `态${Date.now() % 100000}`);
  const nb = social.createNation(b, `势${Date.now() % 100000}`);
  assert.equal(na.ok, true);
  assert.equal(nb.ok, true);
  const tgtNum = social.nationNumId(nb.nation);

  // 无战争：可宣战数 = 其它国家总数；当前占领 = 目标国自己
  let row = parseR26(handleWorldWarList({ pid: String(a.id) })).rows.find(r => r.a === tgtNum);
  assert.deepEqual(row.money.slice(3), [0, 0, 0], 'm/n/o = 木/铁/石 = 0');
  assert.equal(row.i, nb.nation.name, '当前占领 = 目标国');
  const total = row.p;
  assert.equal(row.q, total, '无战争时全部国家可宣战');

  // 宣战后：与我国交战的目标从可宣战数里扣除
  const joined = dispatchXCommand(a, `xjoinworldwar ${tgtNum} 2026-12-14`, deps()).result;
  assert.equal(joined.ok, true, JSON.stringify(joined));
  row = parseR26(handleWorldWarList({ pid: String(a.id) })).rows.find(r => r.a === tgtNum);
  assert.equal(row.q, total - 1, '交战国不再计入可宣战数');
  assert.equal(row.i, nb.nation.name, '未结算前占领不变');

  // 结算给进攻方 → 目标国据点易主
  social.settleWar(joined.war.id, na.nation.id);
  row = parseR26(handleWorldWarList({ pid: String(a.id) })).rows.find(r => r.a === tgtNum);
  assert.equal(row.i, na.nation.name, '结算后当前占领 = 胜方');
  // 国战贡献：宣战者 +1（宣战）+1（结算），双方成员结算各 +1
  assert.equal(statsOf(accounts.findPlayer(a.id)).nationContrib, 2, '宣战 + 结算参与');
  assert.equal(statsOf(accounts.findPlayer(b.id)).nationContrib, 1, '防守方成员结算参与');
});



test('r=27 type=2 观战：第三列是军力（不是战利品 +金额）', () => {
  const a = newPlayer('spect-a');
  const b = newPlayer('spect-b');
  const na = social.createNation(a, `观${Date.now() % 100000}`);
  const nb = social.createNation(b, `战${Date.now() % 100000}`);
  assert.equal(na.ok, true, JSON.stringify(na));
  assert.equal(nb.ok, true, JSON.stringify(nb));
  const decl = social.declareWar(a, nb.nation.id, 0);
  assert.equal(decl.ok, true, JSON.stringify(decl));
  assert.equal(social.settleWar(decl.war.id, na.nation.id).ok, true);

  const buf = handleBattleReport({ type: '2' });
  assert.equal(buf[0], 27);
  assert.equal(buf[3], 2, 'mode=2');
  const n = buf.readInt16BE(4);
  assert.ok(n >= 1);
  let p = 6;
  const utf = () => { const L = buf.readUInt16BE(p); p += 2; const s = buf.subarray(p, p + L).toString('utf8'); p += L; return s; };
  let found = null;
  for (let i = 0; i < n; i++) {
    const row = [utf(), utf(), utf()];
    if (row[1].includes('胜')) found = row;
  }
  assert.ok(found, '应包含已结算战况行');
  assert.ok(!found[2].startsWith('+'), `第三列不能是战利品金额：${found[2]}`);
  const winner = social.nationOf(accounts.findPlayer(a.id));
  assert.equal(found[2], String(social.nationPower(winner)), '第三列 = 胜方军力（国力）');
});
