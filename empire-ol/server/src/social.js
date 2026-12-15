// 好友 / 公会 / 国家：最小数据模型。
//
// 玩家字段：friends:[pid], guildId, nationId
// 全局集合：liveops.state.guilds / nations
// 好友先做「直接添加/删除」（原版申请/审批流程未逆向完整）。
import { liveops } from './liveopsStore.js';
import { spendGold, grantGold, goldOf, moneyOf } from './economy.js';
import * as push from './push.js';
import { addStats } from './playerStats.js';

// 由 handlers 注入：国战结算时给双方成员累计 nationContrib。
let resolvePlayer = () => null;
let statSink = null;
export function setPlayerResolver(fn) { resolvePlayer = typeof fn === 'function' ? fn : () => null; }
export function setStatSink(fn) { statSink = typeof fn === 'function' ? fn : null; }
function creditNationContrib(pid, n = 1) {
  const p = resolvePlayer(pid);
  if (!p) return;
  addStats(p, { nationContrib: n });
  try { statSink?.(String(pid), p.stats); } catch { /* 持久化失败不影响结算 */ }
}

/**
 * 长线事件 → 客户端定向通知（r13 bit1024，见 push.js）。
 * 公会科技/国家战争原本只有 HTTP API，玩家在游戏里完全看不见结果；
 * 这里把已验证可用的通知通道接上。推送失败不影响业务，整体吞异常。
 */
function announce(pids, text, name) {
  for (const pid of new Set((pids || []).map(String))) {
    try { push.notify(pid, text, { name }); } catch { /* 忽略 */ }
  }
}

// ── 公会科技定义 ────────────────────────────────────────────────────
// 每项 0..10 级，研究立即扣公会资金 + 个人贡献并生效（不排队）。
export const GUILD_TECH_DEFS = Object.freeze({
  attack: {
    key: 'attack', name: '攻击强化', maxLevel: 10,
    baseCost: 500, baseContribution: 10, perLevel: 0.01, unit: '%',
  },
  defense: {
    key: 'defense', name: '防御强化', maxLevel: 10,
    baseCost: 500, baseContribution: 10, perLevel: 0.01, unit: '%',
  },
  hp: {
    key: 'hp', name: '生命强化', maxLevel: 10,
    baseCost: 600, baseContribution: 12, perLevel: 0.02, unit: '%',
  },
  expBonus: {
    key: 'expBonus', name: '经验加成', maxLevel: 10,
    baseCost: 800, baseContribution: 15, perLevel: 0.01, unit: '%',
  },
  goldBonus: {
    key: 'goldBonus', name: '金币加成', maxLevel: 10,
    baseCost: 800, baseContribution: 15, perLevel: 0.01, unit: '%',
  },
  memberCap: {
    key: 'memberCap', name: '成员上限', maxLevel: 10,
    baseCost: 1000, baseContribution: 20, perLevel: 5, unit: '人', flat: true,
  },
});

export function guildTechDefs() {
  return Object.values(GUILD_TECH_DEFS).map(d => ({ ...d }));
}

function techCostFor(def, currentLevel) {
  return {
    funds: Math.floor(def.baseCost * (currentLevel + 1)),
    contribution: Math.floor(def.baseContribution * (currentLevel + 1)),
  };
}

export function guildTechBonus(guild, key) {
  const def = GUILD_TECH_DEFS[key];
  if (!def || !guild) return 0;
  const level = Math.max(0, Math.min(def.maxLevel, Number(guild.tech?.[key]) || 0));
  return level * def.perLevel;
}

/** 老数据没有这些字段，读写前统一补齐。 */
function syncGuild(g) {
  if (!g || typeof g !== 'object') return g;
  g.members = Array.isArray(g.members) ? g.members : [];
  g.memberRanks = g.memberRanks && typeof g.memberRanks === 'object' ? g.memberRanks : {};
  g.level = Math.max(1, Math.trunc(Number(g.level) || 1));
  g.exp = Math.max(0, Math.trunc(Number(g.exp) || 0));
  g.funds = Math.max(0, Math.trunc(Number(g.funds) || 0));
  g.tech = g.tech && typeof g.tech === 'object' ? g.tech : {};
  for (const key of Object.keys(GUILD_TECH_DEFS)) {
    g.tech[key] = Math.max(0, Math.min(GUILD_TECH_DEFS[key].maxLevel, Math.trunc(Number(g.tech[key]) || 0)));
  }
  g.warehouse = g.warehouse && typeof g.warehouse === 'object' ? g.warehouse : {};
  g.donation = g.donation && typeof g.donation === 'object' ? g.donation : {};
  g.announcement = String(g.announcement ?? '');
  return g;
}

function guildRankOf(g, pid) {
  if (!g) return null;
  if (String(g.leaderPid) === String(pid)) return 'leader';
  return g.memberRanks?.[String(pid)] || null;
}

function canManageGuild(g, pid) {
  const r = guildRankOf(g, pid);
  return r === 'leader' || r === 'officer';
}

function guildMemberCap(g) {
  syncGuild(g);
  return 100 + Math.floor(guildTechBonus(g, 'memberCap'));
}

function warehouseRows(g) {
  return Object.entries(g.warehouse || {})
    .map(([defId, count]) => ({ defId: Number(defId), count: Math.max(0, Math.trunc(Number(count) || 0)) }))
    .filter(x => x.count > 0)
    .sort((a, b) => a.defId - b.defId);
}

function friends(player) {
  if (!Array.isArray(player.friends)) player.friends = [];
  return player.friends;
}

export function listFriends(player) {
  return friends(player).map(String);
}

export function addFriend(player, pid) {
  const id = String(pid ?? '');
  if (!id || id === String(player.id)) return { ok: false, reason: 'bad_pid' };
  const list = friends(player);
  if (list.includes(id)) return { ok: true, duplicate: true, friends: [...list] };
  if (list.length >= 100) return { ok: false, reason: 'friend_limit' };
  list.push(id);
  return { ok: true, friends: [...list] };
}

function enemies(player) {
  if (!Array.isArray(player.enemies)) player.enemies = [];
  return player.enemies;
}

export function listEnemies(player) {
  return enemies(player).map(String);
}

/** xrelationadd enemy <pid>（t4 358）。 */
export function addEnemy(player, pid) {
  const id = String(pid ?? '');
  if (!id || id === String(player.id)) return { ok: false, reason: 'bad_pid' };
  const list = enemies(player);
  if (list.includes(id)) return { ok: true, duplicate: true, enemies: [...list] };
  if (list.length >= 100) return { ok: false, reason: 'enemy_limit' };
  list.push(id);
  return { ok: true, enemies: [...list] };
}

/** xrelationdel：先删好友，再删仇人；都没有返回 not_related。 */
export function removeRelation(player, pid) {
  const id = String(pid ?? '');
  const friend = removeFriend(player, id);
  if (friend.ok) return { ok: true, kind: 'friend', friends: friend.friends };
  const list = enemies(player);
  const i = list.indexOf(id);
  if (i >= 0) {
    list.splice(i, 1);
    return { ok: true, kind: 'enemy', enemies: [...list] };
  }
  return { ok: false, reason: 'not_related', pid: id };
}

export function removeFriend(player, pid) {
  const list = friends(player);
  const i = list.indexOf(String(pid ?? ''));
  if (i < 0) return { ok: false, reason: 'not_friend' };
  list.splice(i, 1);
  return { ok: true, friends: [...list] };
}

function reqBox(player) {
  if (!Array.isArray(player.friendRequestsIn)) player.friendRequestsIn = [];
  if (!Array.isArray(player.friendRequestsOut)) player.friendRequestsOut = [];
  return player;
}

/** 好友申请：双方各记一份，接受后才进入 friends。 */
export function requestFriend(from, to) {
  if (!from || !to) return { ok: false, reason: 'bad_player' };
  if (String(from.id) === String(to.id)) return { ok: false, reason: 'self' };
  if (listFriends(from).includes(String(to.id))) return { ok: true, duplicate: true };
  reqBox(from); reqBox(to);
  if (!from.friendRequestsOut.includes(String(to.id))) from.friendRequestsOut.push(String(to.id));
  if (!to.friendRequestsIn.includes(String(from.id))) to.friendRequestsIn.push(String(from.id));
  return { ok: true, pending: true };
}

export function acceptFriend(player, fromPid) {
  reqBox(player);
  const id = String(fromPid ?? '');
  if (!player.friendRequestsIn.includes(id)) return { ok: false, reason: 'no_request' };
  player.friendRequestsIn = player.friendRequestsIn.filter(x => x !== id);
  if (!listFriends(player).includes(id)) friends(player).push(id);
  return { ok: true, friends: [...friends(player)] };
}

export function declineFriend(player, fromPid) {
  reqBox(player);
  const id = String(fromPid ?? '');
  const before = player.friendRequestsIn.length;
  player.friendRequestsIn = player.friendRequestsIn.filter(x => x !== id);
  return { ok: before !== player.friendRequestsIn.length };
}

export function listFriendRequests(player) {
  reqBox(player);
  return { incoming: [...player.friendRequestsIn], outgoing: [...player.friendRequestsOut] };
}

function nextGuildId() {
  return `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}
function nextNationId() {
  return `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}

// 客户端 bv.bG 是 **int**（bx.java:881 readInt），且 bv.l() 要求 bG>0 && bI>1
// （bx.java:89）。liveops 的国家 id 是 `n_xxx` 字符串，直接推给客户端会被
// av.a(String,0) 解析成 0 → 永远「你没有国家！」。这里给每个国家分配一个
// 稳定自增的数字 id，协议层/推送层统一用它。
function nextNationNumId() {
  const n = Math.max(0, Number(liveops.state.nationSeq) || 0) + 1;
  liveops.state.nationSeq = n;
  return n;
}

export function nationNumId(nation) {
  if (!nation) return 0;
  const cur = Math.trunc(Number(nation.numId) || 0);
  if (cur > 0) return cur;
  const n = nextNationNumId();
  nation.numId = n;
  liveops.save();
  return n;
}

export function nationByNumId(num) {
  const want = Math.trunc(Number(num) || 0);
  if (want <= 0) return null;
  return Object.values(liveops.state.nations).find(x => nationNumId(x) === want) || null;
}

export function listGuilds() {
  return Object.values(liveops.state.guilds);
}

export function guildOf(player) {
  return player.guildId ? liveops.state.guilds[player.guildId] || null : null;
}

