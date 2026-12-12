// 技能：定义（对齐 APK 的 GameSkill 模型）+ 结算（调用 formulas 的移植公式）。
//
// 技能字段来自反编译 com.fooapp.empire.helper.b.r = GameSkill.java：
//   skillID / skillName / skillNameCN / skillLevel / maxLevel / sp / useMP / round
//   power1 + powerValue1 / power2 + powerValue2   ← 词条（GamePowerType）
//   skillAttackType（攻击类型 近战/远程/魔法）/ skillType / area
//   statusBit1 / statusBit2 / reqLevel / reqJob / reqRace / reqSex / icon / slot
//
// 其中「技能攻击力」「技能命中」不是单独字段，而是 power 词条等于
// w.f402(60) / w.f401(61) 时取 powerValue——见 GameSkill.getDamage/getHitrate
// （r.java:2559 / 2564）。这里保留同一套语义。
//
// 结算边界：PvE 仍是客户端本地模拟（PROTOCOL §9.3），服务端只在 PvP 与 r=33
// 校验时真正用这套公式。
import { ATTACK_TYPE, resolveAttack, skillDamageOf, skillHitOf } from './formulas.js';
import { ID, SKILL_POWER } from './powers.js';

export const SKILL_KIND = { ATTACK: 'attack', HEAL: 'heal', BUFF: 'buff' };

/**
 * 内置技能：对应内容 playerDefaults.skills 的三条。
 * 故意保留 power1/powerValue1 写法（= GameSkill 字段），而不是自造的 power/mp。
 */
const BUILTIN = [
  {
    id: 1, name: '基础剑术', kind: SKILL_KIND.ATTACK, attackType: ATTACK_TYPE.MELEE,
    useMP: 0, round: 1, maxLevel: 9, cooldown: 0, reqLevel: 1, cost: 0,
    power1: SKILL_POWER.SKILL_ATK, powerValue1: 12,
    power2: 0, powerValue2: 0,
  },
  {
    id: 2, name: '烈火斩', kind: SKILL_KIND.ATTACK, attackType: ATTACK_TYPE.MELEE,
    useMP: 12, round: 1, maxLevel: 9, cooldown: 2, reqLevel: 2, cost: 1,
    power1: SKILL_POWER.SKILL_ATK, powerValue1: 26,
    power2: SKILL_POWER.SKILL_HIT, powerValue2: 8,
  },
  {
    id: 3, name: '疾风步', kind: SKILL_KIND.ATTACK, attackType: ATTACK_TYPE.RANGED,
    useMP: 8, round: 1, maxLevel: 9, cooldown: 1, reqLevel: 1, cost: 1,
    power1: SKILL_POWER.SKILL_ATK, powerValue1: 18,
    power2: SKILL_POWER.SKILL_HIT, powerValue2: 12,
  },
  {
    id: 4, name: '治疗术', kind: SKILL_KIND.HEAL, attackType: ATTACK_TYPE.MAGIC,
    useMP: 15, round: 1, maxLevel: 9, cooldown: 3, reqLevel: 3, cost: 2,
    power1: SKILL_POWER.SKILL_ATK, powerValue1: 20,
    power2: 0, powerValue2: 0,
  },
  {
    id: 5, name: '冰霜箭', kind: SKILL_KIND.ATTACK, attackType: ATTACK_TYPE.MAGIC,
    useMP: 14, round: 1, maxLevel: 9, cooldown: 2, reqLevel: 4, cost: 2,
    power1: SKILL_POWER.SKILL_ATK, powerValue1: 30,
    power2: SKILL_POWER.SKILL_HIT, powerValue2: 10,
    crit: 5,
  },
  {
    id: 6, name: '守护', kind: SKILL_KIND.BUFF, attackType: ATTACK_TYPE.MELEE,
    useMP: 10, round: 1, maxLevel: 9, cooldown: 4, reqLevel: 5, cost: 3,
    power1: 0, powerValue1: 0, power2: 0, powerValue2: 0,
  },
  {
    id: 7, name: '雷霆击', kind: SKILL_KIND.ATTACK, attackType: ATTACK_TYPE.MELEE,
    useMP: 18, round: 2, maxLevel: 9, cooldown: 3, reqLevel: 6, cost: 3,
    power1: SKILL_POWER.SKILL_ATK, powerValue1: 42,
    power2: SKILL_POWER.SKILL_HIT, powerValue2: 6,
    crit: 8,
  },
  {
    id: 8, name: '毒刃', kind: SKILL_KIND.ATTACK, attackType: ATTACK_TYPE.MELEE,
    useMP: 9, round: 1, maxLevel: 9, cooldown: 1, reqLevel: 3, cost: 2,
    power1: SKILL_POWER.SKILL_ATK, powerValue1: 16,
    power2: SKILL_POWER.SKILL_HIT, powerValue2: 14,
  },
  {
    id: 9, name: '疾风连斩', kind: SKILL_KIND.ATTACK, attackType: ATTACK_TYPE.MELEE,
    useMP: 20, round: 2, maxLevel: 9, cooldown: 4, reqLevel: 7, cost: 4,
    hits: 3,
    power1: SKILL_POWER.SKILL_ATK, powerValue1: 14,
    power2: SKILL_POWER.SKILL_HIT, powerValue2: 8,
  },
  {
    id: 10, name: '生命汲取', kind: SKILL_KIND.ATTACK, attackType: ATTACK_TYPE.MAGIC,
    useMP: 16, round: 1, maxLevel: 9, cooldown: 3, reqLevel: 8, cost: 4,
    power1: SKILL_POWER.SKILL_ATK, powerValue1: 24,
    power2: 0, powerValue2: 0,
  },
];

