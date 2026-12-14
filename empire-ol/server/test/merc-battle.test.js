// 佣兵参与战斗结算：出战佣兵在服务端回合里额外出手（客户端按槽位 15 播放）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { battles } from '../src/battle.js';
import * as mercenary from '../src/mercenary.js';
import { accounts, playerFor, handleBattleAction } from '../src/handlers.js';
import { world } from '../src/world.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.createPlayer(`uid-${t}`, `战${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  return acc;
}

function hitCount(buf) {
  // battleRoundResponse: [30][round u8][bid i32][sec i16][aA u8][n i16] + n×12
  const n = buf.readInt16BE(9);
  let p = 11;
  let playerHits = 0;
  for (let i = 0; i < n; i++) {
    const rec = buf.subarray(p, p + 12);
    if (rec[0] === 71 && rec[1] === 15 && rec[2] < 20) playerHits++;
    p += 12;
  }
  return playerHits;
}

test('active 佣兵进入 battle.allies，并在回合里额外造成一次伤害', () => {
  const p = newPlayer('merc-battle');
  p.mercenaries = [{
    sid: '9001', eid: 1900001, name: '佣兵甲', level: 10,
    hp: 300, maxHp: 300, mp: 50, maxMp: 50, skills: [1], active: true,
    expiresAt: Date.now() + 3600_000,
  }];
  const allies = mercenary.battleAllies(p);
  assert.equal(allies.length, 1);
  assert.ok(allies[0].atk > 0);
  assert.equal(allies[0].slot, 15);

  const map = world.getMap(1);
  battles.start({
    pid: p.id, map, player: p,
    groupId: map.monsterGroups[0]?.id ?? 1,
    mercenaries: allies,
  });
  const s = battles.get(p.id);
  assert.equal(s.allies.length, 1);
  assert.equal(s.allies[0].name, '佣兵甲');

  const resp = battles.round(p.id, {});
  assert.ok(resp && resp[0] === 30);
  assert.ok(hitCount(resp) >= 2, `玩家 + 佣兵至少 2 次命中（实际 ${hitCount(resp)}）`);
});

test('未出战佣兵不进入战斗', () => {
  const p = newPlayer('merc-idle');
  p.mercenaries = [{
    sid: '9002', eid: 1900002, name: '佣兵乙', level: 5,
    hp: 100, maxHp: 100, active: false, expiresAt: Date.now() + 3600_000,
  }];
  assert.equal(mercenary.battleAllies(p).length, 0);
});


test('r=30 首回合：出战佣兵与玩家各产生一次 actor=15 攻击头', () => {
  const p = newPlayer('merc-http');
  p.mercenaries = [{
    sid: '9101', eid: 1910001, name: '佣兵丙', level: 8,
    hp: 240, maxHp: 240, mp: 20, maxMp: 50, skills: [], active: true,
    expiresAt: Date.now() + 3600_000,
  }];
  const resp = handleBattleAction({ r: '30', pid: p.id, map: '1', bid: '1', rnd: '1', p: '' });
  assert.equal(resp[0], 30);
  const n = resp.readInt16BE(9);
  let pos = 11;
  let headers15 = 0;
  for (let i = 0; i < n; i++) {
    const rec = resp.subarray(pos, pos + 12); pos += 12;
    if (rec[0] === 70 && rec[1] === 15 && rec[4] >= 1) headers15++;
  }
  assert.equal(headers15, 2, `玩家 + 佣兵应有两个 actor=15 攻击头（实际 ${headers15}）`);
});