export function createGuild(player, name, { joinMode = 'open' } = {}) {
  const n = String(name || '').trim().slice(0, 24);
  if (!n) return { ok: false, reason: 'bad_name' };
  if (player.guildId) return { ok: false, reason: 'already_in_guild' };
  if (Object.values(liveops.state.guilds).some(g => g.name === n)) return { ok: false, reason: 'name_taken' };
  const guild = {
    id: nextGuildId(), name: n, leaderPid: String(player.id),
    members: [String(player.id)],
    memberRanks: { [String(player.id)]: 'leader' },
    joinMode: joinMode === 'approval' ? 'approval' : 'open',
    applicants: [],
    level: 1,
    exp: 0,
    funds: 0,
    tech: Object.fromEntries(Object.keys(GUILD_TECH_DEFS).map(k => [k, 0])),
    warehouse: {},
    donation: {},
    announcement: '',
    createdAt: Date.now(),
  };
  liveops.state.guilds[guild.id] = guild;
  player.guildId = guild.id;
  liveops.audit({ actor: String(player.id), action: 'guild_create', pid: player.id, detail: { guildId: guild.id, name: n } });
  liveops.save();
  return { ok: true, guild };
}

export function setGuildJoinMode(player, mode) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  if (String(g.leaderPid) !== String(player.id)) return { ok: false, reason: 'not_leader' };
  g.joinMode = mode === 'approval' ? 'approval' : 'open';
  liveops.save();
  return { ok: true, joinMode: g.joinMode };
}

export function applyGuild(player, guildId) {
  const g = liveops.state.guilds[String(guildId)];
  if (!g) return { ok: false, reason: 'not_found' };
  if (player.guildId && player.guildId !== g.id) return { ok: false, reason: 'already_in_guild' };
  g.applicants ||= [];
  if (!g.applicants.includes(String(player.id))) g.applicants.push(String(player.id));
  liveops.save();
  return { ok: true, pending: true, guildId: g.id };
}

export function approveGuild(player, guildId, targetPid) {
  const g = liveops.state.guilds[String(guildId)];
  if (!g) return { ok: false, reason: 'not_found' };
  const rank = g.memberRanks?.[String(player.id)] || (String(g.leaderPid) === String(player.id) ? 'leader' : null);
  if (rank !== 'leader' && rank !== 'officer') return { ok: false, reason: 'no_permission' };
  const id = String(targetPid);
  if (!(g.applicants || []).includes(id)) return { ok: false, reason: 'no_application' };
  syncGuild(g);
  if (g.members.length >= guildMemberCap(g)) return { ok: false, reason: 'guild_full' };
  g.applicants = g.applicants.filter(x => x !== id);
  if (!g.members.includes(id)) g.members.push(id);
  g.memberRanks ||= {};
  g.memberRanks[id] = 'member';
  liveops.save();
  return { ok: true, guild: g };
}

export function setGuildRank(player, targetPid, rank) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  if (String(g.leaderPid) !== String(player.id)) return { ok: false, reason: 'not_leader' };
  const r = ['officer', 'member'].includes(rank) ? rank : 'member';
  const id = String(targetPid);
  if (!g.members.includes(id)) return { ok: false, reason: 'not_member' };
  g.memberRanks ||= {};
  g.memberRanks[id] = r;
  liveops.save();
  return { ok: true, rank: r };
}

export function joinGuild(player, guildId, { force = false } = {}) {
  const g = liveops.state.guilds[String(guildId)];
  if (!g) return { ok: false, reason: 'not_found' };
  if (player.guildId && player.guildId !== g.id) return { ok: false, reason: 'already_in_guild' };
  if (g.joinMode === 'approval' && !force) return applyGuild(player, g.id);
  syncGuild(g);
  if (!g.members.includes(String(player.id))) {
    if (g.members.length >= guildMemberCap(g)) return { ok: false, reason: 'guild_full' };
    g.members.push(String(player.id));
  }
  g.memberRanks ||= {};
  if (!g.memberRanks[String(player.id)]) g.memberRanks[String(player.id)] = 'member';
  player.guildId = g.id;
  liveops.save();
  return { ok: true, guild: g };
}

export function leaveGuild(player) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  g.members = g.members.filter(x => String(x) !== String(player.id));
  if (g.memberRanks) delete g.memberRanks[String(player.id)];
  if (String(g.leaderPid) === String(player.id)) {
    const next = g.members[0] ?? null;
    g.leaderPid = next;
    if (next && g.memberRanks) g.memberRanks[String(next)] = 'leader';
  }
  player.guildId = null;
  liveops.save();
  return { ok: true, guildId: g.id };
}

// ── 公会科技 / 捐献 / 仓库 / 公告 / 成员管理 ──────────────────────
export function guildInfo(player) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  syncGuild(g);
  const pid = String(player.id);
  const contribution = Math.max(0, Math.trunc(Number(g.donation[pid]) || 0));
  return {
    ok: true,
    guild: {
      id: g.id,
      name: g.name,
      leaderPid: g.leaderPid,
      level: g.level,
      exp: g.exp,
      funds: g.funds,
      joinMode: g.joinMode,
      announcement: g.announcement,
      members: [...g.members],
      memberRanks: { ...g.memberRanks },
      memberCap: guildMemberCap(g),
      tech: { ...g.tech },
      techTree: guildTechDefs().map(def => {
        const level = g.tech[def.key] || 0;
        return {
          ...def,
          level,
          maxed: level >= def.maxLevel,
          nextCost: level >= def.maxLevel ? null : techCostFor(def, level),
          bonus: guildTechBonus(g, def.key),
        };
      }),
      warehouse: warehouseRows(g),
      donation: { ...g.donation },
      myContribution: contribution,
      myRank: guildRankOf(g, pid),
    },
  };
}

/**
 * 研究公会科技：立即扣公会资金与操作者个人贡献，等级立刻生效。
 * 只有会长/副会长可以研究；levels 可为多级，超出上限按剩余等级截断。
 */
export function researchTech(player, key, levels = 1) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  syncGuild(g);
  const pid = String(player.id);
  if (!canManageGuild(g, pid)) return { ok: false, reason: 'no_permission' };
  const def = GUILD_TECH_DEFS[String(key)];
  if (!def) return { ok: false, reason: 'bad_tech' };
  const current = Math.max(0, Number(g.tech[key]) || 0);
  if (current >= def.maxLevel) return { ok: false, reason: 'max_level' };
  let n = Math.max(1, Math.trunc(Number(levels) || 1));
  n = Math.min(n, def.maxLevel - current);
  let needFunds = 0;
  let needContribution = 0;
  for (let i = 0; i < n; i += 1) {
    const c = techCostFor(def, current + i);
    needFunds += c.funds;
    needContribution += c.contribution;
  }
  if (g.funds < needFunds) {
    return { ok: false, reason: 'insufficient_funds', needFunds, funds: g.funds };
  }
  const contribution = Math.max(0, Math.trunc(Number(g.donation[pid]) || 0));
  if (contribution < needContribution) {
    return {
      ok: false, reason: 'insufficient_contribution',
      needContribution, contribution,
    };
  }
  g.funds -= needFunds;
  g.donation[pid] = contribution - needContribution;
  g.tech[key] = current + n;
  announce(g.members, `公会科技「${def.name || key}」升到 ${g.tech[key]} 级`, '公会');
  liveops.audit({
    actor: pid, action: 'guild_research', pid,
    detail: { guildId: g.id, tech: key, from: current, to: g.tech[key], needFunds, needContribution },
  });
  liveops.save();
  return {
    ok: true,
    guildId: g.id,
    tech: key,
    level: g.tech[key],
    levels: n,
    cost: { funds: needFunds, contribution: needContribution },
    funds: g.funds,
    contribution: g.donation[pid],
    bonus: guildTechBonus(g, key),
  };
}

/** 成员捐献金币：扣个人金币 → 公会资金 + 个人贡献。 */
export function donate(player, gold) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  syncGuild(g);
  const amount = Math.max(0, Math.trunc(Number(gold) || 0));
  if (!amount) return { ok: false, reason: 'bad_amount' };
  const pay = spendGold(player, amount, {
    reason: 'guild_donate',
    ref: `guild_donate:${g.id}:${String(player.id)}:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`,
  });
  if (!pay.ok) return { ok: false, reason: pay.reason || 'insufficient_gold', gold: goldOf(player) };
  const pid = String(player.id);
  g.funds += amount;
  g.donation[pid] = Math.max(0, Math.trunc(Number(g.donation[pid]) || 0)) + amount;
  liveops.audit({
    actor: pid, action: 'guild_donate', pid,
    detail: { guildId: g.id, gold: amount, funds: g.funds },
  });
  liveops.save();
  return {
    ok: true,
    guildId: g.id,
    donated: amount,
    funds: g.funds,
    contribution: g.donation[pid],
    gold: goldOf(player),
  };
}

/**
 * 仓库只做库存记账：{defId,count} 纯数据，物品扣除/发放由调用方负责。
 */
export function warehouseDeposit(player, defId, count = 1) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  syncGuild(g);
  const id = Number(defId) || 0;
  const n = Math.max(1, Math.trunc(Number(count) || 1));
  if (!id) return { ok: false, reason: 'bad_item' };
  const key = String(id);
  g.warehouse[key] = Math.max(0, Math.trunc(Number(g.warehouse[key]) || 0)) + n;
  liveops.audit({
    actor: String(player.id), action: 'guild_warehouse_deposit', pid: player.id,
    detail: { guildId: g.id, defId: id, count: n },
  });
  liveops.save();
  return { ok: true, guildId: g.id, defId: id, count: n, total: g.warehouse[key], warehouse: warehouseRows(g) };
}

export function warehouseWithdraw(player, defId, count = 1) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  syncGuild(g);
  const id = Number(defId) || 0;
  const n = Math.max(1, Math.trunc(Number(count) || 1));
  if (!id) return { ok: false, reason: 'bad_item' };
  const key = String(id);
  const have = Math.max(0, Math.trunc(Number(g.warehouse[key]) || 0));
  if (have < n) return { ok: false, reason: 'not_enough_stock', stock: have };
  g.warehouse[key] = have - n;
  if (g.warehouse[key] <= 0) delete g.warehouse[key];
  liveops.audit({
    actor: String(player.id), action: 'guild_warehouse_withdraw', pid: player.id,
    detail: { guildId: g.id, defId: id, count: n },
  });
  liveops.save();
  return { ok: true, guildId: g.id, defId: id, count: n, total: have - n, warehouse: warehouseRows(g) };
}

export function setAnnouncement(player, text) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  syncGuild(g);
  if (!canManageGuild(g, String(player.id))) return { ok: false, reason: 'no_permission' };
  g.announcement = String(text ?? '').trim().slice(0, 200);
  liveops.audit({
    actor: String(player.id), action: 'guild_announcement', pid: player.id,
    detail: { guildId: g.id, length: g.announcement.length },
  });
  liveops.save();
  return { ok: true, guildId: g.id, announcement: g.announcement };
}

