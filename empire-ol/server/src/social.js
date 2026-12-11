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

export function createGuild(player, name) {
  const n = String(name || '').trim().slice(0, 24);
  if (!n) return { ok: false, reason: 'bad_name' };
  if (player.guildId) return { ok: false, reason: 'already_in_guild' };
  if (Object.values(liveops.state.guilds).some(g => g.name === n)) return { ok: false, reason: 'name_taken' };
  const guild = {
    id: nextGuildId(), name: n, leaderPid: String(player.id),
    members: [String(player.id)], createdAt: Date.now(),
  };
  liveops.state.guilds[guild.id] = guild;
  player.guildId = guild.id;
  liveops.audit({ actor: String(player.id), action: 'guild_create', pid: player.id, detail: { guildId: guild.id, name: n } });
  liveops.save();
  return { ok: true, guild };
}

export function joinGuild(player, guildId) {
  const g = liveops.state.guilds[String(guildId)];
  if (!g) return { ok: false, reason: 'not_found' };
  if (player.guildId && player.guildId !== g.id) return { ok: false, reason: 'already_in_guild' };
  if (!g.members.includes(String(player.id))) {
    if (g.members.length >= 100) return { ok: false, reason: 'guild_full' };
    g.members.push(String(player.id));
  }
  player.guildId = g.id;
  liveops.save();
  return { ok: true, guild: g };
}

export function leaveGuild(player) {
  const g = guildOf(player);
  if (!g) return { ok: false, reason: 'not_in_guild' };
  g.members = g.members.filter(x => String(x) !== String(player.id));
  if (String(g.leaderPid) === String(player.id)) g.leaderPid = g.members[0] ?? null;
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

export function createNation(player, name) {
  const n = String(name || '').trim().slice(0, 24);
  if (!n) return { ok: false, reason: 'bad_name' };
  if (player.nationId) return { ok: false, reason: 'already_in_nation' };
  if (Object.values(liveops.state.nations).some(x => x.name === n)) return { ok: false, reason: 'name_taken' };
  const nation = {
    id: nextNationId(), name: n, leaderPid: String(player.id),
    members: [String(player.id)], createdAt: Date.now(),
  };
  liveops.state.nations[nation.id] = nation;
  player.nationId = nation.id;
  liveops.audit({ actor: String(player.id), action: 'nation_create', pid: player.id, detail: { nationId: nation.id, name: n } });
  liveops.save();
  return { ok: true, nation };
}

export function joinNation(player, nationId) {
  const n = liveops.state.nations[String(nationId)];
  if (!n) return { ok: false, reason: 'not_found' };
  if (player.nationId && player.nationId !== n.id) return { ok: false, reason: 'already_in_nation' };
  if (!n.members.includes(String(player.id))) n.members.push(String(player.id));
  player.nationId = n.id;
  liveops.save();
  return { ok: true, nation: n };
}

export function leaveNation(player) {
  const n = nationOf(player);
  if (!n) return { ok: false, reason: 'not_in_nation' };
  n.members = n.members.filter(x => String(x) !== String(player.id));
  if (String(n.leaderPid) === String(player.id)) n.leaderPid = n.members[0] ?? null;
  player.nationId = null;
  liveops.save();
  return { ok: true, nationId: n.id };
}
