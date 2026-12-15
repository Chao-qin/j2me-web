// 玩家级统计：r=41 的 声望值 c(96) / 国家贡献度 c(95) / 胜利次数 c(98) / 杀敌次数 c(99)。
//
// 客户端证据：bi.a(bv) @ bi.java:16296-16316
//   a(96)=声望值（av.d(410)）、a(95)=国家贡献度、a(98)=胜利次数、a(99)=杀敌次数
//   （都读 bv.c(byte)）。
// 数据来源：战斗结算累计 wins/kills；国家宣战/国战结算累计 nationContrib；
//   任务领奖的 reward.rep / reward.contrib 分别累计 rep / nationContrib
//   （bp.java:1131-1143 把 az.ah 显示成「声望值+N」、az.ai 显示成「国家贡献度+N」）。
export const STAT_KEYS = ['kills', 'wins', 'nationContrib', 'rep'];

export function statsOf(player) {
  if (!player || typeof player !== 'object') {
    return { kills: 0, wins: 0, nationContrib: 0, rep: 0 };
  }
  const s = player.stats && typeof player.stats === 'object' ? player.stats : {};
  for (const k of STAT_KEYS) s[k] = Math.max(0, Math.trunc(Number(s[k]) || 0));
  player.stats = s;
  return s;
}

export function addStats(player, patch = {}) {
  if (!player) return null;
  const s = statsOf(player);
  for (const k of STAT_KEYS) {
    const v = Math.trunc(Number(patch[k]) || 0);
    if (v !== 0) s[k] = Math.max(0, s[k] + v);
  }
  return s;
}

/** 战斗结算：胜利 +1 胜场；PvE 击杀按怪物组成员数，PvP 击杀 1。 */
export function recordBattle(player, { victory = false, kills = 0, pvp = false } = {}) {
  if (!player || !victory) return statsOf(player);
  const n = pvp ? 1 : Math.max(0, Math.trunc(Number(kills) || 0));
  return addStats(player, { wins: 1, kills: n });
}