/** 会长/副会长踢人；副会长不能踢副会长或会长。 */
export function kickMember(player, targetPid) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  syncGuild(g);
  const actor = String(player.id);
  const id = String(targetPid ?? '');
  if (!id) return { ok: false, reason: 'bad_pid' };
  if (id === actor) return { ok: false, reason: 'cannot_kick_self' };
  if (!g.members.includes(id)) return { ok: false, reason: 'not_member' };
  if (!canManageGuild(g, actor)) return { ok: false, reason: 'no_permission' };
  if (id === String(g.leaderPid)) return { ok: false, reason: 'cannot_kick_leader' };
  const actorRank = guildRankOf(g, actor);
  if (actorRank === 'officer' && guildRankOf(g, id) === 'officer') {
    return { ok: false, reason: 'no_permission' };
  }
  g.members = g.members.filter(x => String(x) !== id);
  delete g.memberRanks[id];
  liveops.audit({ actor, action: 'guild_kick', pid: id, detail: { guildId: g.id } });
  liveops.save();
  return { ok: true, guildId: g.id, kicked: id, members: [...g.members], guild: g };
}

/** 转让会长：仅会长可操作，目标必须是本会成员。 */
export function transferGuild(player, targetPid) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  syncGuild(g);
  const actor = String(player.id);
  const id = String(targetPid ?? '');
  if (String(g.leaderPid) !== actor) return { ok: false, reason: 'not_leader' };
  if (!id || id === actor) return { ok: false, reason: 'bad_target' };
  if (!g.members.includes(id)) return { ok: false, reason: 'not_member' };
  g.leaderPid = id;
  g.memberRanks[id] = 'leader';
  g.memberRanks[actor] = 'member';
  liveops.audit({ actor, action: 'guild_transfer', pid: id, detail: { guildId: g.id } });
  liveops.save();
  return { ok: true, guildId: g.id, leaderPid: id, memberRanks: { ...g.memberRanks } };
}

export function contributionRank(player, limit = 50) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  syncGuild(g);
  const max = Math.max(1, Math.min(200, Math.trunc(Number(limit) || 50)));
  const rows = g.members
    .map(pid => ({
      pid: String(pid),
      contribution: Math.max(0, Math.trunc(Number(g.donation[String(pid)]) || 0)),
      guildRank: guildRankOf(g, pid),
    }))
    .sort((a, b) => b.contribution - a.contribution || a.pid.localeCompare(b.pid))
    .slice(0, max)
    .map((row, i) => ({ ...row, rank: i + 1 }));
  return { ok: true, guildId: g.id, rows };
}

export function listNations() {
  return Object.values(liveops.state.nations);
}

export function nationOf(player) {
  return player.nationId ? liveops.state.nations[player.nationId] || null : null;
}

// ── 国家：国库 / 官职 / 外交 / 战争 ────────────────────────────────
export const DIPLOMACY_RELATIONS = Object.freeze(['neutral', 'ally', 'hostile']);
export const NATION_OFFICER_ROLES = Object.freeze(['chancellor', 'general', 'officer']);

/**
 * 国家建筑（不是公会科技）。
 *
 * 证据：game-strings.json 725-744 是「王宫/民居/武器店/…/魔法研究所/…」，
 * 733 = Magic Research、1129 = Provide scientific and technological research；
 * 客户端 `xcountrybuild` / `xcountryupgrade` / `xcountrybuilingremove`
 * （bi.java:1382 / 12681 / 12709 / 18327）就是国家建筑窗口发出的命令。
 * 这里的 id 直接使用客户端建筑类型字节；未列出的 id 按通用建筑处理。
 */
export const NATION_BUILDINGS = Object.freeze({
  // 键 = 客户端 ck.r[] 的建筑类型字节（不是服务端自增 id）。
  // ck.java:556-557: r={51,52,53,54,55,56,57,58,59,60,62,64,65,66,68,70,72}
  51: { key: 'palace', name: '王宫', maxLevel: 10, baseCost: 1000 },
  52: { key: 'house', name: '民居', maxLevel: 10, baseCost: 500 },
  53: { key: 'weapon', name: '武器店', maxLevel: 10, baseCost: 800 },
  54: { key: 'armor', name: '防具店', maxLevel: 10, baseCost: 800 },
  55: { key: 'item', name: '道具店', maxLevel: 10, baseCost: 800 },
  56: { key: 'pet', name: '宠物训练所', maxLevel: 10, baseCost: 900 },
  57: { key: 'warrior', name: '战士训练所', maxLevel: 10, baseCost: 900 },
  58: { key: 'knight', name: '骑士训练所', maxLevel: 10, baseCost: 900 },
  59: { key: 'magic', name: '魔法研究所', maxLevel: 10, baseCost: 1200, research: true },
  60: { key: 'hunter', name: '猎人训练所', maxLevel: 10, baseCost: 900 },
  62: { key: 'shaman', name: '萨满训练所', maxLevel: 10, baseCost: 900 },
  64: { key: 'timber', name: '伐木场', maxLevel: 10, baseCost: 500 },
  65: { key: 'stone', name: '石料厂', maxLevel: 10, baseCost: 500 },
  66: { key: 'iron', name: '铁矿厂', maxLevel: 10, baseCost: 500 },
  68: { key: 'barracks', name: '军营', maxLevel: 10, baseCost: 1000 },
  70: { key: 'alchemy', name: '炼金术士', maxLevel: 10, baseCost: 1000 },
  72: { key: 'altar', name: '祭坛', maxLevel: 10, baseCost: 1000, research: true },
});

// 客户端建筑窗只显示前 15 个槽位（ck.java:558 s=15）；类型顺序必须与 ck.r[] 一致。
export const BUILDING_SLOTS = Object.freeze([51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 62, 64, 65, 66, 68, 70, 72]);

export function buildingTypeOfSlot(slot) {
  const i = Math.trunc(Number(slot) || 0);
  return BUILDING_SLOTS[i] || 0;
}

export function buildingSlotOfType(type) {
  const i = BUILDING_SLOTS.indexOf(Math.trunc(Number(type) || 0));
  return i < 0 ? -1 : i;
}

export function nationBuildingDef(id) {
  const key = String(Math.trunc(Number(id) || 0));
  return NATION_BUILDINGS[key] || { key: `building_${key}`, name: `建筑${key}`, maxLevel: 10, baseCost: 500 };
}

export function nationBuildings(nation) {
  if (!nation) return [];
  syncNation(nation);
  return Object.values(nation.buildings).map(b => ({
    ...b,
    slot: buildingSlotOfType(b.id),
    def: nationBuildingDef(b.id),
  }));
}

/**
 * 客户端 r=83&type=2 的 M[]：每行 [type, nextLevel, gold, silver, copper,
 * iron, wood, stone, timeSeconds, reqType, reqLevel]（ai.java:3715）。
 * 客户端 ck.c(type, level) 直接按前两项查表显示升级需求。
 */
export function buildingRequirements(nation) {
  if (!nation) return [];
  syncNation(nation);
  return BUILDING_SLOTS.map((type, slot) => {
    const def = nationBuildingDef(type);
    const level = Math.max(0, Math.trunc(Number(nation.buildings[type]?.level) || 0)) + 1;
    const cost = def.baseCost * Math.max(1, level);
    return {
      slot, type, level,
      gold: Math.floor(cost / 10000),
      silver: Math.floor((cost % 10000) / 100),
      copper: cost % 100,
      iron: 0, wood: 0, stone: 0,
      time: 60 * Math.max(1, level),
      reqType: 0, reqLevel: 0,
    };
  });
}
export const WAR_PREP_MS = 24 * 60 * 60 * 1000;
export const WAR_BATTLE_MS = 60 * 60 * 1000;

function syncNation(n) {
  if (!n || typeof n !== 'object') return n;
  n.members = Array.isArray(n.members) ? n.members : [];
  n.memberRanks = n.memberRanks && typeof n.memberRanks === 'object' ? n.memberRanks : {};
  n.treasury = Math.max(0, Math.trunc(Number(n.treasury) || 0));
  // 国战战绩：r=83 mode1 的 A（击打）/B（战败）由这两个字段显示（bf 第 24/25 行）。
  n.wins = Math.max(0, Math.trunc(Number(n.wins) || 0));
  n.losses = Math.max(0, Math.trunc(Number(n.losses) || 0));
  // 国库三币种 + 木材/石材/铁矿（r=83 mode1 的 u/v/w 与 x/y/z）。
  n.silver = Math.max(0, Math.trunc(Number(n.silver) || 0));
  n.copper = Math.max(0, Math.trunc(Number(n.copper) || 0));
  n.resources = n.resources && typeof n.resources === 'object' ? n.resources : {};
  for (const k of ['wood', 'stone', 'iron']) {
    n.resources[k] = Math.max(0, Math.trunc(Number(n.resources[k]) || 0));
  }
  n.taxRate = Math.max(0, Math.min(0.5, Number(n.taxRate) || 0));
  // r=83 mode1 的 D（National level）/t（声望值）：只有读取点，客户端无写入，
  // 由服务端数据驱动（后台/运营可设；默认 1/0）。
  n.level = Math.max(1, Math.min(255, Math.trunc(Number(n.level) || 1)));
  n.rep = Math.max(0, Math.min(2147483647, Math.trunc(Number(n.rep) || 0)));
  n.enterFee = Math.max(0, Math.trunc(Number(n.enterFee) || 0));
  n.message = String(n.message ?? '').slice(0, 200);
  n.buildings = n.buildings && typeof n.buildings === 'object' ? n.buildings : {};
  n.diplomacy = n.diplomacy && typeof n.diplomacy === 'object' ? n.diplomacy : {};
  n.war = n.war && typeof n.war === 'object' ? n.war : null;
  n.treasuryLedger = Array.isArray(n.treasuryLedger) ? n.treasuryLedger : [];
  n.officers = (Array.isArray(n.officers) ? n.officers : [])
    .map(entry => {
      if (entry && typeof entry === 'object') {
        return { pid: String(entry.pid ?? entry.id ?? ''), role: String(entry.role || 'officer') };
      }
      return { pid: String(entry ?? ''), role: 'officer' };
    })
    .filter(o => o.pid && NATION_OFFICER_ROLES.includes(o.role));
  return n;
}

function nationRankOf(n, pid) {
  if (!n) return null;
  if (String(n.leaderPid) === String(pid)) return 'leader';
  const off = (n.officers || []).find(o => String(o.pid) === String(pid));
  if (off) return off.role;
  return n.memberRanks?.[String(pid)] || null;
}

