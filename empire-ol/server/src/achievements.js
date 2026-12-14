// 成就 / 称号（r=107 type=1 / type=2，xachievereward / xsettitle）
//
// 客户端证据：
//   bi.java:13475-13490   主菜单「成就」av.d(951) → r=107 type=1；「称号」av.d(952) → type=2
//   ai.java:3750          ai.o(byte[],Vector)：[u8 107][i16 count][u8 mode]
//                         mode=1 富行：a(i16) b(u8) c/d/e(UTF) f(u8) g(i32) h(UTF)
//                                     i(u8) m/j/k/l(i32) n(UTF)
//                         mode=0 短行：a(i16) b(u8) n(UTF)
//   bl.java:20-45         成就窗列 {成就, 已完成}，行标题 = c + "(" + b + "级)"
//                         第二列 = f>=100 ? "完成(可领取)" : "f%"
//   bl.java:96-170        详情：需求 d、目前 e、奖励 m=经验 j=金 k=银 l=铜 g=物品
//   bi.java:11829         领取：`xachievereward <id> <level>`，随后 bi.a(107) 刷新
//   bi.java:11745-11760   称号：`xsettitle <id> <level>` / `xsettitle 0 0` 清空
//
// 进度全部由服务端从玩家现有数据实时计算，不额外维护计数器（除了 bestiary 击杀）。

import * as economy from './economy.js';
import { applyExp } from './level.js';

// 奖励数值保持克制：成就只是引导目标，不是主要产出。
const DEFS = Object.freeze([
  {
    id: 1, level: 1, name: '初出茅庐', desc: '等级达到 10 级', max: 10,
    cur: p => Number(p?.level ?? 1) || 1,
    reward: { exp: 200, gold: 100 },
  },
  {
    id: 2, level: 1, name: '百战老兵', desc: '累计击败 50 只怪物', max: 50,
    cur: p => Object.values(p?.bestiary || {}).reduce((n, v) => n + (Number(v) || 0), 0),
    reward: { exp: 300, gold: 200 },
  },
  {
    id: 3, level: 1, name: '富甲一方', desc: '持有 5000 金币', max: 5000,
    cur: p => economy.goldOf(p),
    reward: { exp: 200, gold: 500 },
  },
  {
    id: 4, level: 1, name: '任务达人', desc: '完成 10 个任务', max: 10,
    cur: p => Object.values(p?.quests || {})
      .filter(q => q && (q.state === 'done' || q.state === 'claimed')).length,
    reward: { exp: 400, gold: 300 },
  },
  {
    id: 5, level: 1, name: '图鉴学者', desc: '在怪物图鉴中发现 10 种怪物', max: 10,
    cur: p => Object.keys(p?.bestiary || {}).length,
    reward: { exp: 300, gold: 150, item: { defId: 20001, name: '金创药', count: 2 } },
  },
  {
    id: 6, level: 1, name: '国家栋梁', desc: '加入一个国家', max: 1,
    cur: p => (p?.nationId ? 1 : 0),
    reward: { exp: 200, gold: 300 },
  },
]);

// 称号：与成就 id 绑定，领取成就后解锁；id 用 1..N（0 = 清空）。
const TITLES = Object.freeze([
  { id: 1, name: '初出茅庐', need: 1 },
  { id: 2, name: '百战老兵', need: 2 },
  { id: 3, name: '富甲一方', need: 3 },
  { id: 4, name: '任务达人', need: 4 },
  { id: 5, name: '图鉴学者', need: 5 },
  { id: 6, name: '国家栋梁', need: 6 },
]);

export const ACHIEVEMENT_PAGE = 10;

function claimedMap(player) {
  if (!player) return {};
  if (!player.achievements || typeof player.achievements !== 'object') player.achievements = {};
  return player.achievements;
}

function keyOf(id, level) {
  return `${Math.trunc(Number(id) || 0)}:${Math.trunc(Number(level) || 0)}`;
}

function pctOf(cur, max) {
  const n = Math.max(0, Math.trunc(Number(max) || 0));
  if (!n) return 100;
  return Math.max(0, Math.min(100, Math.floor((Math.max(0, Math.trunc(Number(cur) || 0)) / n) * 100)));
}

