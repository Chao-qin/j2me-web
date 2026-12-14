// 宠物技能学习（聊天命令 xpetlearn / xpetforget）
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as pets from '../src/pets.js';
import { goldOf, grantGold } from '../src/economy.js';
import { world } from '../src/world.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.createPlayer(`uid-${t}`, `宠${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  return acc;
}
const deps = () => ({ resolvePlayer: id => accounts.findPlayer(id), players: accounts.state.players || [] });

test('xpetlearn：出战宠物学技能扣 300 金，技能进入 pet.skills', () => {
  const p = newPlayer('learn');
  grantGold(p, 1000, { reason: 'test' });
  const pet = pets.adopt(p, 9001).pet;
  assert.ok(pet);
  const before = goldOf(p);
  const r = dispatchXCommand(p, 'xpetlearn 5', deps());
  assert.equal(r.result.ok, true, JSON.stringify(r.result));
  assert.equal(goldOf(p), before - 300);
  const saved = accounts.findPlayer(p.id);
  const active = pets.activeOf(saved);
  assert.ok(active.skills.some(s => Number(s.id) === 5), '冰霜箭已学习');
  // 重复学习
  assert.equal(dispatchXCommand(saved, 'xpetlearn 5', deps()).result.reason, 'already_learned');
  // 忘掉
  const off = dispatchXCommand(saved, 'xpetforget 5', deps());
  assert.equal(off.result.ok, true);
  assert.ok(!pets.activeOf(accounts.findPlayer(p.id)).skills.some(s => Number(s.id) === 5));
});

test('没有出战宠物 / 未知技能时失败', () => {
  const p = newPlayer('no-pet');
  assert.equal(dispatchXCommand(p, 'xpetlearn 5', deps()).result.reason, 'no_active_pet');
  const pet = pets.adopt(p, 9001).pet;
  assert.ok(pet);
  assert.equal(dispatchXCommand(p, 'xpetlearn 99999', deps()).result.reason, 'unknown_skill');
});
