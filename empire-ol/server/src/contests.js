// 比武大会 / 竞技赛事（r=47 列表、xapplymatch 报名、r=48 赛况直播）
//
// 客户端证据：
//   bi.java:8052      case 47 → ai.j(byte[], Vector)：aq 行，空列表弹
//                     "There are currently no contest"
//   ai.java:2468      aq 行字段（顺序见下）
//   b.java:190-260    详情页：报名费 g/h/i（金/银/铜）、奖项 j..o、
//                     报名人数 q、在线人数 p、报名截止 d；
//                     奖项文案「1st place 40% of the total registration fee」
//                     「Second received 20% of the entry fee」
//   bi.java:8997-9001 "Will participate in resorting to violence" → 窗口 200
//   bi.java:11681     窗口 200 确认 → `xapplymatch <aq.a>`
//   bi.java:9003      "Watch resorting to violence will be fighting"
//                     → ai.s(aq.a) = `r=48&pid=&match=<aq.a>`（赛事 id，不是比赛 id）
//   ai.java:2433      r=48 解析：[48][i16 status][u8 轮次][u8 n]
//                     + n×(i32 比赛id, UTF 左方名, i32 右方 id, UTF 右方名)
//   bh.java:21-46     赛况窗口：轮次 + 「左方  Against  右方」，选中行回传比赛 id
//   bi.java:8960-8976 选中行 → 窗口 202 → r=35&tid=<比赛 id>
//
// 数据模型（liveops.state.contests，跨进程 JSON/PG 落盘）：
//   { id, name, mode(0 单人/1 团队), levelMax, maxApplicants, fee{gold,silver,copper},
//     awards{first,second,join:{name,count}}, slotStart, applyDeadline, startAt, endsAt,
//     status:'open'|'running'|'done', applicants:[{pid,name,level,points,at}],
//     matches:[{id,a:{pid,name},b:{pid,name},winner}], settledAt, payouts[] }
//
// 赛制说明（客户端不可证据化的部分）：
//   客户端只定义「报名费 / 报名截止 / 1st 40% · 2nd 20% / 参与奖」，
//   没有发任何「对阵表 / 胜负上报」协议。原服赛程由服务端自行生成，
//   这里按报名顺序两两配对、按（等级,竞技积分,报名先后）定胜负，属服务端自有规则。

import * as economy from './economy.js';
import * as items from './items.js';
import { liveops } from './liveopsStore.js';

const SLOT_MS = 60 * 60 * 1000;          // 每小时一场
const CLOSE_AFTER_MS = 45 * 60 * 1000;   // :45 截止报名
const RUN_MS = 30 * 60 * 1000;           // :45→:15 进行中
const KEEP_MS = 2 * 60 * 60 * 1000;      // 结束后保留 2 小时

// 赛事档位：客户端把等级限制显示成 `e-10 … e`（b.java:183），
// 所以每个档位的 e 就是该场等级上限；10 级一档覆盖 1..100。
// 报名费/奖项结构遵循 aq 字段（金额与物品由服务端排期决定）。
const CONTEST_SCHEMA = 2;               // 排期/档位结构变更时递增
const BRACKETS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const TEMPLATES = BRACKETS.map((cap, i) => ({
  key: i,
  name: `${cap} 级比武场`,
  mode: i >= 4 ? 1 : 0,                 // 50 级以上按团队赛
  levelMax: cap,
  maxApplicants: 64,
  fee: { gold: Math.max(1, Math.round(cap / 10)), silver: 0, copper: 0 },
  awards: {
    first: { name: '大还丹', count: 2 + i },
    second: { name: '凝神丹', count: 2 + i },
    join: { name: '金创药', count: 1 + Math.floor(i / 3) },
  },
}));

// handlers.js 持有唯一的 AccountStore 实例；这里注入，避免与 handlers 互相 import。
let playerStore = null;
export function setPlayerStore(store) {
  playerStore = store && typeof store.findPlayer === 'function' ? store : null;
}
function findPlayer(id) {
  if (!playerStore) return null;
  try { return playerStore.findPlayer(String(id)) || null; } catch { return null; }
}
function updatePlayer(id, patch) {
  if (!playerStore) return;
  try { playerStore.updatePlayer(String(id), patch); } catch { /* 忽略 */ }
}

