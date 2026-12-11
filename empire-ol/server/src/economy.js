// 金币账本：所有金币增减都必须经过这里，便于对账/回滚/风控。
//
// 当前是「角色对象上的 gold + goldLedger 数组」：
//   - gold 仍是原协议的字段，客户端不用改；
//   - goldLedger 是服务端审计/幂等用的明细，随角色 JSONB 持久化。
// 企业级应换成独立双录账本表（account_id / delta / balance / reason / ref）。
let seq = 0;
let MAX_LEDGER = Number(process.env.EMPIRE_LEDGER_MAX) > 0 ? Number(process.env.EMPIRE_LEDGER_MAX) : 2000;

function dayKey(at = Date.now()) {
  const d = new Date(at);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** 每日收支统计（用于限额/风控展示）。 */
export function dailyOf(player = {}, at = Date.now()) {
  const day = dayKey(at);
  if (!player.economyDaily || player.economyDaily.day !== day) {
    player.economyDaily = { day, earned: 0, spent: 0 };
  }
  return player.economyDaily;
}

export function dailyLimit() {
  const n = Number(process.env.EMPIRE_DAILY_GOLD_GAIN);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

function nextId() {
  seq = (seq + 1) % 1_000_000;
  return `gl_${Date.now().toString(36)}_${seq.toString(36)}`;
}

export function goldOf(player = {}) {
  const n = Math.floor(Number(player.gold) || 0);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

export function ledgerOf(player = {}) {
  if (!Array.isArray(player.goldLedger)) player.goldLedger = [];
  return player.goldLedger;
}

export function findLedgerByRef(player = {}, ref) {
  if (ref == null) return null;
  return ledgerOf(player).find(e => e && e.ref === String(ref)) || null;
}

/**
 * 记一笔金币变动（正=收入，负=支出）。
 * ref 相同则幂等：返回已有记录，不重复加减。
 * @returns {null | {id, at, delta, balance, reason, ref}}
 */
export function recordGold(player, delta, { reason = '', ref = null, meta = null, at = Date.now() } = {}) {
  if (!player || typeof player !== 'object') return null;
  const amount = Math.trunc(Number(delta) || 0);
  if (!amount) return null;
  if (ref != null) {
    const existing = findLedgerByRef(player, ref);
    if (existing) return existing;
  }
  const current = goldOf(player);
  const next = current + amount;
  if (next < 0) return null;
  player.gold = next;
  const entry = {
    id: nextId(), at, delta: amount, balance: next,
    reason: String(reason || ''), ref: ref == null ? null : String(ref), meta,
  };
  const ledger = ledgerOf(player);
  ledger.push(entry);
  if (ledger.length > MAX_LEDGER) ledger.splice(0, ledger.length - MAX_LEDGER);

  // 每日收支 + 大额/超限风控标记（不阻断，先留痕）。
  const daily = dailyOf(player, at);
  if (amount > 0) daily.earned += amount; else daily.spent += -amount;
  const cap = dailyLimit();
  if (amount > 0 && cap && daily.earned > cap) {
    if (!Array.isArray(player.goldRisk)) player.goldRisk = [];
    player.goldRisk.push({
      at, delta: amount, reason, ref: ref == null ? null : String(ref),
      dailyEarned: daily.earned, cap,
    });
    if (player.goldRisk.length > 50) player.goldRisk.splice(0, player.goldRisk.length - 50);
  }
  if (Math.abs(amount) >= 50000) {
    if (!Array.isArray(player.goldRisk)) player.goldRisk = [];
    player.goldRisk.push({ at, delta: amount, reason, ref: ref == null ? null : String(ref), big: true });
    if (player.goldRisk.length > 50) player.goldRisk.splice(0, player.goldRisk.length - 50);
  }
  return entry;
}

/** 对账/风控摘要。 */
export function economySummary(player = {}) {
  const ledger = ledgerOf(player);
  const income = ledger.filter(e => Number(e.delta) > 0).reduce((n, e) => n + Number(e.delta), 0);
  const expense = ledger.filter(e => Number(e.delta) < 0).reduce((n, e) => n - Number(e.delta), 0);
  return {
    gold: goldOf(player),
    ledgerSize: ledger.length,
    ledgerLimit: MAX_LEDGER,
    income, expense,
    daily: dailyOf(player),
    dailyLimit: dailyLimit(),
    risk: (player.goldRisk || []).slice(-20),
  };
}

export function grantGold(player, amount, opts = {}) {
  const n = Math.max(0, Math.trunc(Number(amount) || 0));
  if (!n) return null;
  return recordGold(player, n, opts);
}

/** @returns {{ok:boolean, entry?:object, reason?:string, balance:number}} */
export function spendGold(player, amount, opts = {}) {
  const n = Math.max(0, Math.trunc(Number(amount) || 0));
  if (!n) return { ok: true, entry: null, balance: goldOf(player) };
  if (goldOf(player) < n) return { ok: false, reason: 'insufficient_gold', balance: goldOf(player) };
  const entry = recordGold(player, -n, opts);
  if (!entry) return { ok: false, reason: 'ledger_failed', balance: goldOf(player) };
  return { ok: true, entry, balance: goldOf(player) };
}

/**
 * 玩家之间转账（拍卖/交易/邮件附件用）。
 * 失败不会改任何一方。
 */
export function transferGold(from, to, amount, opts = {}) {
  const n = Math.max(0, Math.trunc(Number(amount) || 0));
  if (!from || !to || !n) return { ok: false, reason: 'bad_args' };
  if (goldOf(from) < n) return { ok: false, reason: 'insufficient_gold' };
  const outRef = opts.ref ? `${opts.ref}:out` : null;
  const inRef = opts.ref ? `${opts.ref}:in` : null;
  const out = spendGold(from, n, { reason: opts.reason || 'transfer_out', ref: outRef });
  if (!out.ok) return out;
  const inn = grantGold(to, n, { reason: opts.reason || 'transfer_in', ref: inRef });
  if (!inn) {
    // 理论上不会发生；回滚支出
    grantGold(from, n, { reason: 'transfer_refund', ref: opts.ref ? `${opts.ref}:refund` : null });
    return { ok: false, reason: 'grant_failed' };
  }
  return { ok: true, out: out.entry, in: inn, balance: goldOf(from) };
}

export function ledgerTail(player = {}, limit = 50) {
  return ledgerOf(player).slice(-Math.max(0, Math.min(200, Number(limit) || 50)));
}