/** 是否已领取（含旧存档里只有 id 的写法）。 */
export function isClaimed(player, id, level = 1) {
  const m = claimedMap(player);
  return !!(m[keyOf(id, level)] || m[String(id)]);
}

/** r=107 type=1：成就行（已领取的不再展示，避免出现点不动的「领取奖励」）。 */
export function listRows(player, page = 0) {
  const map = claimedMap(player);
  const rows = [];
  for (const d of DEFS) {
    if (map[keyOf(d.id, d.level)]) continue;
    const cur = Math.max(0, Math.trunc(Number(d.cur(player)) || 0));
    const pct = pctOf(cur, d.max);
    const r = d.reward || {};
    const item = r.item || {};
    rows.push({
      a: d.id,
      b: d.level,
      c: d.name,
      d: d.desc,
      e: `${Math.min(cur, d.max)}/${d.max}`,   // 客户端会加 "(目前 …)"
      f: pct,
      g: item.defId || 0,
      h: item.name || '',
      i: Math.min(255, Number(item.count) || 0),
      m: Number(r.exp) || 0,
      j: Number(r.gold) || 0,
      k: Number(r.silver) || 0,
      l: Number(r.copper) || 0,
      n: '',
    });
  }
  const start = Math.max(0, Number(page) || 0) * ACHIEVEMENT_PAGE;
  return rows.slice(start, start + ACHIEVEMENT_PAGE);
}

/**
 * 领取成就奖励：`xachievereward <id> <level>`。
 * 客户端会先乐观更新界面，所以失败时要给出明确 reason（命令结果通道会提示）。
 */
export function claim(player, id, level, { addItem } = {}) {
  if (!player) return { ok: false, reason: 'no_player' };
  const def = DEFS.find(d => Number(d.id) === Number(id));
  if (!def) return { ok: false, reason: 'unknown_achievement', id };
  if (level != null && Number(level) !== def.level) {
    return { ok: false, reason: 'level_mismatch', id, level };
  }
  if (isClaimed(player, def.id, def.level)) return { ok: false, reason: 'already_claimed', id };
  const cur = Math.max(0, Math.trunc(Number(def.cur(player)) || 0));
  if (cur < def.max) return { ok: false, reason: 'not_complete', id, cur, max: def.max };

  const reward = def.reward || {};
  const out = { ok: true, id: def.id, level: def.level, reward: { ...reward } };
  if (Number(reward.exp) > 0) {
    const lv = applyExp(player, Number(reward.exp) || 0);
    player.level = lv.level;
    player.exp = lv.exp;
    player.expMax = lv.expMax;
    out.exp = Number(reward.exp) || 0;
    out.levelUps = lv.levelUps;
  }
  if (Number(reward.gold) > 0) {
    economy.grantGold(player, Number(reward.gold), {
      reason: 'achievement', ref: `ach:${def.id}:${def.level}`,
    });
    out.gold = Number(reward.gold);
  }
  if (reward.item?.defId && addItem) {
    addItem(player, reward.item.defId, Number(reward.item.count) || 1);
    out.item = { ...reward.item };
  }
  claimedMap(player)[keyOf(def.id, def.level)] = Date.now();
  return out;
}

/** r=107 type=2：称号列表（mode=0 短行，a=称号 id、n=称号名）。 */
export function titleRows(player) {
  const map = claimedMap(player);
  return TITLES
    .filter(t => map[keyOf(t.need, 1)])
    .map(t => ({ a: t.id, b: 0, n: t.name }));
}

/** `xsettitle <id> <level>`；id=0 清空。 */
export function setTitle(player, id) {
  const tid = Math.trunc(Number(id) || 0);
  if (!tid) {
    player.title = '';
    return { ok: true, title: '' };
  }
  const t = TITLES.find(x => x.id === tid);
  if (!t) return { ok: false, reason: 'unknown_title', id: tid };
  if (!isClaimed(player, t.need, 1)) return { ok: false, reason: 'title_locked', id: tid };
  player.title = t.name;
  return { ok: true, title: t.name, id: tid };
}

export function achievementDefs() {
  return DEFS.map(d => ({ id: d.id, level: d.level, name: d.name, desc: d.desc, max: d.max }));
}