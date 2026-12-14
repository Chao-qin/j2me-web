// 佣兵 / 士兵（Mercenary）：r=45 我的佣兵、r=46 候选与详情、xrentplayer / xremovesoldier
//
// 客户端证据：
//   av.java:1623      主菜单 av.O 第 10 项 "Mercenary"
//   bi.java:13124     "Mercenary" → ai.C() = r=45&type=1 → 窗口 e（我的佣兵）
//   bi.java:5772/5779 窗口码 40 → ai.D() = r=46&type=1 → 窗口 g（可租用角色列表）
//                     窗口码 41 → ai.B() = r=45&type=4 → 窗口 bg（回收列表）
//   ai.java:2235      r=46 type=1 解析：`[46][i16 status][u8 ?][u8 n]`
//                     每条 `bk(i32) bl(UTF) bu(u8) bw(u8)`
//   ai.java:2194      r=46 type=2 解析：`[46][i16 status][u8 ?][u8 al][u8 am][u8 nSkills]`
//                     + n×bz + `i32 租金×3 i32(丢弃) u8 税率 i16 租期 i32 广告时长`
//   ai.java:2262      r=45 解析：`[45][i16 status][u8 ?][u8 n]` + n×完整 bv
//   bi.java:11515     g 窗口 → ai.t(sid) = r=46&sid=&type=2（拉技能/租金）
//   bi.java:11555     确认框 195 → `xrentplayer <sid> <sk1> <lv1> <sk2> <lv2> <金> <银> <铜> <介绍>`
//   bi.java:11589     我的佣兵窗口 196 → `xremovesoldier <sid>`
//
// 数据：player.mercenaries = [{ sid, name, level, klass, race, gender, hp/maxHp, mp/maxMp,
//        skills:[id…], rent, expiresAt, intro, at }]
// 说明：本轮完成「列表 → 租用/解雇 → 状态落库」。佣兵作为战斗随从（r13 bit8 的 bJ）
//       还没下发，客户端里会显示「Not played」。

import * as economy from './economy.js';
import * as skills from './skills.js';

export const MAX_MERCENARIES = 3;
const RENT_MINUTES = 180;
const TAX_PERCENT = 10;

function listOf(player) {
  if (!player) return [];
  if (!Array.isArray(player.mercenaries)) player.mercenaries = [];
  const now = Date.now();
  // 过期自动回收（与租期一致，客户端窗口显示剩余时间）
  player.mercenaries = player.mercenaries.filter(m => m && Number(m.expiresAt || 0) > now);
  return player.mercenaries;
}

/** 价格：按目标等级线性，最低 500 金。客户端窗口显示「最低租金」。 */
export function rentPriceOf(target) {
  const lv = Math.max(1, Number(target?.level) || 1);
  return Math.max(500, lv * 50);
}

/** r=45 type=1：我的佣兵（窗口 e，bv 行）。 */
export function listHired(player) {
  return listOf(player).map(m => ({
    id: Number(m.sid) || 0,
    name: String(m.name || ''),
    level: Number(m.level) || 1,
    klass: Number(m.klass) || 0,
    race: Number(m.race) || 0,
    gender: Number(m.gender) || 0,
    hp: Number(m.hp) || 100,
    maxHp: Number(m.maxHp) || 100,
    mp: Number(m.mp) || 0,
    maxMp: Number(m.maxMp) || 50,
    // 客户端 e.java 用 aa（剩余时间，分钟）显示 "Time left:"
    aa: Math.max(0, Math.floor((Number(m.expiresAt || 0) - Date.now()) / 60000)),
  }));
}

/** r=46 type=1：候选角色（窗口 g 的角色选择子菜单）。 */
export function listCandidates(player, players = [], limit = 20) {
  const me = String(player?.id ?? '');
  return (players || [])
    .filter(p => p && String(p.id) !== me && Number(p.id) > 0)
    .sort((a, b) => (Number(b.level) || 1) - (Number(a.level) || 1))
    .slice(0, limit)
    .map(p => ({
      id: Number(p.id) || 0,
      name: String(p.name || ''),
      klass: Number(p.klass) || 0,
      level: Number(p.level) || 1,
    }));
}