function box() {
  if (!liveops.state.contests || typeof liveops.state.contests !== 'object') {
    liveops.state.contests = {};
  }
  return liveops.state.contests;
}

function seq() {
  if (!Number.isFinite(Number(liveops.state.contestMatchSeq))) {
    liveops.state.contestMatchSeq = 1_000_000_000;
  }
  liveops.state.contestMatchSeq = Number(liveops.state.contestMatchSeq) + 1;
  return liveops.state.contestMatchSeq;
}

/** 赛事 id：分钟序号 × 10 + 档位（i32 内，年 ~2300 前安全）。 */
function contestIdOf(slotStart, key) {
  return Math.floor(slotStart / 60000) * 10 + key;
}

function minLevelOf(rec) {
  return Math.max(1, Number(rec.levelMax) - 10);
}

function makeRec(slotStart, t) {
  return {
    id: contestIdOf(slotStart, t.key),
    schema: CONTEST_SCHEMA,
    key: t.key,
    name: t.name,
    mode: t.mode,
    levelMax: t.levelMax,
    maxApplicants: t.maxApplicants,
    fee: { ...t.fee },
    awards: JSON.parse(JSON.stringify(t.awards)),
    slotStart,
    applyDeadline: slotStart + CLOSE_AFTER_MS,
    startAt: slotStart + CLOSE_AFTER_MS,
    endsAt: slotStart + CLOSE_AFTER_MS + RUN_MS,
    status: 'open',
    applicants: [],
    matches: [],
    settledAt: 0,
    payouts: [],
  };
}

// ── 排期 ────────────────────────────────────────────────────────────
function ensureSlot(now) {
  const st = box();
  const base = Math.floor(now / SLOT_MS) * SLOT_MS;
  for (const slot of [base - SLOT_MS, base, base + SLOT_MS]) {
    for (const t of TEMPLATES) {
      const id = contestIdOf(slot, t.key);
      if (!st[id]) {
        st[id] = makeRec(slot, t);
        continue;
      }
      // 旧版本落盘的赛事（档位/奖项结构不同）：没人报名就原地升级，
      // 已有人报名则保留到结束，避免吞掉玩家报名费。
      const prev = st[id];
      if (prev.schema !== CONTEST_SCHEMA && prev.status === 'open' && !(prev.applicants || []).length) {
        st[id] = makeRec(slot, t);
      }
    }
  }
  for (const rec of Object.values(st)) settleRec(rec, now);
  // 只保留「未结束」和最近 2 小时的记录，避免状态无限增长
  for (const [id, rec] of Object.entries(st)) {
    if (rec.status === 'done' && rec.settledAt && rec.settledAt + KEEP_MS < now) delete st[id];
  }
  return st;
}

/** 显式补排期（供 r=47 / xapplymatch / r=48 共用）。 */
export function refresh(now = Date.now()) {
  return ensureSlot(now);
}

export function get(id, now = Date.now()) {
  ensureSlot(now);
  return box()[Number(id)] || null;
}

// ── 结算 ────────────────────────────────────────────────────────────
function byRank(a, b) {
  return (Number(b.level) || 1) - (Number(a.level) || 1)
    || (Number(b.points) || 0) - (Number(a.points) || 0)
    || (Number(a.at) || 0) - (Number(b.at) || 0);
}

function persistMoney(pid) {
  const p = findPlayer(pid);
  if (!p) return;
  updatePlayer(String(pid), {
    gold: economy.goldOf(p),
    goldLedger: p.goldLedger,
    silver: Math.max(0, Math.trunc(Number(p.silver) || 0)),
    copper: Math.max(0, Math.trunc(Number(p.copper) || 0)),
  });
}

function refundApplicants(rec, reason) {
  for (const a of rec.applicants) {
    const p = findPlayer(a.pid);
    if (!p) continue;
    economy.recordMoney(p, {
      gold: Number(rec.fee.gold) || 0,
      silver: Number(rec.fee.silver) || 0,
      copper: Number(rec.fee.copper) || 0,
    }, { reason, ref: `contest:${rec.id}:refund:${a.pid}` });
    persistMoney(a.pid);
  }
}