export function nationRank(player) {
  const n = nationOf(player);
  return n ? nationRankOf(syncNation(n), player.id) : null;
}

// 客户端官阶字节：4=国王、3=将军/官员、1=国民（0=无国家）。
// 证据：bi.java:18377 只有 bI==3/4 能拆建筑；bx.java:89 bv.l() 要求 bG>0 && bI>1。
export function nationRankCode(player) {
  const rank = nationRank(player);
  if (!rank) return 0;
  if (rank === 'leader') return 4;
  if (rank === 'chancellor' || rank === 'general' || rank === 'officer') return 3;
  return 1;
}

function canDiplomacy(n, pid) {
  const r = nationRankOf(n, pid);
  return r === 'leader' || r === 'chancellor' || r === 'general';
}

function canLeadWar(n, pid) {
  const r = nationRankOf(n, pid);
  return r === 'leader' || r === 'general';
}

function recordTreasury(n, { delta, reason, actor = null, ref = null }) {
  n.treasuryLedger ||= [];
  const entry = {
    id: `nt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    delta: Math.trunc(Number(delta) || 0),
    balance: n.treasury,
    reason: String(reason || ''),
    actor: actor == null ? null : String(actor),
    ref: ref == null ? null : String(ref),
  };
  n.treasuryLedger.push(entry);
  if (n.treasuryLedger.length > 500) n.treasuryLedger.splice(0, n.treasuryLedger.length - 500);
  return entry;
}

/** 交易税入口：玩家所属国家税率；无国家返回 0。 */
export function nationTaxFor(player) {
  const n = nationOf(player);
  if (!n) return 0;
  return syncNation(n).taxRate;
}

/** 收税入国库（拍卖/交易调用）。 */
export function collectTax(nationId, amount) {
  const n = liveops.state.nations[String(nationId)];
  if (!n) return { ok: false, reason: 'not_found' };
  syncNation(n);
  const amt = Math.max(0, Math.trunc(Number(amount) || 0));
  if (amt > 0) {
    n.treasury += amt;
    recordTreasury(n, { delta: amt, reason: 'tax', actor: 'system', ref: `tax:${Date.now().toString(36)}` });
  }
  liveops.save();
  return { ok: true, nationId: n.id, amount: amt, treasury: n.treasury };
}

export function treasuryInfo(nationId) {
  const n = liveops.state.nations[String(nationId)];
  if (!n) return { ok: false, reason: 'not_found' };
  syncNation(n);
  return {
    ok: true,
    nationId: n.id,
    treasury: n.treasury,
    silver: Math.max(0, Math.trunc(Number(n.silver) || 0)),
    copper: Math.max(0, Math.trunc(Number(n.copper) || 0)),
    taxRate: n.taxRate,
    ledger: n.treasuryLedger.slice(-50).map(e => ({ ...e })),
  };
}

export function grantTreasury(actor, target, amount, { reason = 'nation_grant', ref = null } = {}) {
  const n = nationOf(actor);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  if (!target) return { ok: false, reason: 'target_missing' };
  const rank = nationRankOf(n, actor.id);
  if (rank !== 'leader' && rank !== 'chancellor') return { ok: false, reason: 'no_permission' };
  if (!n.members.includes(String(target.id))) return { ok: false, reason: 'target_not_member' };
  const amt = Math.max(0, Math.trunc(Number(amount) || 0));
  if (!amt) return { ok: false, reason: 'bad_amount' };
  if (n.treasury < amt) return { ok: false, reason: 'insufficient_treasury', treasury: n.treasury };
  n.treasury -= amt;
  const entry = recordTreasury(n, {
    delta: -amt, reason, actor: String(actor.id), ref,
  });
  grantGold(target, amt, { reason: `nation_${reason}`, ref: ref ?? `nation_grant:${entry.id}` });
  liveops.audit({
    actor: String(actor.id), action: 'nation_grant', pid: target.id,
    detail: { nationId: n.id, amount: amt, treasury: n.treasury },
  });
  liveops.save();
  return { ok: true, nationId: n.id, amount: amt, treasury: n.treasury, targetPid: String(target.id) };
}

export function appointOfficer(actor, targetPid, role) {
  const n = nationOf(actor);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  if (String(n.leaderPid) !== String(actor.id)) return { ok: false, reason: 'not_leader' };
  const id = String(targetPid ?? '');
  const r = String(role || '');
  if (!id) return { ok: false, reason: 'bad_pid' };
  if (!NATION_OFFICER_ROLES.includes(r)) return { ok: false, reason: 'bad_role' };
  if (!n.members.includes(id)) return { ok: false, reason: 'not_member' };
  if (id === String(n.leaderPid)) return { ok: false, reason: 'cannot_appoint_leader' };
  n.officers = n.officers.filter(o => String(o.pid) !== id);
  n.officers.push({ pid: id, role: r });
  n.memberRanks[id] = r;
  liveops.audit({ actor: String(actor.id), action: 'nation_appoint', pid: id, detail: { nationId: n.id, role: r } });
  liveops.save();
  return { ok: true, nationId: n.id, officers: n.officers.map(o => ({ ...o })), targetPid: id, role: r };
}

export function removeOfficer(actor, targetPid) {
  const n = nationOf(actor);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  if (String(n.leaderPid) !== String(actor.id)) return { ok: false, reason: 'not_leader' };
  const id = String(targetPid ?? '');
  const before = n.officers.length;
  n.officers = n.officers.filter(o => String(o.pid) !== id);
  if (n.officers.length === before) return { ok: false, reason: 'not_officer' };
  if (n.memberRanks[id] && n.memberRanks[id] !== 'leader') n.memberRanks[id] = 'member';
  liveops.audit({ actor: String(actor.id), action: 'nation_remove_officer', pid: id, detail: { nationId: n.id } });
  liveops.save();
  return { ok: true, nationId: n.id, officers: n.officers.map(o => ({ ...o })), targetPid: id };
}

/** 外交关系双向写入：两个国家的关系表同时更新。 */
export function setRelation(actor, targetNationId, relation) {
  const a = nationOf(actor);
  if (!a) return { ok: false, reason: 'not_in_nation' };
  syncNation(a);
  if (!canDiplomacy(a, actor.id)) return { ok: false, reason: 'no_permission' };
  const rel = String(relation || '');
  if (!DIPLOMACY_RELATIONS.includes(rel)) return { ok: false, reason: 'bad_relation' };
  const b = liveops.state.nations[String(targetNationId)];
  if (!b) return { ok: false, reason: 'target_not_found' };
  if (String(b.id) === String(a.id)) return { ok: false, reason: 'same_nation' };
  syncNation(b);
  a.diplomacy[String(b.id)] = rel;
  b.diplomacy[String(a.id)] = rel;
  liveops.audit({
    actor: String(actor.id), action: 'nation_diplomacy', pid: actor.id,
    detail: { from: a.id, to: b.id, relation: rel },
  });
  liveops.save();
  return { ok: true, from: a.id, to: b.id, relation: rel, diplomacy: { ...a.diplomacy } };
}

export function relationOf(nationId, targetNationId) {
  const n = liveops.state.nations[String(nationId)];
  if (!n) return null;
  syncNation(n);
  return n.diplomacy[String(targetNationId)] || 'neutral';
}

function warStore() {
  if (!Array.isArray(liveops.state.wars)) liveops.state.wars = [];
  return liveops.state.wars;
}

function warReportStore() {
  if (!Array.isArray(liveops.state.warReports)) liveops.state.warReports = [];
  return liveops.state.warReports;
}

/**
 * 据点归属：`liveops.state.strongholdOwners[seatNationId] = ownerNationId`。
 * 每个国家有一个「王城据点」（seat）；默认归属自己，国战胜方可夺取败方王城。
 * 客户端 `r=27 type=3`（信息库：据点/国家名/坐标）直接读这里。
 */
export function strongholdOwnerOf(nationId) {
  const seat = String(nationId);
  const owners = liveops.state.strongholdOwners;
  const owner = owners && typeof owners === 'object' ? owners[seat] : null;
  return owner && liveops.state.nations[String(owner)] ? String(owner) : seat;
}

/** 胜利方夺取败方王城据点（一次国战一座），返回归属变化。 */
function captureStronghold(winnerNationId, loserNationId) {
  const winner = String(winnerNationId);
  const loser = String(loserNationId);
  const wn = liveops.state.nations[winner];
  const ln = liveops.state.nations[loser];
  if (!wn || !ln || winner === loser) return null;
  if (!liveops.state.strongholdOwners || typeof liveops.state.strongholdOwners !== 'object') {
    liveops.state.strongholdOwners = {};
  }
  const from = strongholdOwnerOf(loser);
  if (from === winner) return null;          // 已经占领过，不重复记
  liveops.state.strongholdOwners[loser] = winner;
  return {
    seatNationId: loser,
    seatNationName: ln.name || '',
    fromNationId: from,
    fromNationName: liveops.state.nations[from]?.name || '',
    toNationId: winner,
    toNationName: wn.name || '',
  };
}

function syncNationWar(war) {
  const a = liveops.state.nations[war.attackerNationId];
  const d = liveops.state.nations[war.defenderNationId];
  const state = war.state;
  if (a) {
    syncNation(a);
    a.war = { warId: war.id, opponentNationId: d?.id ?? war.defenderNationId, state, winnerNationId: war.winnerNationId ?? null };
  }
  if (d) {
    syncNation(d);
    d.war = { warId: war.id, opponentNationId: a?.id ?? war.attackerNationId, state, winnerNationId: war.winnerNationId ?? null };
  }
}

function warPower(nationId) {
  const n = liveops.state.nations[String(nationId)];
  if (!n) return 0;
  syncNation(n);
  // 国力 = 国库 + 成员数×100（客户端不投入兵力时也有确定胜负）
  return Math.max(0, Number(n.treasury) || 0) + (n.members || []).length * 100;
}

/** 对外：国力（r=83 mode1 的 c 字段）。 */
export function nationPower(n) {
  return Math.max(0, Number(n?.treasury) || 0) + (n?.members || []).length * 100;
}

/** 内部结算：发奖/扣款/写 warReports，不再触发 advanceWars（避免递归）。 */
function settleWarNow(war, winnerNationId, at) {
  if (!war || war.state === 'settled') return { ok: false, reason: 'already_settled', war: war ? { ...war } : null };
  const winner = String(winnerNationId);
  if (winner !== String(war.attackerNationId) && winner !== String(war.defenderNationId)) {
    return { ok: false, reason: 'bad_winner' };
  }
  const loser = winner === String(war.attackerNationId) ? war.defenderNationId : war.attackerNationId;
  const wn = liveops.state.nations[winner];
  const ln = liveops.state.nations[String(loser)];
  if (!wn) return { ok: false, reason: 'winner_not_found' };
  syncNation(wn);
  if (ln) syncNation(ln);
  const reserveG = Math.max(0, Math.trunc(Number(war.reserveGold) || 0));
  const reserveS = Math.max(0, Math.trunc(Number(war.reserveSilver) || 0));
  const paid = war.defenderPaid === true;
  const dReserveG = Math.max(0, Math.trunc(Number(war.defenderReserveGold) || 0));
  const dReserveS = Math.max(0, Math.trunc(Number(war.defenderReserveSilver) || 0));
  const attackerWon = String(winner) === String(war.attackerNationId);
  let payoutGold = 0;
  let payoutSilver = 0;
  let spoilsGold = 0;
  let spoilsSilver = 0;
  let buildingRemoved = null;
  if (attackerWon) {
    // 客户端文案 1187：「win → 相当于你填的储备金的两倍补偿」。
    //   攻方宣战时已扣 R；胜后返回 R，守方付了同额再拿 R（合计 2R）。
    payoutGold = reserveG + (paid ? dReserveG : 0);
    payoutSilver = reserveS + (paid ? dReserveS : 0);
    // 守方没付储备 → 随机拆 1 座建筑 + 抢 5% 国库（客户端文案 1187/1200）。
    if (!paid && ln) {
      spoilsGold = Math.min(Math.max(0, Number(ln.treasury) || 0),
        Math.floor(Math.max(0, Number(ln.treasury) || 0) * 0.05));
      spoilsSilver = Math.min(Math.max(0, Number(ln.silver) || 0),
        Math.floor(Math.max(0, Number(ln.silver) || 0) * 0.05));
      if (spoilsGold > 0) {
        ln.treasury -= spoilsGold;
        recordTreasury(ln, { delta: -spoilsGold, reason: 'war_spoils', actor: 'system', ref: `war:${war.id}` });
      }
      ln.silver = Math.max(0, (Number(ln.silver) || 0) - spoilsSilver);
      buildingRemoved = removeRandomBuilding(ln);
      payoutGold += spoilsGold;
      payoutSilver += spoilsSilver;
    }
    wn.treasury += payoutGold;
    wn.silver += payoutSilver;
    if (payoutGold > 0) {
      recordTreasury(wn, { delta: payoutGold, reason: 'war_settle', actor: 'system', ref: `war:${war.id}` });
    }
  } else {
    // 守方胜：拿攻方全部储备作为战争赔款（客户端文案 1200）；自己付过的储备退回。
    payoutGold = reserveG + (paid ? dReserveG : 0);
    payoutSilver = reserveS + (paid ? dReserveS : 0);
    wn.treasury += payoutGold;
    wn.silver += payoutSilver;
    if (payoutGold > 0) {
      recordTreasury(wn, { delta: payoutGold, reason: 'war_settle', actor: 'system', ref: `war:${war.id}` });
    }
  }
  // 国战战绩：胜方 +1 击打、败方 +1 战败（r=83 mode1 的 A/B）。
  wn.wins += 1;
  if (ln) ln.losses += 1;
  // 据点占领：胜方夺取败方王城，客户端信息库（r=27 type=3）随之改归属。
  const captured = captureStronghold(winner, loser);
  war.state = 'settled';
  war.winnerNationId = winner;
  war.settledAt = at;
  war.report = {
    warId: war.id,
    attackerNationId: war.attackerNationId,
    defenderNationId: war.defenderNationId,
    winnerNationId: winner,
    loserNationId: String(loser),
    winnerNationName: wn.name || '',
    loserNationName: ln?.name || '',
    reserveGold: reserveG,
    reserveSilver: reserveS,
    defenderPaid: paid,
    defenderReserveGold: dReserveG,
    defenderReserveSilver: dReserveS,
    payoutGold,
    payoutSilver,
    spoilsGold,
    spoilsSilver,
    buildingRemoved,
    // 兼容旧字段：payout/spoils 取金币口径
    payout: payoutGold,
    spoils: spoilsGold,
    createdAt: war.createdAt,
    settledAt: at,
    durationMs: Math.max(0, at - Number(war.createdAt || at)),
    captured: captured || null,
  };
  const reports = warReportStore();
  reports.push({ ...war.report });
  if (reports.length > 200) reports.splice(0, reports.length - 200);
  syncNationWar(war);
  announce(wn.members, `国战 #${war.id} 获胜，储备金 ${reserveG} + 补偿 ${payoutGold} 金币并入国库`
    + (buildingRemoved ? `；对方未付储备，拆毁「${buildingRemoved.name}」` : ''), '国战');
  if (captured) {
    announce(wn.members, `国战 #${war.id} 夺取「${captured.seatNationName}据点」`, '国战');
  }
  if (ln) {
    announce(ln.members, `国战 #${war.id} 失利，损失 ${payoutGold} 金币`
      + (buildingRemoved ? `、建筑「${buildingRemoved.name}」` : '')
      + (captured ? `，「${captured.seatNationName}据点」被${captured.toNationName}占领` : ''), '国战');
  }
  // 国战参与贡献：双方成员各 +1（r=41 c(95) 展示）
  for (const pid of new Set([...(wn.members || []), ...(ln?.members || [])].map(String))) {
    creditNationContrib(pid, 1);
  }
  liveops.audit({
    actor: 'system', action: 'nation_settle_war', pid: null,
    detail: {
      warId: war.id, winner, loser, reserveG, reserveS, paid,
      payoutGold, payoutSilver, spoilsGold, spoilsSilver,
      buildingRemoved: buildingRemoved?.name ?? null,
    },
  });
  liveops.save();
  return {
    ok: true, war: { ...war }, payout: payoutGold, spoils: spoilsGold,
    payoutGold, payoutSilver, spoilsGold, spoilsSilver, treasury: wn.treasury,
  };
}

