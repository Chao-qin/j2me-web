import test from 'node:test';
import assert from 'node:assert/strict';
import { BattleStore } from '../src/battle.js';
import * as skills from '../src/skills.js';
import { STATUS } from '../src/status.js';

// 自定义技能：毒击（附中毒）、雷霆群攻（魔法 area=1）、毒牙（怪物用）
skills.setSkillDefs([
  {
    id: 77, name: '毒击', kind: 'attack', attackType: 1, useMP: 0, round: 2,
    power1: 60, powerValue1: 20, statusBit1: 3, // 3 → POISON
  },
  {
    id: 78, name: '雷霆万钧', kind: 'attack', attackType: 3, area: 1, useMP: 0, round: 1,
    power1: 60, powerValue1: 40, hits: 1,
  },
  {
    id: 79, name: '毒牙', kind: 'attack', attackType: 1, useMP: 0, round: 3,
    power1: 60, powerValue1: 5, statusBit1: 3,
  },
]);

const RNG = () => 0;

function player(over = {}) {
  return {
    id: 'p1', name: '甲', level: 3, str: 10, vit: 10,
    hp: 500, maxHp: 500, mp: 50, maxMp: 50, bag: [], worn: {},
    speed: 999, ...over,
  };
}

function mapWith(members, defs, extra = {}) {
  return {
    id: 1,
    monsterGroups: [{ id: 1, members, ...(extra.group || {}) }],
    monsterDefs: defs,
    ...(extra.map || {}),
  };
}

test('PvE：回合读取 order.targetSlot；非法槽位回退第一个存活目标', () => {
  const store = new BattleStore();
  const map = mapWith(
    [{ id: 7001, flag: 0 }, { id: 7002, flag: 1 }],
    [
      { id: 7001, name: '甲怪', level: 2, hp: 500 },
      { id: 7002, name: '乙怪', level: 2, hp: 500 },
    ],
  );
  const s = store.start({ pid: 't1', map, player: player({ id: 't1' }), groupId: 1 });
  assert.equal(s.monsters[0].hp, 500);
  assert.equal(s.monsters[1].hp, 500);

  // 指定槽位 1 → 只打第二只
  store.round('t1', { order: { kind: 'attack', targetSlot: 1 }, rng: RNG });
  assert.equal(s.monsters[0].hp, 500, '槽位 0 不应被打');
  assert.ok(s.monsters[1].hp < 500, '槽位 1 应被打');

  // 非法槽位 99 → 回退第一个存活目标（槽位 0）
  const hp1 = s.monsters[1].hp;
  store.round('t1', { order: { kind: 'attack', targetSlot: 99 }, rng: RNG });
  assert.ok(s.monsters[0].hp < 500, '非法槽位应回退到第一个存活敌人');
  assert.equal(s.monsters[1].hp, hp1, '合法槽位不再被误伤');
  store.end('t1');
});

test('PvE：技能等级取已学等级，MP 消耗与伤害随等级上升', () => {
  const map = mapWith(
    [{ id: 7101, flag: 0 }],
    [{ id: 7101, name: '木桩', level: 1, hp: 5000 }],
  );

  const run = (level) => {
    const store = new BattleStore();
    const s = store.start({
      pid: `lv${level}`,
      map,
      player: player({ id: `lv${level}`, skills: [{ id: 2, value: level }] }),
      groupId: 1,
    });
    const mpBefore = s.player.mp;
    store.round(`lv${level}`, { skillId: 2, rng: RNG });
    return {
      damage: 5000 - s.monsters[0].hp,
      mpSpent: mpBefore - s.player.mp,
      session: s,
    };
  };

  const lv1 = run(1);
  const lv5 = run(5);
  assert.ok(lv1.damage > 0 && lv5.damage > lv1.damage, `5 级技能伤害应更高：${lv1.damage} → ${lv5.damage}`);
  assert.equal(lv1.mpSpent, skills.mpCostOf(2, 1));
  assert.equal(lv5.mpSpent, skills.mpCostOf(2, 5));
  assert.ok(lv5.mpSpent > lv1.mpSpent, 'MP 也随等级上升');
});

