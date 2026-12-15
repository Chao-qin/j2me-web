import test from 'node:test';
import assert from 'node:assert/strict';
import * as quests from '../src/quests.js';

function newPlayer(over = {}) {
  return {
    id: 'q-player', level: 5, exp: 0, gold: 0, bag: [], worn: {}, skills: [],
    quests: {}, ...over,
  };
}

test('接取校验：minLevel / prerequisites / 已接状态', () => {
  quests.setQuestDefs([
    { id: 2001, name: '高级任务', type: 'kill', count: 1, targetDefIds: [5001], minLevel: 10 },
    { id: 2002, name: '前置任务', type: 'kill', count: 1, targetDefIds: [5001] },
    { id: 2003, name: '后续任务', type: 'kill', count: 1, targetDefIds: [5001], prerequisites: [2002] },
  ]);
  const p = newPlayer({ level: 1 });

  const low = quests.accept(p, 2001);
  assert.equal(low.ok, false);
  assert.equal(low.reason, 'level_too_low');
  assert.equal(low.minLevel, 10);

  const pre = quests.accept(p, 2003);
  assert.equal(pre.ok, false);
  assert.equal(pre.reason, 'prerequisites_not_met');
  assert.deepEqual(pre.prerequisites, [2002]);

  assert.equal(quests.accept(p, 2002).ok, true);
  assert.equal(quests.accept(p, 2002).reason, 'already_taken');

  // 前置任务已领取后才能接后续
  p.quests['2002'].state = 'claimed';
  assert.equal(quests.accept(p, 2003).ok, true);
  assert.equal(quests.stateOf(p, 2003).state, 'active');
});

test('repeatable：已领取后可重新接取；非 repeatable 不可', () => {
  quests.setQuestDefs([
    { id: 2101, name: '日常', type: 'kill', count: 1, targetDefIds: [5001], repeatable: true },
    { id: 2102, name: '一次性', type: 'kill', count: 1, targetDefIds: [5001] },
  ]);
  const p = newPlayer();
  assert.equal(quests.accept(p, 2101).ok, true);
  assert.equal(quests.accept(p, 2102).ok, true);

  p.quests['2101'].state = 'claimed';
  p.quests['2102'].state = 'claimed';

  const again = quests.accept(p, 2101);
  assert.equal(again.ok, true, 'repeatable 可重接');
  assert.equal(quests.stateOf(p, 2101).state, 'active');
  assert.equal(quests.accept(p, 2102).reason, 'already_taken', '一次性任务不能重接');
});

test('claim：reward.skills 自动学会并去重；chainNextId 自动接续', () => {
  quests.setQuestDefs([
    {
      id: 2201, name: '链式一', type: 'kill', count: 1, targetDefIds: [5001],
      chainNextId: 2202,
      reward: { exp: 10, gold: 10, items: [], skills: [2] },
    },
    {
      id: 2202, name: '链式二', type: 'kill', count: 1, targetDefIds: [5001],
      reward: { exp: 10, gold: 10, items: [], skills: [2, 3] },
    },
  ]);
  const p = newPlayer({ level: 8, skills: [] });

  assert.equal(quests.accept(p, 2201).ok, true);
  quests.onKill(p, [5001]);
  assert.equal(quests.stateOf(p, 2201).state, 'done');

  const r = quests.claim(p, 2201);
  assert.equal(r.ok, true);
  assert.ok(r.chain, '返回链式接取结果');
  assert.equal(r.chain.ok, true);
  assert.equal(quests.stateOf(p, 2202).state, 'active', 'chainNextId 自动接取');

  const learned = p.skills.map(s => Number(s.id));
  assert.equal(learned.filter(id => id === 2).length, 1, '技能 2 只学一次');

  // 第二个任务也奖励技能 2（已会）+ 3（新）
  quests.onKill(p, [5001]);
  assert.equal(quests.claim(p, 2202).ok, true);
  const finalIds = p.skills.map(s => Number(s.id));
  assert.equal(finalIds.filter(id => id === 2).length, 1, '重复奖励不叠加');
  assert.equal(finalIds.includes(3), true, '新技能自动学会');
});

test('talk / visit 进度钩子：按 targetDefIds 匹配 npc/map id', () => {
  quests.setQuestDefs([
    { id: 2301, name: '拜访长老', type: 'talk', count: 1, targetDefIds: [8002], reward: { exp: 0, gold: 0 } },
    { id: 2302, name: '探索荒村', type: 'visit', count: 1, targetDefIds: [2], reward: { exp: 0, gold: 0 } },
  ]);
  const p = newPlayer();

  assert.equal(quests.accept(p, 2301).ok, true);
  assert.equal(quests.accept(p, 2302).ok, true);

  assert.deepEqual(quests.onTalk(p, 9999), [], '不匹配的 NPC 不推进');
  const talk = quests.onTalk(p, 8002);
  assert.equal(talk.length, 1);
  assert.equal(talk[0].id, 2301);
  assert.equal(quests.stateOf(p, 2301).state, 'done');

  assert.deepEqual(quests.onVisit(p, 1), [], '不匹配的地图不推进');
  const visit = quests.onVisit(p, 2);
  assert.equal(visit.length, 1);
  assert.equal(visit[0].id, 2302);
  assert.equal(quests.stateOf(p, 2302).state, 'done');

  // 未接取时不推进
  const q = newPlayer();
  assert.deepEqual(quests.onTalk(q, 8002), []);
  assert.deepEqual(quests.onVisit(q, 2), []);
});


test('claim：reward.rep / reward.contrib 累计到 player.stats（r=41 c(96)/c(95)）', () => {
  quests.setQuestDefs([
    { id: 2301, name: '声望任务', type: 'kill', count: 1, targetDefIds: [5001],
      reward: { exp: 10, gold: 0, rep: 7, contrib: 3 } },
  ]);
  const p = newPlayer();
  assert.equal(quests.accept(p, 2301).ok, true);
  p.quests['2301'].state = 'done';
  const r = quests.claim(p, 2301);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(p.stats.rep, 7, '声望值奖励已累计');
  assert.equal(p.stats.nationContrib, 3, '国家贡献度奖励已累计');
  // 重发不会重复累计
  assert.equal(quests.claim(p, 2301).ok, false);
  assert.equal(p.stats.rep, 7);
});
