import test from 'node:test';
import assert from 'node:assert/strict';
import * as skills from '../src/skills.js';

// 注入两个带职业/种族/性别/前置要求的自定义技能
skills.setSkillDefs([
  {
    id: 101, name: '战士专精', reqLevel: 1, reqJob: 1, reqRace: 1, reqSex: 1,
    reqSkill: 1, reqSkillLevel: 1, cost: 2, maxLevel: 3,
    power1: 54, powerValue1: 20,
  },
  {
    id: 102, name: '进阶专精', reqLevel: 1, reqSkill: 101, reqSkillLevel: 2,
    cost: 1, maxLevel: 2,
    power1: 54, powerValue1: 30,
  },
]);

function newPlayer(extra = {}) {
  return { id: 's1', name: 'S', level: 1, skills: [], ...extra };
}

function learnedValue(player, id) {
  return player.skills.find(s => Number(s.id) === Number(id))?.value;
}

test('skillPointsOf：缺失时按等级 ×1 初始化，已有值原样返回', () => {
  const p = newPlayer({ level: 7 });
  assert.equal(skills.skillPointsOf(p), 7);
  assert.equal(p.skillPoints, 7);
  p.skillPoints = 3;
  assert.equal(skills.skillPointsOf(p), 3);

  const fresh = newPlayer({ level: 1 });
  assert.equal(skills.skillPointsOf(fresh), 1);
});

test('技能定义包含 cost/upgradeCost/maxLevel', () => {
  const basic = skills.skillDef(1);
  assert.equal(basic.cost, 0);
  assert.ok(basic.maxLevel >= 1);
  const def = skills.skillDef(101);
  assert.equal(def.cost, 2);
  assert.equal(def.upgradeCost, 2);
  assert.equal(def.def, undefined);
});

test('learnSkill 校验等级/职业/种族/性别/前置', () => {
  const tooLow = newPlayer({ level: 1, skillPoints: 10, job: 1, race: 1, sex: 1 });
  assert.equal(skills.learnSkill(tooLow, 4).reason, 'level_too_low');

  const wrongJob = newPlayer({ level: 10, skillPoints: 10, job: 2, race: 1, sex: 1 });
  assert.equal(skills.learnSkill(wrongJob, 101).reason, 'job_mismatch');

  const wrongRace = newPlayer({ level: 10, skillPoints: 10, job: 1, race: 2, sex: 1 });
  assert.equal(skills.learnSkill(wrongRace, 101).reason, 'race_mismatch');

  const wrongSex = newPlayer({ level: 10, skillPoints: 10, job: 1, race: 1, sex: 2 });
  assert.equal(skills.learnSkill(wrongSex, 101).reason, 'sex_mismatch');

  const noPrereq = newPlayer({ level: 10, skillPoints: 10, job: 1, race: 1, sex: 1 });
  const pre = skills.learnSkill(noPrereq, 101);
  assert.equal(pre.ok, false);
  assert.equal(pre.reason, 'prerequisite');
  assert.equal(pre.prerequisite, 1);

  assert.equal(skills.learnSkill(noPrereq, 999).reason, 'not_found');
});

test('learnSkill 扣点并写入 {id,value}；点数不足拒绝', () => {
  const p = newPlayer({ level: 10, skillPoints: 10, job: 1, race: 1, sex: 1 });
  // 先学前置技能 1（cost 0）
  const base = skills.learnSkill(p, 1);
  assert.equal(base.ok, true);
  assert.deepEqual(p.skills.find(s => s.id === 1), { id: 1, value: 1 });

  const r = skills.learnSkill(p, 101);
  assert.equal(r.ok, true);
  assert.equal(r.cost, 2);
  assert.equal(r.level, 1);
  assert.equal(p.skillPoints, 8);
  assert.equal(learnedValue(p, 101), 1);
  assert.equal(skills.knowsSkill(p, 101), true);

  const poor = newPlayer({ level: 10, skillPoints: 0, job: 1, race: 1, sex: 1 });
  skills.learnSkill(poor, 1);
  assert.equal(skills.learnSkill(poor, 101).reason, 'insufficient_skill_points');
  assert.equal(poor.skillPoints, 0);
});

test('upgradeSkill 扣点升级，到 maxLevel 停止；已学会时 learnSkill 等价升级', () => {
  const p = newPlayer({ level: 10, skillPoints: 20, job: 1, race: 1, sex: 1 });
  skills.learnSkill(p, 1);
  skills.learnSkill(p, 101); // level 1, points 18

  const up = skills.upgradeSkill(p, 101);
  assert.equal(up.ok, true);
  assert.equal(up.level, 2);
  assert.equal(p.skillPoints, 16);
  assert.equal(learnedValue(p, 101), 2);

  // learnSkill 对已学技能走升级
  const viaLearn = skills.learnSkill(p, 101);
  assert.equal(viaLearn.ok, true);
  assert.equal(viaLearn.level, 3);
  assert.equal(p.skillPoints, 14);

  assert.equal(skills.upgradeSkill(p, 101).reason, 'max_level');
  assert.equal(skills.upgradeSkill(p, 1).ok, true, '技能 1 可升级');
  assert.equal(skills.upgradeSkill(p, 999).reason, 'not_found');

  const notLearned = newPlayer({ level: 10, skillPoints: 10 });
  assert.equal(skills.upgradeSkill(notLearned, 101).reason, 'not_learned');
});

test('前置技能等级不足会阻止学习，升级后放行', () => {
  const p = newPlayer({ level: 10, skillPoints: 10, job: 1, race: 1, sex: 1 });
  skills.learnSkill(p, 1);
  skills.learnSkill(p, 101); // 101 = 1 级
  const blocked = skills.learnSkill(p, 102);
  assert.equal(blocked.reason, 'prerequisite');
  assert.equal(blocked.prerequisite, 101);
  assert.equal(blocked.requiredLevel, 2);

  assert.equal(skills.upgradeSkill(p, 101).ok, true); // 101 = 2 级
  assert.equal(skills.learnSkill(p, 102).ok, true);
  assert.equal(learnedValue(p, 102), 1);
});

test('setSlot/clearSlot 保留原有行为', () => {
  const p = newPlayer({ level: 10, skillPoints: 10 });
  skills.learnSkill(p, 1);
  assert.equal(skills.setSlot(p, 0, 1).ok, true);
  assert.equal(skills.slotsOf(p)[0], 1);
  const cleared = skills.clearSlot(p, 0);
  assert.equal(cleared.ok, true);
  assert.equal(cleared.slots[0], 0);
  assert.equal(skills.setSlot(p, 0, 999).reason, 'not_learned');
});