/**
 * 推进战争时间线（可注入 now）：pending → prep → battle → **自动结算**。
 * battle 结束（battleEndsAt）后按国力（国库+成员数×100）判胜负，平局防守方胜；
 * 结算奖励按客户端文案（game-strings 1187/1200）：攻方胜 → 双倍储备；守方未付储备则
 * 随机拆 1 座建筑 + 抢 5% 国库；守方胜 → 拿到攻方全部储备（自己的储备退回）。
 */
export function advanceWars(now = Date.now()) {
  const at = Number(now) || Date.now();
  for (const war of warStore()) {
    if (war.state === 'settled') continue;
    if (war.state === 'pending' && at >= Number(war.createdAt || 0)) {
      war.state = 'prep';
      war.prepStartedAt ??= Number(war.createdAt || at);
    }
    if (war.state === 'prep' && at >= Number(war.prepEndsAt || 0)) {
      war.state = 'battle';
      war.battleStartedAt ??= Number(war.prepEndsAt || at);
    }
    if (war.state === 'battle' && at > Number(war.battleEndsAt || 0)) {
      const attacker = warPower(war.attackerNationId);
      const defender = warPower(war.defenderNationId);
      const winner = defender >= attacker ? war.defenderNationId : war.attackerNationId;
      settleWarNow(war, winner, at);
      continue;
    }
    syncNationWar(war);
  }
  return warStore();
}

export function declareWar(actor, targetNationId, reserveGold, { now = Date.now(), reserveSilver = 0 } = {}) {
  const at = Number(now) || Date.now();
  const a = nationOf(actor);
  if (!a) return { ok: false, reason: 'not_in_nation' };
  syncNation(a);
  if (!canLeadWar(a, actor.id)) return { ok: false, reason: 'no_permission' };
  const d = liveops.state.nations[String(targetNationId)];
  if (!d) return { ok: false, reason: 'target_not_found' };
  if (String(d.id) === String(a.id)) return { ok: false, reason: 'same_nation' };
  syncNation(d);
  // ★ 客户端「参战」只发 `xjoinworldwar <国家数字id> <日期>`，没有金额参数，
  //   所以 reserve=0 是合法值（不冻结国库）；旧的 /api 调用仍可传储备金。
  const reserve = Math.max(0, Math.trunc(Number(reserveGold) || 0));
  const reserveS = Math.max(0, Math.trunc(Number(reserveSilver) || 0));
  if (reserve > 0 && a.treasury < reserve) {
    return { ok: false, reason: 'insufficient_treasury', treasury: a.treasury };
  }
  if (reserveS > 0 && a.silver < reserveS) {
    return { ok: false, reason: 'insufficient_silver', silver: a.silver };
  }
  const active = warStore().find(w => w.state !== 'settled' && (
    (String(w.attackerNationId) === String(a.id) && String(w.defenderNationId) === String(d.id))
    || (String(w.attackerNationId) === String(d.id) && String(w.defenderNationId) === String(a.id))
  ));
  if (active) return { ok: false, reason: 'already_at_war', warId: active.id };
  const id = `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  a.treasury -= reserve;
  if (reserve > 0) {
    recordTreasury(a, { delta: -reserve, reason: 'war_reserve', actor: String(actor.id), ref: `war:${id}` });
  }
  a.silver -= reserveS;
  const war = {
    id,
    attackerNationId: a.id,
    defenderNationId: d.id,
    reserveGold: reserve,
    reserveSilver: reserveS,
    // 守方接受战争要求时支付同额储备金（bi.java:18064-18065 → `r=89&war=`）：
    //   付了 → 战败只损失这笔；没付 → 战败时随机拆 1 座建筑 + 抢 5% 国库
    //   （客户端文案 1187/1200）。
    defenderReserveGold: 0,
    defenderReserveSilver: 0,
    defenderPaid: false,
    state: 'pending',
    createdAt: at,
    prepStartedAt: null,
    prepEndsAt: at + WAR_PREP_MS,
    battleStartedAt: null,
    battleEndsAt: at + WAR_PREP_MS + WAR_BATTLE_MS,
    winnerNationId: null,
    settledAt: null,
    report: null,
  };
  warStore().push(war);
  syncNationWar(war);
  // 国家贡献：宣战行为记 1 点（r=41 c(95) 展示）
  addStats(actor, { nationContrib: 1 });
  liveops.audit({
    actor: String(actor.id), action: 'nation_declare_war', pid: actor.id,
    detail: { warId: id, attacker: a.id, defender: d.id, reserve },
  });
  liveops.save();
  return { ok: true, war: { ...war }, treasury: a.treasury };
}

/**
 * 守方接受战争要求并支付储备金（`r=89&war=<warId>`，ai.m @ ai.java:1642；
 * 客户端窗口 126 确认后发送，bi.java:18064-18065）。
 * 支付后战败只损失这笔储备；不付则战败时随机拆建筑 + 抢 5% 国库。
 */
export function acceptWarDemand(player, warId, { now = Date.now() } = {}) {
  const at = Number(now) || Date.now();
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  if (nationRankOf(syncNation(n), player.id) !== 'leader') return { ok: false, reason: 'no_permission' };
  const war = warStore().find(w => String(w.id) === String(warId));
  if (!war) return { ok: false, reason: 'not_found' };
  if (war.state === 'settled') return { ok: false, reason: 'already_settled' };
  if (String(war.defenderNationId) !== String(n.id)) return { ok: false, reason: 'not_defender' };
  if (war.defenderPaid) return { ok: true, duplicate: true, war: { ...war } };
  const needG = Math.max(0, Math.trunc(Number(war.reserveGold) || 0));
  const needS = Math.max(0, Math.trunc(Number(war.reserveSilver) || 0));
  syncNation(n);
  if (n.treasury < needG) return { ok: false, reason: 'insufficient_treasury', need: needG, treasury: n.treasury };
  if (n.silver < needS) return { ok: false, reason: 'insufficient_silver', need: needS, silver: n.silver };
  n.treasury -= needG;
  n.silver -= needS;
  if (needG > 0) {
    recordTreasury(n, { delta: -needG, reason: 'war_defender_reserve', actor: String(player.id), ref: `war:${war.id}:defender` });
  }
  war.defenderPaid = true;
  war.defenderReserveGold = needG;
  war.defenderReserveSilver = needS;
  war.defenderAcceptedAt = at;
  const attacker = liveops.state.nations[String(war.attackerNationId)];
  announce(n.members, `已接受国战 #${war.id} 的战争要求，支付储备金 ${needG} 金 ${needS} 银`, '国战');
  if (attacker) announce(attacker.members, `${n.name} 已接受国战 #${war.id} 的战争要求`, '国战');
  liveops.audit({
    actor: String(player.id), action: 'nation_accept_war', pid: player.id,
    detail: { warId: war.id, nationId: n.id, needG, needS },
  });
  liveops.save();
  return { ok: true, war: { ...war }, treasury: n.treasury, silver: n.silver };
}

