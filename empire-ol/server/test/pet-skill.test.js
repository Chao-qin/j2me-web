// 宠物技能学习（聊天命令 xpetlearn / xpetforget）
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as activities from '../src/activities.js';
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

test('宠物训练师窗口 58 原生菜单：ce type4 e=99 f=1 m=<skillId> 学习技能', () => {
  const t = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.createPlayer(`uid-${t}`, `训${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  grantGold(acc, 1000, { reason: 'test' });
  const pet = pets.adopt(acc, 9001).pet;
  assert.ok(pet);
  const before = goldOf(acc);
  // bp.java case9：`ce.b(ba.k, ba.l, pid, ba.j)` → type4 e=99 f=1 m=技能 id
  const out = activities.dispatchCommands(acc, [{ type: 4, fields: { e: 99, f: 1, m: 5 } }], deps());
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  assert.equal(goldOf(acc), before - 300);
  assert.ok(pets.activeOf(acc).skills.some(s => Number(s.id) === 5));
});