let DEFS = new Map(BUILTIN.map(s => [s.id, { ...s }]));

/** 把内容里的技能（可能是 {id,name,value} 的老写法）合并进来。 */
export function setSkillDefs(list = []) {
  DEFS = new Map(BUILTIN.map(s => [s.id, { ...s }]));
  for (const raw of list) {
    if (!raw) continue;
    const id = Number(raw.id ?? raw.bk ?? 0);
    if (!id) continue;
    const base = DEFS.get(id) || {
      id, name: '', kind: SKILL_KIND.ATTACK, attackType: ATTACK_TYPE.MELEE,
      useMP: 0, round: 1, maxLevel: 9, power1: 0, powerValue1: 0, power2: 0, powerValue2: 0,
    };
    DEFS.set(id, normalizeSkill({ ...base, ...raw, id }));
  }
  return DEFS.size;
}

/** 统一成 GameSkill 风格：老字段（mp/power/hits）映射到 power1/useMP。 */
export function normalizeSkill(raw = {}) {
  const useMP = Number(raw.useMP ?? raw.mp ?? 0) || 0;
  let power1 = Number(raw.power1 ?? 0) || 0;
  let powerValue1 = Number(raw.powerValue1 ?? 0) || 0;
  if (!power1 && raw.power) {
    // 老写法：power 是倍率，转成「技能攻击力」词条的固定加成（按 100 点基准）
    power1 = SKILL_POWER.SKILL_ATK;
    powerValue1 = Math.round((Number(raw.power) || 1) * 100 / 10);
  }
  const hits = Math.max(1, Number(raw.hits ?? 1) || 1);
  const reqLevel = Math.max(1, Number(raw.reqLevel ?? 1) || 1);
  // cost = 学习消耗技能点；内容里可用 cost/sp 覆盖，缺省按需求等级给。
  const rawCost = raw.cost ?? raw.sp;
  const cost = rawCost == null
    ? Math.max(1, Math.ceil(reqLevel / 2))
    : Math.max(0, Math.trunc(Number(rawCost) || 0));
  const rawUpgradeCost = raw.upgradeCost;
  const upgradeCost = rawUpgradeCost == null
    ? Math.max(1, cost || 1)
    : Math.max(0, Math.trunc(Number(rawUpgradeCost) || 0));
  const reqSkills = Array.isArray(raw.reqSkills)
    ? raw.reqSkills.map(r => ({
      id: Number(r?.id ?? r?.skillId ?? r ?? 0) || 0,
      level: Math.max(1, Number(r?.level ?? r?.value ?? 1) || 1),
    })).filter(r => r.id > 0)
    : [];
  return {
    ...raw,
    id: Number(raw.id ?? raw.skillID ?? 0) || 0,
    name: String(raw.name ?? raw.skillNameCN ?? raw.skillName ?? ''),
    kind: raw.kind ?? SKILL_KIND.ATTACK,
    attackType: Number(raw.attackType ?? raw.skillAttackType ?? ATTACK_TYPE.MELEE) || ATTACK_TYPE.MELEE,
    useMP,
    round: Number(raw.round ?? 1) || 1,
    maxLevel: Math.max(1, Number(raw.maxLevel ?? 9) || 9),
    hits,
    cost,
    upgradeCost,
    power1, powerValue1,
    power2: Number(raw.power2 ?? 0) || 0,
    powerValue2: Number(raw.powerValue2 ?? 0) || 0,
    crit: Number(raw.crit ?? 0) || 0,
    cooldown: Math.max(0, Number(raw.cooldown ?? 0) || 0),
    reqLevel,
    reqJob: Math.max(0, Number(raw.reqJob ?? 0) || 0),
    reqRace: Math.max(0, Number(raw.reqRace ?? 0) || 0),
    reqSex: Math.max(0, Number(raw.reqSex ?? 0) || 0),
    reqSkill: Math.max(0, Number(raw.reqSkill ?? raw.reqSkillId ?? raw.prevId ?? 0) || 0),
    reqSkillLevel: Math.max(1, Number(raw.reqSkillLevel ?? 1) || 1),
    reqSkills,
    icon: Number(raw.icon ?? 0) || 0,
    slotIndex: Number(raw.slotIndex ?? 0) || 0,
  };
}