/** 随机拆一座国家建筑（客户端文案 1187/1200：对方付不起时随机拆建筑）。 */
function removeRandomBuilding(nation) {
  syncNation(nation);
  const keys = Object.keys(nation.buildings || {});
  if (!keys.length) return null;
  const key = keys[Math.floor(Math.random() * keys.length)];
  const b = nation.buildings[key];
  delete nation.buildings[key];
  return { id: Number(b?.id ?? key) || 0, name: nationBuildingDef(b?.id ?? key).name, level: Number(b?.level) || 1 };
}

export function settleWar(warId, winnerNationId, { now = Date.now() } = {}) {
  const at = Number(now) || Date.now();
  const war = warStore().find(w => String(w.id) === String(warId));
  if (!war) return { ok: false, reason: 'not_found' };
  return settleWarNow(war, winnerNationId, at);
}

export function warList({ now = Date.now() } = {}) {
  advanceWars(now);
  return warStore().map(w => ({ ...w }));
}

export function warInfo(warId, { now = Date.now() } = {}) {
  advanceWars(now);
  const war = warStore().find(w => String(w.id) === String(warId));
  return war ? { ...war } : null;
}

/** r=27 type=1 的「国家战争状态」行：每个交战方一行（名称/国库/投入兵力）。 */
export function warRows({ now = Date.now() } = {}) {
  advanceWars(now);
  const rows = [];
  for (const w of warStore()) {
    if (w.state === 'settled') continue;
    for (const id of [w.attackerNationId, w.defenderNationId]) {
      const n = liveops.state.nations[String(id)];
      if (!n) continue;
      syncNation(n);
      rows.push({
        nationId: nationNumId(n),
        name: n.name || '',
        // 国力与 r=83 mode1 的 c、以及战争结算 warPower 同一口径：国库 + 成员×100。
        power: nationPower(n),
        treasury: Number(n.treasury) || 0,
        troops: Math.max(0, Number(w.reserveGold) || 0),
        warId: w.id,
        state: w.state,
      });
    }
  }
  return rows;
}

