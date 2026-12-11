// 金币账本：所有金币增减都必须经过这里，便于对账/回滚/风控。
//
// 当前是「角色对象上的 gold + goldLedger 数组」：
//   - gold 仍是原协议的字段，客户端不用改；
//   - goldLedger 是服务端审计/幂等用的明细，随角色 JSONB 持久化。
// 企业级应换成独立双录账本表（account_id / delta / balance / reason / ref）。
let seq = 0;
const MAX_LEDGER = 500;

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
  return entry;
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