/** r=46 type=2：选中角色的技能与租金（窗口 g 详情）。 */
export function detail(player, target) {
  if (!target) return null;
  const learned = skills.learnedOf(target).slice(0, 6);
  const rows = learned.map((s, i) => {
    const def = skills.skillDef(s.id) || {};
    return {
      a: Number(s.id) || i + 1,
      b: Number(s.level) || 1,
      c: Number(def.kind === 'heal' ? 2 : 3) || 3,   // 3 = 主动（宠物 AI 同一套）
      d: String(def.name || `技能${s.id}`),
      e: String(def.desc || ''),
      l: Number(def.attackType) || 1,
      p: Number(def.useMP) || 0,
      n: 11,
    };
  });
  const price = rentPriceOf(target);
  return {
    skills: rows,
    rents: [price, 0, 0],
    tax: TAX_PERCENT,
    minutes: RENT_MINUTES,
    adMinutes: 60,
    al: 0,
    am: 0,
  };
}

/**
 * xrentplayer：客户端 9 个参数（sid, sk1, lv1, sk2, lv2, 金, 银, 铜, 介绍）。
 * 简化：只扣金币（银/铜视为 0），租期固定 3 小时，最多 3 个佣兵。
 */
export function rent(player, target, args = []) {
  if (!player) return { ok: false, reason: 'no_player' };
  if (!target) return { ok: false, reason: 'target_missing' };
  const sid = String(target.id);
  if (sid === String(player.id)) return { ok: false, reason: 'cannot_rent_self' };
  const hired = listOf(player);
  if (hired.some(m => String(m.sid) === sid)) return { ok: false, reason: 'already_hired' };
  if (hired.length >= MAX_MERCENARIES) return { ok: false, reason: 'mercenary_full' };

  const price = rentPriceOf(target);
  const offered = Math.max(0, Math.trunc(Number(args[5]) || 0));
  const cost = Math.max(price, offered);
  const paid = economy.spendGold(player, cost, { reason: 'rent_mercenary', ref: `merc:${sid}:${Date.now()}` });
  if (!paid.ok) return { ok: false, reason: paid.reason || 'insufficient_gold', cost };

  const sk1 = Number(args[1]) || 0;
  const sk2 = Number(args[3]) || 0;
  const picked = [sk1, sk2].filter(id => id > 0);
  const learned = skills.learnedOf(target).map(s => Number(s.id)).filter(Boolean);
  const row = {
    sid,
    name: String(target.name || ''),
    level: Number(target.level) || 1,
    klass: Number(target.klass) || 0,
    race: Number(target.race) || 0,
    gender: Number(target.gender) || 0,
    hp: Number(target.hp) || 100,
    maxHp: Math.max(Number(target.hp) || 100, Number(target.maxHp) || 100),
    mp: Number(target.mp) || 0,
    maxMp: Math.max(Number(target.mp) || 0, Number(target.maxMp) || 50),
    skills: picked.length ? picked : learned.slice(0, 2),
    rent: cost,
    intro: String(args[8] || '').slice(0, 40),
    at: Date.now(),
    expiresAt: Date.now() + RENT_MINUTES * 60_000,
  };
  hired.push(row);
  return { ok: true, sid, cost, mercenaries: listHired(player), expiresAt: row.expiresAt };
}

/** xsoldierjoin / xsoldierkick：佣兵出战/离队（窗口 e，bi.java:11360/11366）。 */
export function setActive(player, sid, active) {
  if (!player) return { ok: false, reason: 'no_player' };
  const id = String(sid ?? '');
  const row = listOf(player).find(m => String(m.sid) === id);
  if (!row) return { ok: false, reason: 'not_hired', sid: id };
  row.active = !!active;
  return { ok: true, sid: id, active: row.active, name: row.name };
}

/** xremovesoldier <sid>：解雇（窗口 196）。 */
export function remove(player, sid) {
  if (!player) return { ok: false, reason: 'no_player' };
  const id = String(sid ?? '');
  const hired = listOf(player);
  const before = hired.length;
  player.mercenaries = hired.filter(m => String(m.sid) !== id);
  if (player.mercenaries.length === before) return { ok: false, reason: 'not_hired', sid: id };
  return { ok: true, sid: id, mercenaries: listHired(player) };
}