/** 「国战时间」文本：`MM-DD HH:mm`（客户端只显示字符串，不解析）。 */
function warTimeText(ts) {
  const d = new Date(Number(ts) || Date.now());
  const p2 = x => String(x).padStart(2, '0');
  return `${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

/**
 * r=25「国战列表」行（窗口 25/132，`bi.java:6727-6771`）：
 *   列 = [893 时间, 776 进攻方, 775 防守方]，行字段：
 *   `d`=争夺时间文本、`i`=进攻方名、`e`=防守方名；
 *   胜负标记按客户端比较：`o == m` → 进攻方胜、`o == n` → 防守方胜，
 *   否则 `r == 1` 显示「应战」、`r != 1` 显示「不接受战争」。
 * 已结算的战争也保留在列表里，用于展示胜负（与战报一致）。
 */
export function warListRows({ now = Date.now(), battlefieldOf = null } = {}) {
  advanceWars(now);
  const all = Object.values(liveops.state.nations);
  const rows = [];
  for (const w of warStore()) {
    const a = liveops.state.nations[String(w.attackerNationId)];
    const d = liveops.state.nations[String(w.defenderNationId)];
    if (!a || !d) continue;
    syncNation(a);
    syncNation(d);
    const winnerId = w.report?.winnerNationId || w.winnerNationId || null;
    const winner = winnerId ? liveops.state.nations[String(winnerId)] : null;
    rows.push({
      a: nationNumId(d),
      m: nationNumId(a),
      i: a.name || '',
      n: nationNumId(d),
      e: d.name || '',
      d: warTimeText(w.battleStartedAt || w.prepEndsAt || w.createdAt || now),
      j: Math.max(0, Math.trunc(Number(w.reserveGold) || 0)),
      k: Math.max(0, Math.trunc(Number(w.reserveSilver) || 0)),
      l: 0,
      h: battlefieldOf ? battlefieldOf(d) : '',
      o: winner ? nationNumId(winner) : -1,
      bl: w.state !== 'settled' ? 1 : 0,
    });
  }
  // 最近的战争在前，避免窗口太长时看不到新战况
  return rows.reverse().slice(0, 30);
}

/**
 * r=26 世界大战窗口（ad）的国家行。字段语义按客户端读取顺序：
 *   ad.java:20-29  列表两列 = `p.d`（时间）/ `p.b + av.d(895)`（战区）
 *   bi.java:1015-1031 详情 = 国战时间 p.d、国家战场 p.h、进攻方 p.i、
 *                            防守方 p.e、备战费用 p.a(false)=j/k/l + m/n/o
 *   a=数字国家 id（xjoinworldwar 回传）、c=争夺时间毫秒（big64）
 *   h 由调用方用地图名补（`battlefieldOf`），social 不依赖 world。
 */
export function warNationRows(player, { now = Date.now(), battlefieldOf = null } = {}) {
  advanceWars(now);
  const mine = player ? nationOf(player) : null;
  const all = Object.values(liveops.state.nations);
  const activeWars = warStore().filter(w => w.state !== 'settled');
  const others = all.filter(n => !mine || String(n.id) !== String(mine.id));
  // 「可宣战国家数」：排除自己 + 已与我方交战的对手（ad.java:129 `q/p`）。
  const atWarWithMe = new Set();
  if (mine) {
    for (const w of activeWars) {
      if (String(w.attackerNationId) === String(mine.id)) atWarWithMe.add(String(w.defenderNationId));
      else if (String(w.defenderNationId) === String(mine.id)) atWarWithMe.add(String(w.attackerNationId));
    }
  }
  const canDeclare = mine ? others.filter(n => !atWarWithMe.has(String(n.id))).length : 0;
  const nationById = id => liveops.state.nations[String(id)] || null;
  const involvesAndAlive = w =>
    nationById(w.attackerNationId) && nationById(w.defenderNationId);
  return others.map(n => {
    syncNation(n);
    const activeWar = activeWars.find(w => involvesAndAlive(w) &&
      (String(w.attackerNationId) === String(n.id) || String(w.defenderNationId) === String(n.id)));
    const numId = nationNumId(n);
    const warAt = activeWar
      ? Number(activeWar.battleStartedAt || activeWar.prepEndsAt || activeWar.createdAt || now)
      : now + WAR_PREP_MS;
    // ★ r=26 的窗口是 ad（bi.java:7000 case 26 → new ad()），字段语义以 ad.java:96-140 为准：
    //   d=争夺时间、e=报名截止、h=在线战斗、f-g=等级限制、a(false)=备战费用（j/k/l 三币 + m/n/o 木/铁/石）、
    //   i=当前占领、q/p=可宣战国家数。
    //   旧实现把 i/e 当进攻方/防守方、m/n/o 当国家 id（那是 bi.b(ae) 另一个窗口），
    //   在 ad 详情里会把国家 id 当木材/铁矿/石材显示。
    const ownerId = strongholdOwnerOf(n.id);
    const ownerName = nationById(ownerId)?.name || n.name || '';
    return {
      a: numId,
      // 列表第二列 = `b + "战斗"`：交战时显示「正在战斗」
      b: activeWar ? '正在' : '',
      c: warAt,
      d: warTimeText(warAt),
      e: warTimeText(activeWar ? (activeWar.prepEndsAt || activeWar.createdAt || now) : now + WAR_PREP_MS),
      f: 1,
      g: 99,
      h: battlefieldOf ? battlefieldOf(n) : '',
      i: ownerName,
      // 备战费用：战争储备金/银（j/k）；铜与木材/铁矿/石材没有设置入口
      j: activeWar ? Math.max(0, Math.trunc(Number(activeWar.reserveGold) || 0)) : 0,
      k: activeWar ? Math.max(0, Math.trunc(Number(activeWar.reserveSilver) || 0)) : 0,
      l: 0, m: 0, n: 0, o: 0,
      p: others.length,
      q: canDeclare,
    };
  });
}

/** r=27 type=2「观战」行：[国家名, 状态, 军力]（3×UTF）。 */
export function warSideRows({ now = Date.now() } = {}) {
  advanceWars(now);
  const rows = [];
  for (const w of warStore()) {
    if (w.state === 'settled') {
      const rep = w.report || {};
      const wn = liveops.state.nations[String(rep.winnerNationId ?? w.winnerNationId ?? '')];
      if (wn) syncNation(wn);
      rows.push([
        rep.winnerNationName || '',
        `${rep.winnerNationName || ''} 胜 ${rep.loserNationName || ''}`,
        // 第 3 列表头是 av.d(920)「军力」（bi.java:6956），不是战利品金额。
        String(wn ? nationPower(wn) : 0),
      ]);
      continue;
    }
    for (const id of [w.attackerNationId, w.defenderNationId]) {
      const n = liveops.state.nations[String(id)];
      if (!n) continue;
      syncNation(n);
      rows.push([
        n.name || '',
        w.state === 'battle' ? '交战中' : '备战中',
        String(Math.max(0, Number(w.reserveGold) || 0)),
      ]);
    }
  }
  return rows;
}

export function nationInfo(player) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  return {
    ok: true,
    nation: {
      id: n.id,
      name: n.name,
      leaderPid: n.leaderPid,
      taxRate: n.taxRate,
      treasury: n.treasury,
      members: [...n.members],
      memberRanks: { ...n.memberRanks },
      officers: n.officers.map(o => ({ ...o })),
      diplomacy: { ...n.diplomacy },
      war: n.war ? { ...n.war } : null,
      myRank: nationRankOf(n, player.id),
      treasuryLedger: n.treasuryLedger.slice(-20).map(e => ({ ...e })),
    },
  };
}

export function createNation(player, name, { joinMode = 'open', taxRate = 0 } = {}) {
  const n = String(name || '').trim().slice(0, 24);
  if (!n) return { ok: false, reason: 'bad_name' };
  if (player.nationId) return { ok: false, reason: 'already_in_nation' };
  if (Object.values(liveops.state.nations).some(x => x.name === n)) return { ok: false, reason: 'name_taken' };
  const nation = {
    id: nextNationId(), name: n, leaderPid: String(player.id),
    numId: nextNationNumId(),
    members: [String(player.id)],
    officers: [],
    memberRanks: { [String(player.id)]: 'leader' },
    joinMode: joinMode === 'approval' ? 'approval' : 'open',
    applicants: [],
    taxRate: Math.max(0, Math.min(0.5, Number(taxRate) || 0)),
    enterFee: 0,
    message: '',
    treasury: 0,
    wins: 0,
    losses: 0,
    level: 1,
    rep: 0,
    silver: 0,
    copper: 0,
    resources: { wood: 0, stone: 0, iron: 0 },
    treasuryLedger: [],
    buildings: {},
    diplomacy: {},
    war: null,
    createdAt: Date.now(),
  };
  liveops.state.nations[nation.id] = nation;
  player.nationId = nation.id;
  liveops.audit({ actor: String(player.id), action: 'nation_create', pid: player.id, detail: { nationId: nation.id, name: n } });
  liveops.save();
  return { ok: true, nation };
}

/**
 * 运营设置国家等级/声望（r=83 D/t）。客户端没有写入命令，
 * 原服数值应由服务端事件/运营维护；这里提供唯一写入口并落库。
 */
export function setNationMeta(nationId, { level = null, rep = null } = {}) {
  const n = liveops.state.nations[String(nationId)]
    || Object.values(liveops.state.nations).find(x => nationNumId(x) === Number(nationId));
  if (!n) return { ok: false, reason: 'not_found' };
  syncNation(n);
  if (level != null) n.level = Math.max(1, Math.min(255, Math.trunc(Number(level) || 1)));
  if (rep != null) n.rep = Math.max(0, Math.min(2147483647, Math.trunc(Number(rep) || 0)));
  liveops.audit({ actor: 'admin', action: 'nation_meta', detail: { nationId: n.id, level: n.level, rep: n.rep } });
  liveops.save();
  return { ok: true, nationId: n.id, level: n.level, rep: n.rep };
}

export function setNationTax(player, rate) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  if (String(n.leaderPid) !== String(player.id)) return { ok: false, reason: 'not_leader' };
  n.taxRate = Math.max(0, Math.min(0.5, Number(rate) || 0));
  liveops.save();
  return { ok: true, taxRate: n.taxRate };
}

/** xcountrymodify msg <文本>（t4 367）：国家公告，国王/官员可改。 */
export function setNationMessage(player, text) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  const rank = nationRankOf(n, player.id);
  if (rank !== 'leader' && rank !== 'chancellor' && rank !== 'officer') return { ok: false, reason: 'no_permission' };
  n.message = String(text ?? '').trim().slice(0, 200);
  liveops.audit({ actor: String(player.id), action: 'nation_message', pid: player.id, detail: { nationId: n.id, length: n.message.length } });
  liveops.save();
  return { ok: true, nationId: n.id, message: n.message };
}

/** xcountrymodify enterfee <N>（t4 366）：入境费，国王/官员可改。 */
export function setNationEnterFee(player, amount) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  const rank = nationRankOf(n, player.id);
  if (rank !== 'leader' && rank !== 'chancellor' && rank !== 'officer') return { ok: false, reason: 'no_permission' };
  n.enterFee = Math.max(0, Math.min(1_000_000, Math.trunc(Number(amount) || 0)));
  liveops.audit({ actor: String(player.id), action: 'nation_enter_fee', pid: player.id, detail: { nationId: n.id, enterFee: n.enterFee } });
  liveops.save();
  return { ok: true, nationId: n.id, enterFee: n.enterFee };
}

/** xcountrydismiss（t4 369）：国王解散国家，所有成员 nationId 清空。 */
export function dismissNation(player, players = []) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  if (String(n.leaderPid) !== String(player.id)) return { ok: false, reason: 'not_leader' };
  const nationId = n.id;
  for (const p of Array.isArray(players) ? players : []) {
    if (p && String(p.nationId ?? '') === String(nationId)) {
      p.nationId = null;
      try { if (p.id != null) liveops.audit({ actor: String(player.id), action: 'nation_dismiss_member', pid: p.id, detail: { nationId } }); } catch { /* ignore */ }
    }
  }
  player.nationId = null;
  delete liveops.state.nations[String(nationId)];
  liveops.audit({ actor: String(player.id), action: 'nation_dismiss', pid: player.id, detail: { nationId, name: n.name } });
  liveops.save();
  return { ok: true, nationId, name: n.name };
}

/**
 * xthrone <pid>：国王把王位转让给同国成员（窗口 97，密码 123 后发出）。
 * 客户端证据：bi.java:2583 `"xthrone " + bv.bk`，选中的 bv 是玩家实体。
 */
export function transferThrone(actor, target) {
  const n = nationOf(actor);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  if (String(n.leaderPid) !== String(actor.id)) return { ok: false, reason: 'not_leader' };
  if (!target) return { ok: false, reason: 'target_missing' };
  const targetId = String(target.id ?? '');
  if (!targetId) return { ok: false, reason: 'target_missing' };
  if (targetId === String(actor.id)) return { ok: false, reason: 'already_leader' };
  if (String(target.nationId ?? '') !== String(n.id)) return { ok: false, reason: 'target_not_member' };
  n.leaderPid = targetId;
  if (!n.members.includes(targetId)) n.members.push(targetId);
  n.memberRanks = n.memberRanks || {};
  n.memberRanks[targetId] = 'leader';
  if (String(n.memberRanks[String(actor.id)] ?? '') === 'leader') {
    n.memberRanks[String(actor.id)] = 'member';
  }
  liveops.audit({
    actor: String(actor.id), action: 'nation_throne_transfer', pid: target.id,
    detail: { nationId: n.id, from: String(actor.id), to: targetId },
  });
  liveops.save();
  return {
    ok: true, nationId: n.id, nationName: n.name,
    leaderPid: targetId, leaderName: String(target.name ?? ''),
  };
}

function canManageBuildings(n, pid) {
  const rank = nationRankOf(n, pid);
  return rank === 'leader' || rank === 'chancellor' || rank === 'officer';
}

function resolveBuildingType(id, slot) {
  const n = Math.trunc(Number(id) || 0);
  if (NATION_BUILDINGS[n]) return n;
  if (slot != null) {
    const t = buildingTypeOfSlot(slot);
    if (t) return t;
  }
  // 兼容旧调用：0..16 当槽位，映射到 ck.r[] 的建筑类型
  if (n >= 0 && n < BUILDING_SLOTS.length) return BUILDING_SLOTS[n];
  return 0;
}

/** xcountrybuild <slot> <type> true（bi.java:12681/18223） */
export function buildNationBuilding(player, id, level = 1, { slot = null } = {}) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  if (!canManageBuildings(n, player.id)) return { ok: false, reason: 'no_permission' };
  const type = resolveBuildingType(id, slot);
  const bid = String(type);
  if (!type) return { ok: false, reason: 'bad_building' };
  if (n.buildings[bid]) return upgradeNationBuilding(player, type);
  const def = nationBuildingDef(bid);
  const lv = Math.max(1, Math.min(def.maxLevel, Math.trunc(Number(level) || 1)));
  const cost = def.baseCost * lv;
  if (n.treasury < cost) return { ok: false, reason: 'not_enough_treasury', cost, treasury: n.treasury };
  n.treasury -= cost;
  recordTreasury(n, { delta: -cost, reason: 'nation_build', actor: player.id, ref: bid });
  n.buildings[bid] = { id: bid, slot: buildingSlotOfType(type), level: lv, key: def.key, name: def.name, updatedAt: Date.now() };
  liveops.audit({ actor: String(player.id), action: 'nation_build', pid: player.id, detail: { nationId: n.id, building: bid, level: lv, cost } });
  liveops.save();
  return { ok: true, building: { ...n.buildings[bid] }, cost, buildings: nationBuildings(n) };
}

/** xcountryupgrade <slot> true（bi.java:12709/18327） */
export function upgradeNationBuilding(player, id, { slot = null } = {}) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  if (!canManageBuildings(n, player.id)) return { ok: false, reason: 'no_permission' };
  const type = resolveBuildingType(id, slot);
  const bid = String(type);
  const b = n.buildings[bid];
  if (!b) return { ok: false, reason: 'not_built' };
  const def = nationBuildingDef(bid);
  const next = Math.max(1, Math.trunc(Number(b.level) || 0)) + 1;
  if (next > def.maxLevel) return { ok: false, reason: 'max_level', level: b.level, maxLevel: def.maxLevel };
  const cost = def.baseCost * next;
  if (n.treasury < cost) return { ok: false, reason: 'not_enough_treasury', cost, treasury: n.treasury };
  n.treasury -= cost;
  recordTreasury(n, { delta: -cost, reason: 'nation_upgrade', actor: player.id, ref: bid });
  b.level = next;
  b.updatedAt = Date.now();
  liveops.audit({ actor: String(player.id), action: 'nation_upgrade', pid: player.id, detail: { nationId: n.id, building: bid, level: next, cost } });
  liveops.save();
  return { ok: true, building: { ...b }, cost, buildings: nationBuildings(n) };
}

/** xcountrybuilingremove <slot>（bi.java:1382） */
export function removeNationBuilding(player, id, { slot = null } = {}) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  if (!canManageBuildings(n, player.id)) return { ok: false, reason: 'no_permission' };
  const type = resolveBuildingType(id, slot);
  const bid = String(type);
  const b = n.buildings[bid];
  if (!b) return { ok: false, reason: 'not_built' };
  const def = nationBuildingDef(bid);
  const refund = Math.max(0, Math.floor(def.baseCost * Math.max(0, Number(b.level) || 0) / 2));
  delete n.buildings[bid];
  n.treasury += refund;
  recordTreasury(n, { delta: refund, reason: 'nation_building_remove', actor: player.id, ref: bid });
  liveops.audit({ actor: String(player.id), action: 'nation_building_remove', pid: player.id, detail: { nationId: n.id, building: bid, refund } });
  liveops.save();
  return { ok: true, removed: bid, refund, buildings: nationBuildings(n) };
}

// ── 国家邀请（ce type41 / xcountryacceptinvite / xcountrykick）──
// 客户端只有「受邀加入国家」入口（av.d(963)，bi.java:16202/16441），
// 选中后 ce.f(inviter, target)，服务端把 ce type41 推给 target；
// target 客户端执行 bi.java:5401 → `xcountryacceptinvite <邀请者 pid>`。
const nationInvites = new Map();   // targetPid -> { inviterPid, nationId, at, sent }
const NATION_INVITE_TTL = 120_000;

// ── 国家贡献（xcontribute，bi.java:13345-13360）──────────────
// 客户端「国家 → 贡献」菜单列出 6 种资源（av.Z = money1/money2/money3/wood/rock/iron），
// 选中后预填 `xcontribute <资源名> <数量>`（bi.java:13357 + av.java:1635）。
// 兑换率证据（客户端字符串 1265 / zh 表 265）：
//   「每贡献 1 金币增加 1 点贡献 - 每贡献 20 银两增加…」→ 1 金=1 点、20 银=1 点；
//   铜按 1 银=100 铜折算（economy.EXCHANGE_RATES），即 2000 铜=1 点。
// 木材/石材/铁矿在玩家侧还没有库存模型，明确返回 unsupported_resource，不猜数值。
export const CONTRIBUTE_RATES = { money1: 1, money2: 20, money3: 2000 };

export function contribute(player, kind, amount) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  syncNation(n);
  const key = String(kind || '');
  if (key === 'wood' || key === 'rock' || key === 'iron') {
    return { ok: false, reason: 'unsupported_resource', kind: key };
  }
  const rate = CONTRIBUTE_RATES[key];
  if (!rate) return { ok: false, reason: 'bad_kind', kind: key };
  const units = Math.max(0, Math.trunc(Number(amount) || 0));
  const points = Math.floor(units / rate);
  if (!points) return { ok: false, reason: 'bad_amount', need: rate };
  const spent = points * rate;
  const cur = moneyOf(player);
  if (key === 'money1') {
    const pay = spendGold(player, spent, {
      reason: 'nation_contribute',
      ref: `nation_contribute:${n.id}:${String(player.id)}:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`,
    });
    if (!pay.ok) return { ok: false, reason: pay.reason || 'insufficient_gold', balance: cur };
    n.treasury += spent;
    recordTreasury(n, { delta: spent, reason: 'nation_contribute', actor: String(player.id), ref: `contribute:${n.id}` });
  } else if (key === 'money2') {
    if (cur.silver < spent) return { ok: false, reason: 'insufficient_silver', balance: cur };
    player.silver = cur.silver - spent;
    n.silver += spent;
  } else {
    if (cur.copper < spent) return { ok: false, reason: 'insufficient_copper', balance: cur };
    player.copper = cur.copper - spent;
    n.copper += spent;
  }
  addStats(player, { nationContrib: points });
  liveops.audit({
    actor: String(player.id), action: 'nation_contribute', pid: player.id,
    detail: { nationId: n.id, kind: key, spent, points },
  });
  liveops.save();
  return {
    ok: true, nationId: n.id, kind: key, spent, points,
    contribution: Number(player.stats?.nationContrib) || 0,
    treasury: n.treasury, silver: n.silver, copper: n.copper,
    gold: goldOf(player), balance: moneyOf(player),
  };
}

export function inviteNation(player, targetPid) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  const rank = nationRankOf(n, player.id);
  if (rank !== 'leader' && rank !== 'officer') return { ok: false, reason: 'no_permission' };
  const id = String(targetPid || '');
  if (!id || id === String(player.id)) return { ok: false, reason: 'bad_target' };
  if (n.members.map(String).includes(id)) return { ok: false, reason: 'already_member' };
  nationInvites.set(id, { inviterPid: String(player.id), nationId: n.id, at: Date.now(), sent: false });
  // ★ 客户端「请求列表」窗口（bi.java:5407 q()）在本包里没有调用点（死代码），
  //   收到 ce type41 不会有任何可见 UI；所以同时用已验证的聊天通道告诉玩家
  //   怎么接受（聊天里输入客户端自己的命令 xcountryacceptinvite <邀请者pid>）。
  announce([id], `国家「${n.name}」邀请你加入，聊天输入 xi ${player.id} 接受`, '国家');
  return { ok: true, targetPid: id, nationId: n.id, inviterPid: String(player.id) };
}

/** 心跳命令块用：只返回尚未下发过的一条（避免重复触发客户端接受）。 */
export function pendingNationInvites(pid) {
  const id = String(pid || '');
  const inv = nationInvites.get(id);
  if (!inv) return [];
  if (Date.now() - inv.at > NATION_INVITE_TTL) { nationInvites.delete(id); return []; }
  if (inv.sent) return [];
  inv.sent = true;
  return [inv];
}

export function acceptNationInvite(player, inviterPid) {
  const id = String(player?.id || '');
  const inv = nationInvites.get(id);
  if (!inv || String(inv.inviterPid) !== String(inviterPid)) {
    return { ok: false, reason: 'no_invite' };
  }
  const n = liveops.state.nations[String(inv.nationId)];
  if (!n) { nationInvites.delete(id); return { ok: false, reason: 'not_found' }; }
  nationInvites.delete(id);
  if (player.nationId && String(player.nationId) !== String(n.id)) {
    return { ok: false, reason: 'already_in_nation' };
  }
  if (!n.members.map(String).includes(id)) n.members.push(id);
  n.memberRanks ||= {};
  if (!n.memberRanks[id]) n.memberRanks[id] = 'member';
  player.nationId = n.id;
  liveops.audit({ actor: id, action: 'nation_invite_accept', pid: id, detail: { nationId: n.id, inviter: String(inviterPid) } });
  liveops.save();
  announce([id], `已加入国家「${n.name}」`, '国家');
  announce([inviterPid], `${player.name ?? '玩家'} 已接受邀请，加入国家「${n.name}」`, '国家');
  return { ok: true, nation: n };
}

export function kickNationMember(player, targetPid, { targetPlayer = null } = {}) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  const rank = nationRankOf(n, player.id);
  if (rank !== 'leader' && rank !== 'officer') return { ok: false, reason: 'no_permission' };
  const id = String(targetPid || '');
  if (!id) return { ok: false, reason: 'bad_target' };
  if (String(n.leaderPid) === id) return { ok: false, reason: 'cannot_kick_leader' };
  if (!n.members.map(String).includes(id)) return { ok: false, reason: 'not_member' };
  n.members = n.members.filter(x => String(x) !== id);
  if (n.memberRanks) delete n.memberRanks[id];
  if (targetPlayer && String(targetPlayer.nationId) === String(n.id)) targetPlayer.nationId = null;
  liveops.audit({ actor: String(player.id), action: 'nation_kick', pid: id, detail: { nationId: n.id } });
  liveops.save();
  return { ok: true, nationId: n.id, kicked: id, members: [...n.members] };
}

export function applyNation(player, nationId) {
  const n = liveops.state.nations[String(nationId)];
  if (!n) return { ok: false, reason: 'not_found' };
  if (player.nationId && player.nationId !== n.id) return { ok: false, reason: 'already_in_nation' };
  n.applicants ||= [];
  if (!n.applicants.includes(String(player.id))) n.applicants.push(String(player.id));
  liveops.save();
  return { ok: true, pending: true, nationId: n.id };
}

export function approveNation(player, nationId, targetPid, { targetPlayer = null } = {}) {
  const n = liveops.state.nations[String(nationId)];
  if (!n) return { ok: false, reason: 'not_found' };
  const rank = n.memberRanks?.[String(player.id)] || (String(n.leaderPid) === String(player.id) ? 'leader' : null);
  if (rank !== 'leader' && rank !== 'officer') return { ok: false, reason: 'no_permission' };
  const id = String(targetPid);
  if (!(n.applicants || []).includes(id)) return { ok: false, reason: 'no_application' };
  n.applicants = n.applicants.filter(x => x !== id);
  if (!n.members.includes(id)) n.members.push(id);
  n.memberRanks ||= {};
  n.memberRanks[id] = 'member';
  // ★ 通过申请后必须把新国家 id 写回**申请人**的角色对象：
  //   客户端 r=85「批准申请」只发 `xcountryaccept <pid>`（bi.java:17896-17905），
  //   服务端若不回写，申请人仍是 nationId=null，r=83/85 会当成「无国家」。
  if (targetPlayer && typeof targetPlayer === 'object') targetPlayer.nationId = n.id;
  liveops.save();
  return { ok: true, nation: n, targetPid: id };
}

export function joinNation(player, nationId, { force = false } = {}) {
  const n = liveops.state.nations[String(nationId)] || nationByNumId(nationId);
  if (!n) return { ok: false, reason: 'not_found' };
  if (player.nationId && player.nationId !== n.id) return { ok: false, reason: 'already_in_nation' };
  if (n.joinMode === 'approval' && !force) return applyNation(player, n.id);
  if (!n.members.includes(String(player.id))) n.members.push(String(player.id));
  n.memberRanks ||= {};
  if (!n.memberRanks[String(player.id)]) n.memberRanks[String(player.id)] = 'member';
  player.nationId = n.id;
  liveops.save();
  return { ok: true, nation: n };
}

export function leaveNation(player) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  n.members = n.members.filter(x => String(x) !== String(player.id));
  if (n.memberRanks) delete n.memberRanks[String(player.id)];
  if (String(n.leaderPid) === String(player.id)) {
    const next = n.members[0] ?? null;
    n.leaderPid = next;
    if (next && n.memberRanks) n.memberRanks[String(next)] = 'leader';
  }
  player.nationId = null;
  liveops.save();
  return { ok: true, nationId: n.id };
}