function findDefByName(name) {
  const want = String(name || '').trim();
  if (!want) return null;
  return items.catalogAll().find(d => String(d.name || '').trim() === want) || null;
}

function grantAward(pid, gold, award, reason, ref) {
  const p = findPlayer(pid);
  if (!p) return { pid: String(pid), gold: 0, items: [], missing: [] };
  const out = { pid: String(p.id), gold: 0, items: [], missing: [] };
  if (gold > 0) {
    // ★ 奖金走 recordMoney（不占每日收入上限）：奖项金额由报名费池决定，
    //   是玩家自己的报名费返还，不是打怪掉落。
    economy.recordMoney(p, { gold }, { reason, ref });
    out.gold = gold;
  }
  if (award && award.name && Number(award.count) > 0) {
    const def = findDefByName(award.name);
    if (def) {
      items.addItem(p, def.id, Number(award.count) || 1);
      out.items.push({ defId: def.id, name: def.name, count: Number(award.count) || 1 });
    } else {
      // 内容库里没有同名物品：不臆造 id，只记录缺失，便于后续补内容。
      out.missing.push({ name: award.name, count: Number(award.count) || 1 });
    }
  }
  updatePlayer(String(p.id), {
    gold: economy.goldOf(p),
    goldLedger: p.goldLedger,
    bag: p.bag,
  });
  return out;
}

function settleRec(rec, now) {
  if (rec.status === 'open' && now >= rec.applyDeadline) {
    if (rec.applicants.length >= 2) {
      rec.status = 'running';
      rec.matches = [];
      const list = rec.applicants;
      for (let i = 0; i + 1 < list.length; i += 2) {
        const a = list[i];
        const b = list[i + 1];
        const winner = byRank(a, b) <= 0 ? a : b;
        rec.matches.push({
          id: seq(),
          a: { pid: String(a.pid), name: a.name },
          b: { pid: String(b.pid), name: b.name },
          winner: String(winner.pid),
        });
      }
    } else {
      rec.status = 'done';
      rec.settledAt = now;
      refundApplicants(rec, 'contest_cancel_refund');
      rec.payouts = rec.applicants.map(a => ({
        pid: String(a.pid), gold: Number(rec.fee.gold) || 0,
        items: [], refund: true,
      }));
      liveops.audit({
        actor: 'system', action: 'contest_cancel', pid: null,
        detail: { contestId: rec.id, applicants: rec.applicants.length },
      });
    }
  }
  if (rec.status === 'running' && now >= rec.endsAt) {
    rec.status = 'done';
    rec.settledAt = now;
    const ranked = [...rec.applicants].sort(byRank);
    const entryGold = (Number(rec.fee.gold) || 0)
      + (Number(rec.fee.silver) || 0) / 10
      + (Number(rec.fee.copper) || 0) / 1000;
    const pool = Math.max(0, Math.floor(entryGold * ranked.length));
    // 客户端文案：冠军 40%、亚军 20%（b.java:214-220）
    const firstGold = Math.floor(pool * 0.4);
    const secondGold = Math.floor(pool * 0.2);
    rec.payouts = [];
    ranked.forEach((a, i) => {
      const award = i === 0 ? rec.awards.first : (i === 1 ? rec.awards.second : null);
      const gold = i === 0 ? firstGold : (i === 1 ? secondGold : 0);
      rec.payouts.push({
        ...grantAward(a.pid, gold, award, 'contest_award', `contest:${rec.id}:award:${a.pid}`),
        place: i + 1,
      });
      // 参与奖：所有报名者（含冠亚军）都有
      const join = rec.awards.join;
      if (join && join.name && Number(join.count) > 0) {
        const extra = grantAward(a.pid, 0, join, 'contest_join_award', `contest:${rec.id}:join:${a.pid}`);
        const row = rec.payouts[rec.payouts.length - 1];
        row.items.push(...extra.items);
        row.missing.push(...extra.missing);
      }
    });
    liveops.audit({
      actor: 'system', action: 'contest_settle', pid: null,
      detail: { contestId: rec.id, applicants: ranked.length, pool, firstGold, secondGold },
    });
  }
}