export function skillDef(id) {
  const d = DEFS.get(Number(id));
  return d ? normalizeSkill(d) : null;
}

export function allSkillDefs() {
  return [...DEFS.values()].map(normalizeSkill);
}

/** 玩家已学技能：兼容 [{id,level}] 与 {1:1} 两种写法。 */
export function learnedOf(player = {}) {
  const raw = player.skills;
  if (Array.isArray(raw)) {
    return raw
      .map(s => ({ id: Number(s.id ?? s.bk ?? 0) || 0, level: Number(s.level ?? s.value ?? s.bz ?? 1) || 1 }))
      .filter(s => s.id > 0);
  }
  if (raw && typeof raw === 'object') {
    return Object.entries(raw).map(([k, v]) => ({ id: Number(k) || 0, level: Number(v) || 1 })).filter(s => s.id > 0);
  }
  return [];
}

export function knowsSkill(player, id) {
  return learnedOf(player).some(s => s.id === Number(id));
}

function playerLevelOf(player = {}) {
  return Math.max(1, Math.floor(Number(player.level) || 1));
}

function playerJobOf(player = {}) {
  return Number(player.job ?? player.klass ?? player.profession ?? 0) || 0;
}

function playerRaceOf(player = {}) {
  return Number(player.race ?? player.raceId ?? 0) || 0;
}

function playerSexOf(player = {}) {
  return Number(player.sex ?? player.gender ?? 0) || 0;
}

/**
 * 技能点。字段缺失时按「新角色等级 × 1」惰性初始化；
 * 已持久化的值原样使用（升级/学习只会扣减）。
 */
export function skillPointsOf(player = {}) {
  if (!player || typeof player !== 'object') return 0;
  const current = Number(player.skillPoints);
  if (Number.isFinite(current)) return Math.max(0, Math.trunc(current));
  const init = playerLevelOf(player);
  player.skillPoints = init;
  return init;
}

function learnedLevelOf(player = {}, id) {
  const hit = learnedOf(player).find(s => s.id === Number(id));
  return hit ? Math.max(1, Number(hit.level) || 1) : 0;
}

