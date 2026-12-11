// 好友 / 公会 / 国家：最小数据模型。
//
// 玩家字段：friends:[pid], guildId, nationId
// 全局集合：liveops.state.guilds / nations
// 好友先做「直接添加/删除」（原版申请/审批流程未逆向完整）。
import { liveops } from './liveopsStore.js';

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
  if (g.members.length >= 100) return { ok: false, reason: 'guild_full' };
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
  if (!g.members.includes(String(player.id))) {
    if (g.members.length >= 100) return { ok: false, reason: 'guild_full' };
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

export function listNations() {
  return Object.values(liveops.state.nations);
}

export function nationOf(player) {
  return player.nationId ? liveops.state.nations[player.nationId] || null : null;
}

export function createNation(player, name, { joinMode = 'open', taxRate = 0 } = {}) {
  const n = String(name || '').trim().slice(0, 24);
  if (!n) return { ok: false, reason: 'bad_name' };
  if (player.nationId) return { ok: false, reason: 'already_in_nation' };
  if (Object.values(liveops.state.nations).some(x => x.name === n)) return { ok: false, reason: 'name_taken' };
  const nation = {
    id: nextNationId(), name: n, leaderPid: String(player.id),
    members: [String(player.id)],
    officers: [],
    memberRanks: { [String(player.id)]: 'leader' },
    joinMode: joinMode === 'approval' ? 'approval' : 'open',
    applicants: [],
    taxRate: Math.max(0, Math.min(0.5, Number(taxRate) || 0)),
    createdAt: Date.now(),
  };
  liveops.state.nations[nation.id] = nation;
  player.nationId = nation.id;
  liveops.audit({ actor: String(player.id), action: 'nation_create', pid: player.id, detail: { nationId: nation.id, name: n } });
  liveops.save();
  return { ok: true, nation };
}

export function setNationTax(player, rate) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  if (String(n.leaderPid) !== String(player.id)) return { ok: false, reason: 'not_leader' };
  n.taxRate = Math.max(0, Math.min(0.5, Number(rate) || 0));
  liveops.save();
  return { ok: true, taxRate: n.taxRate };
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

export function approveNation(player, nationId, targetPid) {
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
  liveops.save();
  return { ok: true, nation: n };
}

export function joinNation(player, nationId, { force = false } = {}) {
  const n = liveops.state.nations[String(nationId)];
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
