// 邮件：发信 / 附件 / 领取。
//
// 玩家数据里 mail: [{
//   id, fromPid, fromName, title, body, at, readAt, claimedAt,
//   items:[{defId,count}], gold
// }]
// 领取走 economy/gold 与 items，ref 幂等；附件领取后清空。
import * as items from './items.js';
import { grantGold, findLedgerByRef, goldOf } from './economy.js';

const DEFAULT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

let seq = 0;
function nextId() {
  seq = (seq + 1) % 1_000_000;
  return `mail_${Date.now().toString(36)}_${seq.toString(36)}`;
}

function box(player) {
  if (!Array.isArray(player.mail)) player.mail = [];
  return player.mail;
}

function ttlOf() {
  const n = Number(process.env.EMPIRE_MAIL_TTL_MS);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_TTL_MS;
}

export function isExpired(m, now = Date.now()) {
  return m?.expiresAt != null && Number(m.expiresAt) > 0 && now > Number(m.expiresAt);
}

/** 清掉过期邮件；返回清掉的条数。 */
export function purgeExpired(player, now = Date.now()) {
  const list = box(player);
  const before = list.length;
  player.mail = list.filter(m => !isExpired(m, now));
  return before - player.mail.length;
}

export function send(player, {
  fromPid = null, fromName = '', title = '', body = '',
  attachments = [], gold = 0, at = Date.now(), expiresInMs = null,
} = {}) {
  if (!player) return null;
  const list = box(player);
  const ttl = Number(expiresInMs) > 0 ? Number(expiresInMs) : ttlOf();
  const mail = {
    id: nextId(),
    fromPid: fromPid == null ? null : String(fromPid),
    fromName: String(fromName || '系统'),
    title: String(title || '').slice(0, 80),
    body: String(body || '').slice(0, 2000),
    at,
    expiresAt: ttl > 0 ? at + ttl : null,
    readAt: null,
    claimedAt: null,
    items: (Array.isArray(attachments) ? attachments : [])
      .map(x => ({ defId: Number(x.defId) || 0, count: Math.max(1, Number(x.count) || 1) }))
      .filter(x => x.defId > 0),
    gold: Math.max(0, Math.trunc(Number(gold) || 0)),
  };
  list.unshift(mail);
  if (list.length > 100) list.splice(100);
  return mail;
}

export function list(player, now = Date.now()) {
  purgeExpired(player, now);
  return box(player).map(m => ({
    id: m.id,
    from: m.fromName,
    title: m.title,
    body: m.body,
    at: m.at,
    expiresAt: m.expiresAt ?? null,
    read: !!m.readAt,
    claimed: !!m.claimedAt,
    hasAttachments: (m.items?.length || 0) > 0 || (Number(m.gold) || 0) > 0,
    items: m.items || [],
    gold: Number(m.gold) || 0,
  }));
}

export function read(player, id) {
  const m = box(player).find(x => String(x.id) === String(id));
  if (!m) return null;
  if (isExpired(m)) return null;
  if (!m.readAt) m.readAt = Date.now();
  return m;
}

/** 领取附件（金币 + 物品），幂等。 */
export function claim(player, id) {
  const m = box(player).find(x => String(x.id) === String(id));
  if (!m) return { ok: false, reason: 'not_found' };
  if (isExpired(m)) return { ok: false, reason: 'expired' };
  if (m.claimedAt) return { ok: true, alreadyClaimed: true, gold: 0, items: [] };

  const grantedItems = [];
  for (const it of m.items || []) {
    items.addItem(player, it.defId, it.count);
    grantedItems.push({ defId: it.defId, count: it.count });
  }
  let gold = 0;
  const amount = Number(m.gold) || 0;
  if (amount > 0 && !findLedgerByRef(player, `mail:${m.id}:gold`)) {
    grantGold(player, amount, { reason: 'mail_attachment', ref: `mail:${m.id}:gold` });
    gold = amount;
  }
  items.syncPlayerRows(player);
  m.claimedAt = Date.now();
  m.items = [];
  m.gold = 0;
  return { ok: true, gold, items: grantedItems, balance: goldOf(player) };
}

/** 一键领取所有未过期、未领取的附件。 */
export function claimAll(player) {
  const rows = [];
  let gold = 0;
  let count = 0;
  for (const m of [...box(player)]) {
    if (m.claimedAt || isExpired(m)) continue;
    if (!(m.items?.length || Number(m.gold) > 0)) continue;
    const r = claim(player, m.id);
    if (!r.ok) continue;
    count += 1;
    gold += Number(r.gold) || 0;
    rows.push(...(r.items || []));
  }
  return { ok: true, count, gold, items: rows, balance: goldOf(player) };
}

export function remove(player, id) {
  const list = box(player);
  const i = list.findIndex(x => String(x.id) === String(id));
  if (i < 0) return false;
  list.splice(i, 1);
  return true;
}

/** 映射到 r=47 mailListResponse 的字段。 */
export function toProtocolRow(m = {}) {
  // 协议里 id/时间都是 i32：id 取数字部分的稳定哈希，时间转秒。
  const numericId = (Number.parseInt(String(m.id).replace(/\D/g, ''), 10) || 0) % 2147483647;
  const claimed = m.claimed ?? !!m.claimedAt;
  return {
    a: numericId,
    b: claimed ? 1 : 0,
    c: m.title || '',
    d: m.fromName ?? m.from ?? '',
    e: 0, f: 0, g: 0, h: 0, i: 0,
    j: m.body || '', k: 0,
    l: m.body || '', m: 0,
    n: '', o: 0, p: claimed ? 1 : 0,
    q: Math.floor((Number(m.at) || 0) / 1000),
  };
}

export function protocolRows(player) {
  purgeExpired(player);
  return box(player).map(toProtocolRow);
}