/** 写回已学技能，保持线上结构 {id, value}。 */
function setLearnedLevel(player, id, level) {
  const raw = player.skills;
  if (Array.isArray(raw)) {
    const hit = raw.find(s => Number(s?.id ?? s?.bk ?? 0) === Number(id));
    if (hit) {
      hit.value = level;
      if ('level' in hit) hit.level = level;
      return hit;
    }
    const row = { id: Number(id), value: level };
    raw.push(row);
    return row;
  }
  if (raw && typeof raw === 'object') {
    raw[String(id)] = level;
    return { id: Number(id), value: level };
  }
  player.skills = [{ id: Number(id), value: level }];
  return player.skills[0];
}

/** 校验等级/职业/种族/性别/前置技能。 */
function checkRequirements(player, def) {
  const level = playerLevelOf(player);
  if (level < def.reqLevel) {
    return { ok: false, reason: 'level_too_low', level, required: def.reqLevel };
  }
  if (def.reqJob && playerJobOf(player) !== def.reqJob) {
    return { ok: false, reason: 'job_mismatch', job: playerJobOf(player), required: def.reqJob };
  }
  if (def.reqRace && playerRaceOf(player) !== def.reqRace) {
    return { ok: false, reason: 'race_mismatch', race: playerRaceOf(player), required: def.reqRace };
  }
  if (def.reqSex && playerSexOf(player) !== def.reqSex) {
    return { ok: false, reason: 'sex_mismatch', sex: playerSexOf(player), required: def.reqSex };
  }
  const prereqs = [];
  if (def.reqSkill) prereqs.push({ id: def.reqSkill, level: def.reqSkillLevel || 1 });
  for (const r of def.reqSkills || []) prereqs.push(r);
  for (const req of prereqs) {
    const lv = learnedLevelOf(player, req.id);
    if (lv < (req.level || 1)) {
      return {
        ok: false, reason: 'prerequisite',
        prerequisite: req.id, requiredLevel: req.level || 1, level: lv,
      };
    }
  }
  return { ok: true };
}

/**
 * 学习技能：校验等级/职业/种族/性别/前置，扣 skillPoints 后写入 {id, value:1}。
 * 已学会时等价于 upgradeSkill（便于内容脚本/后台统一走 learnSkill）。
 * @returns {{ok:boolean, reason?:string, id?:number, level?:number, cost?:number, skillPoints?:number}}
 */
export function learnSkill(player = {}, skillId) {
  const id = Number(skillId) || 0;
  const def = skillDef(id);
  if (!def) return { ok: false, reason: 'not_found' };
  if (learnedLevelOf(player, id) > 0) return upgradeSkill(player, id);

  const req = checkRequirements(player, def);
  if (!req.ok) return req;

  const points = skillPointsOf(player);
  const cost = Math.max(0, Math.trunc(Number(def.cost) || 0));
  if (points < cost) {
    return { ok: false, reason: 'insufficient_skill_points', needed: cost, skillPoints: points };
  }
  player.skillPoints = points - cost;
  setLearnedLevel(player, id, 1);
  return { ok: true, learned: true, id, level: 1, cost, skillPoints: player.skillPoints, def };
}

/**
 * 升级已学技能：扣点、+1 级，不超过 maxLevel。
 * @returns {{ok:boolean, reason?:string, id?:number, level?:number, cost?:number, skillPoints?:number}}
 */
export function upgradeSkill(player = {}, skillId) {
  const id = Number(skillId) || 0;
  const def = skillDef(id);
  if (!def) return { ok: false, reason: 'not_found' };
  const level = learnedLevelOf(player, id);
  if (!level) return { ok: false, reason: 'not_learned' };
  if (level >= def.maxLevel) {
    return { ok: false, reason: 'max_level', id, level, maxLevel: def.maxLevel };
  }

  const req = checkRequirements(player, def);
  if (!req.ok) return req;

  const points = skillPointsOf(player);
  const cost = Math.max(0, Math.trunc(Number(def.upgradeCost ?? def.cost ?? 1) || 0));
  if (points < cost) {
    return { ok: false, reason: 'insufficient_skill_points', needed: cost, skillPoints: points, level };
  }
  player.skillPoints = points - cost;
  const next = level + 1;
  setLearnedLevel(player, id, next);
  return {
    ok: true, learned: true, upgraded: true,
    id, level: next, cost, skillPoints: player.skillPoints, def,
  };
}