test('PvE：魔法 area 技能按目标槽位相邻展开，单目标测试不受影响', () => {
  const store = new BattleStore();
  const map = mapWith(
    [
      { id: 7201, flag: 0 }, { id: 7202, flag: 1 },
      { id: 7203, flag: 2 }, { id: 7204, flag: 3 },
    ],
    [
      { id: 7201, name: '怪0', level: 2, hp: 500 },
      { id: 7202, name: '怪1', level: 2, hp: 500 },
      { id: 7203, name: '怪2', level: 2, hp: 500 },
      { id: 7204, name: '怪3', level: 2, hp: 500 },
    ],
  );
  const s = store.start({
    pid: 'aoe',
    map,
    player: player({ id: 'aoe', skills: [{ id: 78, value: 1 }] }),
    groupId: 1,
  });

  // 目标槽位 1 + area=1 → 命中槽位 0/1/2，槽位 3 不波及
  store.round('aoe', { skillId: 78, order: { kind: 'skill', targetSlot: 1 }, rng: RNG });
  for (const i of [0, 1, 2]) {
    assert.ok(s.monsters[i].hp < 500, `槽位 ${i} 应吃到群攻`);
  }
  assert.equal(s.monsters[3].hp, 500, '半径外的槽位不应被群攻');
  store.end('aoe');
});

test('PvE：buff/debuff 也在回合末 tick（中毒掉血、倒计时递减）', () => {
  const store = new BattleStore();
  const map = mapWith(
    [{ id: 7301, flag: 0 }],
    [{ id: 7301, name: '毒靶', level: 1, hp: 500 }],
  );
  const s = store.start({
    pid: 'dot',
    map,
    player: player({ id: 'dot', skills: [{ id: 77, value: 1 }] }),
    groupId: 1,
  });

  store.round('dot', { skillId: 77, rng: RNG });
  const m = s.monsters[0];
  const poison = (m.statusEffects || []).find(e => e.bit === STATUS.POISON);
  assert.ok(poison, '中毒状态应挂到怪物身上');
  assert.equal(poison.rounds, 1, '已在回合末 tick 一次（2 → 1）');
  assert.ok(m.hp <= 500 - 21, `应吃到技能伤害 + 中毒 20：hp=${m.hp}`);

  // 第二回合不重新上毒：中毒自然到期并清除
  store.round('dot', { skillId: 0, rng: RNG });
  assert.equal(m.statusFlags & STATUS.POISON, 0, '两回合后中毒应清除');
  store.end('dot');
});

test('怪物内容字段：group/def 的 acts 与 drops 生效；没配置时保持普攻', () => {
  const defs = [
    { id: 7401, name: '毒蛇', level: 2, hp: 500 },
    { id: 7402, name: '普通狼', level: 2, hp: 500 },
  ];
  const drops = [{ defId: 20001, chance: 10000, min: 1, max: 2 }];
  const map = mapWith(
    [{ id: 7401, flag: 0 }],
    defs,
    { group: { acts: [79], drops } },
  );
  const store = new BattleStore();
  const s = store.start({ pid: 'acts', map, player: player({ id: 'acts', speed: 1 }), groupId: 1 });

  assert.deepEqual(s.monsters[0].skills, [{ id: 79, level: 1 }], '组级 acts 落到怪物单位');
  assert.deepEqual(s.monsters[0].drops, drops, '组级 drops 落到怪物单位');
  assert.deepEqual(s.groupDrops, drops);

  // 怪物速度更高：先手用毒牙，给玩家挂中毒（间隔 3 回合，回合末 tick 后仍存在）
  store.round('acts', { rng: RNG });
  const poison = (s.player.statusEffects || []).find(e => e.bit === STATUS.POISON);
  assert.ok(poison, '怪物使用 acts 技能并命中玩家');
  assert.equal(poison.rounds, 2, '3 回合状态在回合末 tick 后剩 2');
  store.end('acts');

  // 定义级 acts 同样支持
  const map2 = mapWith(
    [{ id: 7402, flag: 0 }],
    [{ id: 7402, name: '毒狼', level: 2, hp: 500, acts: [79] }],
  );
  const s2 = store.start({ pid: 'acts2', map: map2, player: player({ id: 'acts2' }), groupId: 1 });
  assert.deepEqual(s2.monsters[0].skills, [{ id: 79, level: 1 }], '定义级 acts 生效');
  // 未配置 acts 的怪物不凭空获得技能
  store.end('acts2');
  const map3 = mapWith([{ id: 7402, flag: 0 }], [{ id: 7402, level: 1, hp: 100 }]);
  const s3 = store.start({ pid: 'acts3', map: map3, player: player({ id: 'acts3' }), groupId: 1 });
  assert.equal(s3.monsters[0].skills, undefined, '无 acts 时保持现状');
  store.end('acts3');
});
