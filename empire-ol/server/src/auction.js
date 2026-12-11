// 拍卖/寄售：最小闭环（挂单 / 购买 / 撤单），5% 交易税。
import * as items from './items.js';
import { transferGold, spendGold, goldOf } from './economy.js';
import { liveops } from './liveopsStore.js';

const TAX_RATE = 0.05;

let seq = 0;
function nextId() {
  seq = (seq + 1) % 1_000_000;
  return `auc_${Date.now().toString(36)}_${seq.toString(36)}`;
}

export function list({ status = 'open' } = {}) {
  return liveops.state.auctions
    .filter(a => status === 'all' || a.status === status)
    .map(a => ({ ...a }));
}

export function sell(player, { defId, count = 1, price = 0 } = {}) {
  const id = Number(defId) || 0;
  const n = Math.max(1, Math.min(99, Math.trunc(Number(count) || 1)));
  const p = Math.max(1, Math.trunc(Number(price) || 1));
  const row = items.findInBagByDefId(player, id);
  if (!row || Number(row.count) < n) return { ok: false, reason: 'not_enough_items' };
  if (!items.removeItem(player, row.uid, n)) return { ok: false, reason: 'remove_failed' };
  items.syncPlayerRows(player);
  const listing = {
    id: nextId(), sellerPid: String(player.id), sellerName: player.name ?? '',
    defId: id, name: items.catalogDef(id)?.name ?? '', count: n, price: p,
    status: 'open', createdAt: Date.now(), soldAt: null, buyerPid: null,
  };
  liveops.state.auctions.push(listing);
  if (liveops.state.auctions.length > 500) liveops.state.auctions.splice(0, liveops.state.auctions.length - 500);
  liveops.audit({ actor: String(player.id), action: 'auction_sell', pid: player.id, detail: { listingId: listing.id } });
  liveops.save();
  return { ok: true, listing };
}

export function buy(buyer, seller, listingId, { ref = null } = {}) {
  const a = liveops.state.auctions.find(x => String(x.id) === String(listingId));
  if (!a || a.status !== 'open') return { ok: false, reason: 'not_found' };
  if (String(a.sellerPid) === String(buyer.id)) return { ok: false, reason: 'own_listing' };
  if (!seller) return { ok: false, reason: 'seller_missing' };
  const tax = Math.max(0, Math.floor(a.price * TAX_RATE));
  const net = Math.max(0, a.price - tax);
  const transfer = transferGold(buyer, seller, a.price, {
    reason: 'auction_buy', ref: ref ?? `auction:${a.id}`,
  });
  if (!transfer.ok) return { ok: false, reason: transfer.reason, gold: goldOf(buyer) };
  // 卖家实际到手是 net，把差额从卖家扣回（简化：再记一笔税）
  if (tax > 0) {
    spendGold(seller, tax, { reason: 'auction_tax', ref: `auction_tax:${a.id}` });
  }
  items.addItem(buyer, a.defId, a.count);
  items.syncPlayerRows(buyer);
  a.status = 'sold';
  a.soldAt = Date.now();
  a.buyerPid = String(buyer.id);
  liveops.audit({ actor: String(buyer.id), action: 'auction_buy', pid: buyer.id, detail: { listingId: a.id, price: a.price, tax } });
  liveops.save();
  return { ok: true, listing: { ...a }, tax, net, gold: goldOf(buyer) };
}

export function cancel(player, listingId) {
  const a = liveops.state.auctions.find(x => String(x.id) === String(listingId));
  if (!a || a.status !== 'open') return { ok: false, reason: 'not_found' };
  if (String(a.sellerPid) !== String(player.id)) return { ok: false, reason: 'not_owner' };
  items.addItem(player, a.defId, a.count);
  items.syncPlayerRows(player);
  a.status = 'cancelled';
  a.cancelledAt = Date.now();
  liveops.save();
  return { ok: true, listing: { ...a } };
}