/** 技能等级倍率：每级 +8%（服务端约定，原版未在客户端暴露成长曲线）。 */
function levelMul(level) {
  return 1 + (Math.max(1, Number(level) || 1) - 1) * 0.08;
}

/** 技能 → 战斗公式需要的入参。 */
export function attackSpecOf(skillId, level = 1) {
  const def = skillDef(skillId) || normalizeSkill(BUILTIN[0]);
  const dmg = Math.round(skillDamageOf(def.power1, def.powerValue1, def.power2, def.powerValue2) * levelMul(level));
  const hit = skillHitOf(def.power1, def.powerValue1, def.power2, def.powerValue2);
  return {
    type: def.attackType,
    damage: dmg,
    hitrate: hit,
    crit: def.crit,
  };
}

/** 蓝耗（随等级轻微上升）。 */
export function mpCostOf(skillId, level = 1) {
  const def = skillDef(skillId);
  if (!def) return 0;
  return Math.floor(def.useMP * (1 + (Math.max(1, level) - 1) * 0.05));
}

/**
 * 结算一次技能。
 * @param {object} actorFighter  fighterOf() 产物（ATTR id 键）
 * @param {object} targetFighter 同上
 * @param {{id:number, level?:number}} skillRef
 * @param {(n:number)=>number} rng
 */
export function resolveSkill(actorFighter = {}, targetFighter = {}, skillRef = {}, rng = n => Math.floor(Math.random() * n)) {
  const def = skillDef(skillRef.id) || normalizeSkill(BUILTIN[0]);
  const lv = Math.max(1, Number(skillRef.level ?? 1) || 1);
  const mpCost = mpCostOf(def.id, lv);

  if (def.kind === SKILL_KIND.HEAL) {
    const value = Math.max(1, Math.round((Number(actorFighter?.[ID.MP] ?? 0) + 20) * levelMul(lv)));
    return { kind: SKILL_KIND.HEAL, value, crit: false, mpCost, hits: 1, pierced: false };
  }

  const spec = attackSpecOf(def.id, lv);
  let total = 0;
  let crit = false;
  let pierced = false;
  let hit = true;
  for (let h = 0; h < (def.hits || 1); h++) {
    const r = resolveAttack(actorFighter, targetFighter, spec, rng);
    if (!r.hit) { hit = false; continue; }
    total += r.damage;
    crit = crit || r.crit;
    pierced = pierced || r.pierced;
  }
  return {
    kind: SKILL_KIND.ATTACK,
    value: hit ? Math.max(1, total) : 0,
    crit, mpCost, hits: def.hits || 1, pierced, missed: !hit,
  };
}

/** 技能栏槽位（0..3）；未配置时取已学的前 4 个。 */
export function slotsOf(player = {}) {
  if (Array.isArray(player.skillSlots) && player.skillSlots.length) {
    return player.skillSlots.slice(0, 4).map(v => Number(v) || 0);
  }
  return learnedOf(player).slice(0, 4).map(s => s.id).concat([0, 0, 0, 0]).slice(0, 4);
}

export function setSlot(player = {}, index, skillId = 0) {
  const i = Math.max(0, Math.min(3, Number(index) || 0));
  const slots = slotsOf(player);
  const id = Number(skillId) || 0;
  if (id && !knowsSkill(player, id)) return { ok: false, reason: 'not_learned' };
  slots[i] = id;
  player.skillSlots = slots;
  return { ok: true, slots };
}

/** 清空指定技能栏槽位（等价于 setSlot(index, 0)）。 */
export function clearSlot(player = {}, index) {
  return setSlot(player, index, 0);
}

/** r=33 校验用：单次伤害的合理上限。 */
export function maxSaneDamage(actor = {}, target = {}) {
  const hp = Math.max(1, Number(target.maxHp ?? target[ID.MAX_HP] ?? 1) || 1);
  const atk = Math.max(1, Number(actor.atk ?? actor[ID.MELEE_ATK] ?? 1) || 1);
  return Math.max(hp, atk * 20);
}
