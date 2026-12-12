// GM / 客服：封禁、补发、回滚、工单、审计。
//
// 所有写操作先 snapshot，再执行，最后 liveops.audit。
// 这是最小运营后台；生产需要 RBAC、双人复核、操作审批流。
import { accounts } from './handlers.js';
import { liveops } from './liveopsStore.js';
import * as items from './items.js';
import * as mail from './mail.js';
import { grantGold, goldOf } from './economy.js';
import { presence } from './presence.js';

function nextSnapId() {
  return `snap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
function nextTicketId() {
  return `tk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function snapshotPlayer(pid, actor = 'gm') {
  const p = accounts.findPlayer(pid);
  if (!p) return null;
  const id = nextSnapId();
  const snap = { id, at: Date.now(), actor: String(actor), player: JSON.parse(JSON.stringify(p)) };
  const list = liveops.state.snapshots[String(pid)] || [];
  list.unshift(snap);
  if (list.length > 20) list.splice(20);
  liveops.state.snapshots[String(pid)] = list;
  liveops.save();
  return snap;
}

export function listSnapshots(pid) {
  return (liveops.state.snapshots[String(pid)] || []).map(s => ({
    id: s.id, at: s.at, actor: s.actor, name: s.player?.name, level: s.player?.level,
  }));
}

export function rollbackPlayer(pid, snapshotId, actor = 'gm') {
  const list = liveops.state.snapshots[String(pid)] || [];
  const snap = list.find(s => s.id === snapshotId) || list[0];
  if (!snap) return { ok: false, reason: 'no_snapshot' };
  const p = accounts.replacePlayer(pid, snap.player);
  if (!p) return { ok: false, reason: 'player_missing' };
  liveops.audit({ actor, action: 'rollback', pid, detail: { snapshotId: snap.id } });
  liveops.save();
  return { ok: true, snapshotId: snap.id, player: p };
}

export function setBanned(pid, banned, reason = '', actor = 'gm') {
  const p = accounts.findPlayer(pid);
  if (!p) return { ok: false, reason: 'player_missing' };
  const acc = accounts.findAccountByUid(p.uid);
  if (!acc) return { ok: false, reason: 'account_missing' };
  const un = Object.keys(accounts.state.accounts).find(k => accounts.state.accounts[k] === acc);
  const r = accounts.setBanned(un, banned, reason);
  liveops.audit({ actor, action: banned ? 'ban' : 'unban', pid, detail: { un, reason } });
  liveops.save();
  return { ok: true, ...r };
}

export function grant(pid, { gold = 0, items: itemList = [], reason = 'gm_grant' } = {}, actor = 'gm') {
  const p = accounts.findPlayer(pid);
  if (!p) return { ok: false, reason: 'player_missing' };
  snapshotPlayer(pid, actor);
  const before = goldOf(p);
  if (Number(gold) > 0) grantGold(p, Number(gold), { reason, ref: `gm:${Date.now()}` });
  for (const it of itemList) items.addItem(p, it.defId, it.count);
  items.syncPlayerRows(p);
  accounts.updatePlayer(pid, {
    gold: p.gold, bag: p.bag, worn: p.worn, inventory: p.inventory, equipment: p.equipment,
    goldLedger: p.goldLedger,
  });
  liveops.audit({ actor, action: 'grant', pid, detail: { gold: Number(gold) || 0, items: itemList, reason } });
  liveops.save();
  return { ok: true, before, after: goldOf(p) };
}

export function sendMail(pid, { title, body, gold = 0, items: itemList = [], fromName = '客服', popup = null } = {}, actor = 'gm') {
  const p = accounts.findPlayer(pid);
  if (!p) return { ok: false, reason: 'player_missing' };
  const m = mail.send(p, {
    fromName, title, body, gold, attachments: itemList,
    // 带金币/附件的补发默认弹窗（客户端在线时会立刻看到；不在线则只留在邮箱）。
    popup: popup ?? ((Number(gold) || 0) > 0 || (itemList?.length || 0) > 0),
  });
  accounts.updatePlayer(pid, { mail: p.mail });
  liveops.audit({ actor, action: 'mail', pid, detail: { mailId: m.id, title, gold } });
  liveops.save();
  return { ok: true, mail: m };
}

// ── 工单 ─────────────────────────────────────────────────────────────
export function createTicket(pid, { title, body } = {}, actor = null) {
  const p = accounts.findPlayer(pid);
  if (!p) return { ok: false, reason: 'player_missing' };
  const t = {
    id: nextTicketId(), pid: String(pid), name: p.name,
    title: String(title || '').slice(0, 80),
    body: String(body || '').slice(0, 2000),
    status: 'open', replies: [], createdAt: Date.now(), updatedAt: Date.now(),
  };
  if (!t.title && !t.body) return { ok: false, reason: 'empty' };
  liveops.state.tickets.unshift(t);
  if (liveops.state.tickets.length > 1000) liveops.state.tickets.splice(1000);
  liveops.audit({ actor: actor || String(pid), action: 'ticket_create', pid, detail: { ticketId: t.id } });
  liveops.save();
  // 客服 WS 订阅 system:gm 即可实时收到新工单（J2ME 端没有推送，靠后台轮询）。
  try {
    presence.broadcast('system:gm', {
      type: 'ticket_created', id: t.id, title: t.title, pid: t.pid, at: t.createdAt,
    });
  } catch { /* ignore */ }
  return { ok: true, ticket: t };
}

export function listTickets({ pid = null, status = null } = {}) {
  return liveops.state.tickets
    .filter(t => (pid == null || String(t.pid) === String(pid)))
    .filter(t => (status == null || t.status === status))
    .map(t => ({ ...t }));
}

export function replyTicket(ticketId, { text, by = 'gm' } = {}) {
  const t = liveops.state.tickets.find(x => x.id === ticketId);
  if (!t) return { ok: false, reason: 'not_found' };
  const msg = String(text || '').slice(0, 2000);
  if (!msg) return { ok: false, reason: 'empty' };
  t.replies.push({ at: Date.now(), by: String(by), text: msg });
  t.status = by === 'player' ? 'open' : 'replied';
  t.updatedAt = Date.now();
  liveops.audit({ actor: String(by), action: 'ticket_reply', pid: t.pid, detail: { ticketId } });
  liveops.save();
  return { ok: true, ticket: t };
}

export function closeTicket(ticketId, by = 'gm') {
  const t = liveops.state.tickets.find(x => x.id === ticketId);
  if (!t) return { ok: false, reason: 'not_found' };
  t.status = 'closed';
  t.updatedAt = Date.now();
  t.replies.push({ at: Date.now(), by: String(by), text: '工单已关闭' });
  liveops.audit({ actor: String(by), action: 'ticket_close', pid: t.pid, detail: { ticketId } });
  liveops.save();
  return { ok: true, ticket: t };
}
