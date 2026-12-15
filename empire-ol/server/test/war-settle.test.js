// 世界大战自动结算：battleEndsAt 后按国力判胜负、国库发奖/扣战利品、战报可查。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleBattleReport } from '../src/handlers.js';
import * as social from '../src/social.js';
import { liveops } from '../src/liveopsStore.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return accounts.createPlayer(`uid-${t}`, `战${t.slice(-6)}`, {}).player;
}

test('battleEndsAt 后自动结算：国力高者胜，守方未付储备 → 5% 国库战利品', () => {
  const a = newPlayer('auto-a');
  const b = newPlayer('auto-b');
  const na = social.createNation(a, `强${Date.now() % 100000}`);
  const nb = social.createNation(b, `弱${Date.now() % 100000}`);
  assert.equal(na.ok, true);
  assert.equal(nb.ok, true);
  const A = liveops.state.nations[na.nation.id];
  const B = liveops.state.nations[nb.nation.id];
  A.treasury = 1000;
  B.treasury = 500;

  const t0 = Date.now();
  const decl = social.declareWar(a, nb.nation.id, 0, { now: t0 });
  assert.equal(decl.ok, true, JSON.stringify(decl));
  const warId = decl.war.id;
  // 时间推进到 battle 结束后（严格大于 battleEndsAt）
  const after = t0 + social.WAR_PREP_MS + social.WAR_BATTLE_MS + 1000;

  const list = social.warList({ now: after });
  const war = list.find(w => w.id === warId);
  assert.equal(war.state, 'settled', '到点必须自动结算');
  assert.equal(war.winnerNationId, na.nation.id, '国力高（1000+成员×100）胜');
  assert.equal(war.report.spoils, 25, '败方国库 500 的 5%（守方未付储备）');
  assert.equal(war.report.payout, 25, '储备金 0 + 战利品 25');

  const A2 = liveops.state.nations[na.nation.id];
  const B2 = liveops.state.nations[nb.nation.id];
  assert.equal(A2.treasury, 1025, '胜方国库 1000 + 25');
  assert.equal(B2.treasury, 475, '败方国库 500 - 25');

  // r=27 type=2 战况里能看到结算结果（胜方/败方/+奖励）
  const buf = handleBattleReport({ type: '2' });
  assert.equal(buf[0], 27);
  const n = buf.readInt16BE(4);
  let p = 6;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let k = 0; k < 3; k++) {
      const len = buf.readUInt16BE(p); p += 2;
      row.push(buf.subarray(p, p + len).toString()); p += len;
    }
    rows.push(row);
  }
  const mine = rows.find(r => r[1].includes(na.nation.name) && r[1].includes(nb.nation.name));
  assert.ok(mine, '战报行应包含双方国家名');
  assert.ok(mine[0].includes(na.nation.name), '第一列 = 胜方');
  // 表头第 3 列是 av.d(920)「军力」；不能把战利品金额塞进来
  assert.ok(!mine[2].startsWith('+'), '第三列 = 军力，不是 +奖励');
  const wn = liveops.state.nations[na.nation.id];
  assert.equal(mine[2], String(social.nationPower(wn)), '第三列 = 胜方国力');
});

test('心跳会推进战争结算（没人看战报也会到点结算）', async () => {
  const { handleHeartbeat } = await import('../src/handlers.js');
  const a = newPlayer('hb-a');
  const b = newPlayer('hb-b');
  const na = social.createNation(a, `心${Date.now() % 100000}`);
  const nb = social.createNation(b, `跳${Date.now() % 100000}`);
  const A = liveops.state.nations[na.nation.id];
  const B = liveops.state.nations[nb.nation.id];
  A.treasury = 800;
  B.treasury = 200;
  const t0 = Date.now() - (social.WAR_PREP_MS + social.WAR_BATTLE_MS + 5000);
  const decl = social.declareWar(a, nb.nation.id, 0, { now: t0 });
  assert.equal(decl.ok, true, JSON.stringify(decl));
  // 心跳触发 advanceWars（真实现在 Time）
  handleHeartbeat({ r: '12', pid: String(a.id), map: '1' });
  const war = social.warInfo(decl.war.id);
  assert.equal(war.state, 'settled');
  assert.equal(war.winnerNationId, na.nation.id);
});

test('国战胜利夺取败方王城据点，r=27 type=3 信息库显示占领国', () => {
  const a = newPlayer('cap-a');
  const b = newPlayer('cap-b');
  const na = social.createNation(a, `攻${Date.now() % 100000}`);
  const nb = social.createNation(b, `守${Date.now() % 100000}`);
  assert.equal(na.ok, true);
  assert.equal(nb.ok, true);
  const A = liveops.state.nations[na.nation.id];
  const B = liveops.state.nations[nb.nation.id];
  A.treasury = 2000;
  B.treasury = 300;
  const t0 = Date.now() - (social.WAR_PREP_MS + social.WAR_BATTLE_MS + 5000);
  const decl = social.declareWar(a, nb.nation.id, 0, { now: t0 });
  assert.equal(decl.ok, true, JSON.stringify(decl));
  const war = social.warInfo(decl.war.id);
  assert.equal(war.state, 'settled');
  assert.equal(war.winnerNationId, na.nation.id);
  assert.equal(war.report.captured.seatNationId, nb.nation.id, '夺取败方王城');
  assert.equal(war.report.captured.toNationId, na.nation.id);
  assert.equal(social.strongholdOwnerOf(nb.nation.id), String(na.nation.id));

  // 信息库行：败方那一行的「国家名」变成占领国
  const idx = social.listNations().findIndex(n => String(n.id) === String(nb.nation.id));
  assert.ok(idx >= 0);
  const buf = handleBattleReport({ type: '3' });
  assert.equal(buf[0], 27);
  const count = buf.readInt16BE(4);
  let p = 6;
  const rows = [];
  for (let i = 0; i < count; i++) {
    const row = [];
    for (let k = 0; k < 3; k++) {
      const len = buf.readUInt16BE(p); p += 2;
      row.push(buf.subarray(p, p + len).toString()); p += len;
    }
    rows.push(row);
  }
  assert.equal(rows[idx][1], na.nation.name, '败方据点归属显示胜方');
  assert.ok(rows[idx][2].includes(','), '坐标 x,y');
});
