// 竞技场：最小匹配队列 + 排行榜。
//
// 当前匹配是「等级差 ≤ 5、先到先配」；真正的赛季/分段/机器人后续再加。
// 队列是单进程内存；多实例需要 Redis ZSET。
import { liveops } from './liveopsStore.js';
const queue = new Map();   // pid(String) -> { pid, level, rating, at }

export function enqueue(pid, level = 1, rating = 0) {
  const key = String(pid);
  queue.set(key, {
    pid: key, level: Number(level) || 1,
    rating: Number(rating) || 0, at: Date.now(),
  });
  return { ...queue.get(key) };
}

export function dequeue(pid) {
  queue.delete(String(pid));
}

export function queued(pid) {
  return queue.get(String(pid)) || null;
}

/**
 * 找对手并双方出队：先按等级差过滤，再选积分最接近的。
 * 排队超过 10 秒会逐步放宽等级限制（避免冷启动匹配不到）。
 */
export function tryMatch(pid, maxLevelGap = 5, maxRatingGap = 400) {
  const key0 = String(pid);
  const me = queue.get(key0);
  if (!me) return null;
  const waited = Date.now() - Number(me.at || 0);
  const levelGap = waited > 10_000 ? maxLevelGap + 5 : maxLevelGap;
  let best = null;
  let bestScore = Infinity;
  for (const [key, other] of queue) {
    if (key === key0) continue;
    const dLevel = Math.abs(Number(other.level) - Number(me.level));
    if (dLevel > levelGap) continue;
    const dRating = Math.abs(Number(other.rating) - Number(me.rating));
    if (dRating > maxRatingGap && waited < 20_000) continue;
    const score = dRating + dLevel * 20;
    if (score < bestScore) { bestScore = score; best = { key, other }; }
  }
  if (!best) return null;
  queue.delete(key0);
  queue.delete(best.key);
  return { me, opponent: { ...best.other } };
}

export function queueStats() {
  return { size: queue.size, pids: [...queue.keys()] };
}

// ── 防互刷：同一对玩家 24h 内重复交手，积分递减到 0 ──
const PAIR_WINDOW_MS = 24 * 60 * 60 * 1000;

function pairKey(a, b) {
  return [String(a), String(b)].sort().join(':');
}

export function pairFights(pidA, pidB, now = Date.now()) {
  const map = liveops.state.pvpPairs || (liveops.state.pvpPairs = {});
  const list = (map[pairKey(pidA, pidB)] || []).filter(t => now - Number(t) < PAIR_WINDOW_MS);
  map[pairKey(pidA, pidB)] = list;
  return list.length;
}

/** 记录一次交手；返回这一对所对应的积分倍率（1 / 0.5 / 0）。 */
export function notePair(pidA, pidB, now = Date.now()) {
  const map = liveops.state.pvpPairs || (liveops.state.pvpPairs = {});
  const key = pairKey(pidA, pidB);
  const list = (map[key] || []).filter(t => now - Number(t) < PAIR_WINDOW_MS);
  list.push(now);
  map[key] = list;
  liveops.save();
  if (list.length <= 2) return 1;
  if (list.length <= 4) return 0.5;
  return 0;
}

// ── 赛季 ──
export function season() {
  return liveops.state.season || null;
}

export function startSeason({ name = '', durationDays = 30, now = Date.now() } = {}) {
  const current = liveops.state.season;
  if (current) {
    liveops.state.seasonHistory ||= [];
    liveops.state.seasonHistory.push({ ...current, endedAt: now });
    if (liveops.state.seasonHistory.length > 12) liveops.state.seasonHistory.splice(0, liveops.state.seasonHistory.length - 12);
  }
  const id = `s_${now.toString(36)}`;
  liveops.state.season = {
    id, name: String(name || `赛季 ${id}`),
    startsAt: now, endsAt: now + Math.max(1, Number(durationDays) || 30) * 24 * 60 * 60 * 1000,
  };
  liveops.save();
  return liveops.state.season;
}

/** 排行榜：竞技场积分优先，其次等级/经验/金币。 */
export function rankRows(players = [], limit = 50) {
  return [...players]
    .sort((a, b) => (Number(b.arenaPoints || 0) - Number(a.arenaPoints || 0))
      || (Number(b.level || 1) - Number(a.level || 1))
      || (Number(b.exp || 0) - Number(a.exp || 0))
      || (Number(b.gold || 0) - Number(a.gold || 0)))
    .slice(0, Math.max(0, Math.min(200, Number(limit) || 50)))
    .map((p, i) => ({
      rank: i + 1,
      id: Number(p.id),
      name: p.name ?? '',
      level: Number(p.level ?? 1),
      exp: Number(p.exp ?? 0),
      gold: Number(p.gold ?? 0),
      arenaPoints: Number(p.arenaPoints ?? 0),
      guildId: p.guildId ?? null,
      nationId: p.nationId ?? null,
    }));
}

/** 可挑战的在线/同图玩家（简化：所有等级接近的角色）。 */
export function opponentsOf(players = [], pid, limit = 20) {
  const me = players.find(p => String(p.id) === String(pid));
  if (!me) return [];
  return players
    .filter(p => String(p.id) !== String(pid))
    .filter(p => Math.abs(Number(p.level ?? 1) - Number(me.level ?? 1)) <= 10)
    .slice(0, Math.max(0, Math.min(100, Number(limit) || 20)))
    .map(p => ({
      id: Number(p.id), name: p.name ?? '', level: Number(p.level ?? 1),
      hp: Number(p.hp ?? 100), atk: Number(p.atk ?? 10), def: Number(p.def ?? 5),
    }));
}