// ── r=47：赛事列表（aq 行，字段顺序按 ai.java:2468）─────────────────
function hhmm(ts) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function listRows(now = Date.now()) {
  const st = ensureSlot(now);
  return Object.values(st)
    .filter(rec => rec.status !== 'done')
    .sort((a, b) => a.slotStart - b.slotStart || a.key - b.key)
    .map(rec => {
      const n = Math.min(255, rec.applicants.length);
      return {
        a: rec.id,
        b: rec.mode,
        c: hhmm(rec.startAt),
        e: rec.levelMax,
        f: rec.maxApplicants,
        g: rec.fee.gold,
        h: rec.fee.silver,
        i: rec.fee.copper,
        j: rec.awards.first.name,
        k: rec.awards.first.count,
        l: rec.awards.second.name,
        m: rec.awards.second.count,
        n: rec.awards.join.name,
        o: rec.awards.join.count,
        p: n,
        d: hhmm(rec.applyDeadline),
        q: rec.applicants.length,
      };
    });
}

// ── r=48：赛况（轮次 + 对阵）────────────────────────────────────────
export function coverage(contestId, now = Date.now()) {
  const rec = get(contestId, now);
  if (!rec) return null;
  return {
    contestId: rec.id,
    status: rec.status,
    round: 1,
    pairs: (rec.matches || []).map(m => ({
      a: m.id,
      b: m.a.name,
      c: Number(m.b.pid) || 0,
      d: m.b.name,
    })),
  };
}

/** r=35 观战：比赛 id → 赛事记录。 */
export function matchById(matchId, now = Date.now()) {
  ensureSlot(now);
  for (const rec of Object.values(box())) {
    const m = (rec.matches || []).find(x => Number(x.id) === Number(matchId));
    if (m) return { contest: rec, match: m };
  }
  return null;
}

// ── 报名 ────────────────────────────────────────────────────────────
export function apply(player, contestId, { now = Date.now() } = {}) {
  if (!player || typeof player !== 'object') return { ok: false, reason: 'no_player' };
  const rec = get(contestId, now);
  if (!rec) return { ok: false, reason: 'unknown_contest' };
  if (rec.status !== 'open') return { ok: false, reason: rec.status === 'running' ? 'closed' : 'finished' };
  if (now >= rec.applyDeadline) return { ok: false, reason: 'deadline_passed' };
  const key = String(player.id);
  if (rec.applicants.some(a => String(a.pid) === key)) {
    return { ok: false, reason: 'already_applied', contestId: rec.id };
  }
  if (rec.applicants.length >= rec.maxApplicants) {
    return { ok: false, reason: 'applicants_full', contestId: rec.id };
  }
  const lv = Number(player.level) || 1;
  const lo = minLevelOf(rec);
  if (lv < lo || lv > Number(rec.levelMax)) {
    return { ok: false, reason: 'level_restricted', minLevel: lo, maxLevel: rec.levelMax };
  }
  const res = economy.recordMoney(player, {
    gold: -(Number(rec.fee.gold) || 0),
    silver: -(Number(rec.fee.silver) || 0),
    copper: -(Number(rec.fee.copper) || 0),
  }, { reason: 'contest_entry', ref: `contest:${rec.id}:entry:${key}` });
  if (!res.ok) return { ok: false, reason: res.reason || 'insufficient', balance: res.balance };
  rec.applicants.push({
    pid: key,
    name: String(player.name || ''),
    level: lv,
    points: Number(player.arenaPoints) || 0,
    at: now,
  });
  liveops.audit({
    actor: key, action: 'contest_apply', pid: key,
    detail: { contestId: rec.id, fee: rec.fee, applicants: rec.applicants.length },
  });
  liveops.save();
  return {
    ok: true,
    contestId: rec.id,
    applicants: rec.applicants.length,
    fee: { ...rec.fee },
    balance: res.balance,
  };
}

/** 测试/运维：清空赛事状态（不影响玩家钱包）。 */
export function clearAll() {
  liveops.state.contests = {};
  liveops.state.contestMatchSeq = 1_000_000_000;
}