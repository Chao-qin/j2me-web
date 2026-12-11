// 竞技场：最小匹配队列 + 排行榜。
//
// 当前匹配是「等级差 ≤ 5、先到先配」；真正的赛季/分段/机器人后续再加。
// 队列是单进程内存；多实例需要 Redis ZSET。
const queue = new Map();   // pid(String) -> { pid, level, at }

export function enqueue(pid, level = 1) {
  const key = String(pid);
  queue.set(key, { pid: key, level: Number(level) || 1, at: Date.now() });
  return { ...queue.get(key) };
}

export function dequeue(pid) {
  queue.delete(String(pid));
}

export function queued(pid) {
  return queue.get(String(pid)) || null;
}

/** 找对手并双方出队；没有返回 null。 */
export function tryMatch(pid, maxLevelGap = 5) {
  const me = queue.get(String(pid));
  if (!me) return null;
  for (const [key, other] of queue) {
    if (key === String(pid)) continue;
    if (Math.abs(Number(other.level) - Number(me.level)) > maxLevelGap) continue;
    queue.delete(String(pid));
    queue.delete(key);
    return { me, opponent: { ...other } };
  }
  return null;
}

export function queueStats() {
  return { size: queue.size, pids: [...queue.keys()] };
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
