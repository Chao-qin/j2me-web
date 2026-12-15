// 国战宣战/应战与结算规则（客户端文案 game-strings 1187/1200）：
//   - 宣战带储备金：r=88&df=<国家数字 id>&m1=<金>&m2=<银>（ai.a @ ai.java:1648）
//   - 守方应战并支付同额储备：r=89&war=<warId>（ai.m @ ai.java:1642）
//   - 攻方胜：储备翻倍返还（自己 R + 守方 R）；守方未付 → 随机拆 1 建筑 + 抢 5% 国库
//   - 守方胜：拿攻方全部储备作为赔款；自己付过的储备退回
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleTextMessage } from '../src/handlers.js';
import * as social from '../src/social.js';
import { liveops } from '../src/liveopsStore.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return accounts.createPlayer(`uid-${t}`, `战${t.slice(-6)}`, {}).player;
}

test('r=88 宣战带储备金（金/银各扣国库），r=89 守方应战支付同额', () => {
  const a = newPlayer('dem-a');
  const b = newPlayer('dem-b');
  const na = social.createNation(a, `攻${Date.now() % 100000}`).nation;
  const nb = social.createNation(b, `守${Date.now() % 100000}`).nation;
  const A = liveops.state.nations[na.id];
  const B = liveops.state.nations[nb.id];
  A.treasury = 1000;
  A.silver = 100;
  B.treasury = 800;
  B.silver = 500;

  const resp = handleTextMessage({
    r: '88', pid: String(a.id), df: String(nb.numId), m1: '300', m2: '40',
  });
  assert.equal(resp[0], 88);
  assert.ok(resp.toString('utf8').includes('宣战'), resp.toString('utf8'));
  assert.equal(A.treasury, 700, '攻方扣 300 金');
  assert.equal(A.silver, 60, '攻方扣 40 银（100→60）');
  const war = social.warList().find(w => String(w.attackerNationId) === String(na.id));
  assert.ok(war, '战争已创建');
  assert.equal(war.reserveGold, 300);
  assert.equal(war.reserveSilver, 40);
  assert.equal(war.defenderPaid, false);

  const acc = handleTextMessage({ r: '89', pid: String(b.id), war: war.id });
  assert.equal(acc[0], 89);
  assert.ok(acc.toString('utf8').includes('储备金'), acc.toString('utf8'));
  assert.equal(B.treasury, 500, '守方扣 300 金');
  assert.equal(B.silver, 460, '守方扣 40 银');
  const after = social.warInfo(war.id);
  assert.equal(after.defenderPaid, true);
  assert.equal(after.defenderReserveGold, 300);
  assert.equal(after.defenderReserveSilver, 40);

  // 攻方胜：返回自己 300 + 守方 300（双倍），攻方净 +300
  const settle = social.settleWar(war.id, na.id);
  assert.equal(settle.ok, true, JSON.stringify(settle));
  assert.equal(settle.payoutGold, 600, '攻方获得双倍储备');
  assert.equal(A.treasury, 700 + 600, '攻方国库 700 → 1300');
  assert.equal(B.treasury, 500, '守方只损失已付储备，不再被抢 5%');
  assert.equal(settle.war.report.buildingRemoved, null);
});

test('守方未付储备：攻方胜 → 抢 5% 国库 + 随机拆 1 座建筑', () => {
  const a = newPlayer('unp-a');
  const b = newPlayer('unp-b');
  const na = social.createNation(a, `攻二${Date.now() % 100000}`).nation;
  const nb = social.createNation(b, `守二${Date.now() % 100000}`).nation;
  const A = liveops.state.nations[na.id];
  const B = liveops.state.nations[nb.id];
  A.treasury = 1000;
  B.treasury = 500;
  B.buildings = { 53: { id: 53, level: 2 }, 54: { id: 54, level: 1 } };
  const war = social.declareWar(a, nb.id, 100).war;
  const settle = social.settleWar(war.id, na.id);
  assert.equal(settle.ok, true, JSON.stringify(settle));
  assert.equal(settle.spoilsGold, 25, '5% × 500');
  assert.equal(B.treasury, 475);
  assert.equal(Object.keys(B.buildings).length, 1, '随机拆掉 1 座建筑');
  assert.ok(settle.war.report.buildingRemoved);
  // 攻方：自己储备 100 返还 + 战利品 25
  assert.equal(settle.payoutGold, 125);
  assert.equal(A.treasury, 900 + 125);
});

test('守方胜：拿攻方全部储备；已付储备退回', () => {
  const a = newPlayer('defw-a');
  const b = newPlayer('defw-b');
  const na = social.createNation(a, `攻三${Date.now() % 100000}`).nation;
  const nb = social.createNation(b, `守三${Date.now() % 100000}`).nation;
  const A = liveops.state.nations[na.id];
  const B = liveops.state.nations[nb.id];
  A.treasury = 1000;
  B.treasury = 800;
  const war = social.declareWar(a, nb.id, 300).war;
  assert.equal(A.treasury, 700);
  assert.equal(social.acceptWarDemand(b, war.id).ok, true);
  assert.equal(B.treasury, 500);
  const settle = social.settleWar(war.id, nb.id);
  assert.equal(settle.ok, true, JSON.stringify(settle));
  assert.equal(settle.payoutGold, 600, '攻方 300 赔款 + 自己 300 储备退回');
  assert.equal(B.treasury, 1100);
  assert.equal(A.treasury, 700, '攻方不再拿回储备');
});

test('r=88 非国王/目标不存在/国库不足都回文案且不建战争', () => {
  const a = newPlayer('err-a');
  const b = newPlayer('err-b');
  const c = newPlayer('err-c');
  const na = social.createNation(a, `攻四${Date.now() % 100000}`).nation;
  const nb = social.createNation(b, `守四${Date.now() % 100000}`).nation;
  assert.equal(social.joinNation(c, na.id).ok, true, '普通成员');
  const before = social.warList().length;
  const notKing = handleTextMessage({ r: '88', pid: String(c.id), df: String(nb.numId), m1: '1' });
  assert.equal(notKing[0], 88);
  assert.ok(notKing.toString('utf8').includes('国王'), notKing.toString('utf8'));
  const missing = handleTextMessage({ r: '88', pid: String(a.id), df: '999999', m1: '1' });
  assert.ok(missing.toString('utf8').includes('不存在'));
  const poor = handleTextMessage({ r: '88', pid: String(a.id), df: String(nb.numId), m1: '999999' });
  assert.ok(poor.toString('utf8').includes('国库'));
  assert.equal(social.warList().length, before, '失败不创建战争');
});
