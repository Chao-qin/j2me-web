// 拍卖/寄售：固定价 + 竞价两种模式，成交统一抽 5% 交易税。
//
// fixed  : 沿用原「挂单 / 购买 / 撤单」闭环。
// auction: 竞价 + 一口价，出价即扣金币，被超价自动退回上一买家；
//          到期无出价退回卖家，有出价则按最高价成交。
// 税：卖家有国家时调用 social.collectTax 入国库，否则由系统回收。
import * as items from './items.js';
import { grantGold, goldOf, recordMoney } from './economy.js';
import { liveops } from './liveopsStore.js';
import * as social from './social.js';
import * as push from './push.js';

/**
 * 拍卖事件 → 客户端定向通知（r13 bit1024 推送，见 push.js）。
 * 推送失败绝不能影响交易本身，所以整体吞掉异常。
 */
function announce(pid, text) {
  try { push.notify(pid, text, { name: '拍卖行' }); } catch { /* 忽略 */ }
}

const TAX_RATE = 0.05;
/** 客户端 r=93 的 `av.bv` 是税率百分比（av.java:1487-1506 用它算税）。 */
export const AUCTION_TAX_PERCENT = Math.round(TAX_RATE * 100);
const DEFAULT_DURATION_MS = 24 * 60 * 60 * 1000;

// ── 三币种金额（金币/银币/铜币）────────────────────────────────────
// 客户端寄售/求购一次提交三个单价（ai.java:1264 的 19 字节 sl）：
//   [u8][u16 数量][i32 金][i32 银][i32 铜][i32 物品]
// 购买确认窗分别比较 ai.g.J/K/L，并把税加在银/铜上（cg.java:696-712，
// 税率算法 av.b @ av.java:1482-1507）。所以服务端必须按三币种收付。
const MONEY = ['gold', 'silver', 'copper'];
function moneyOf3(v = {}) {
  return {
    gold: Math.max(0, Math.trunc(Number(v.gold ?? v.priceGold ?? v.price) || 0)),
    silver: Math.max(0, Math.trunc(Number(v.silver ?? v.priceSilver) || 0)),
    copper: Math.max(0, Math.trunc(Number(v.copper ?? v.priceCopper) || 0)),
  };
}
function negMoney(m) { return { gold: -m.gold, silver: -m.silver, copper: -m.copper }; }
function addMoney(a, b) {
  return { gold: a.gold + b.gold, silver: a.silver + b.silver, copper: a.copper + b.copper };
}
function subMoney(a, b) {
  return { gold: a.gold - b.gold, silver: a.silver - b.silver, copper: a.copper - b.copper };
}
function mulMoney(m, n) {
  const k = Math.max(0, Math.trunc(Number(n) || 0));
  return { gold: m.gold * k, silver: m.silver * k, copper: m.copper * k };
}
function moneyValue(m) { return m.gold * 1000 + m.silver * 100 + m.copper; }
function isZero(m) { return !m.gold && !m.silver && !m.copper; }
/** 客户端 av.b(g,s,c)：税 = 5% 的金银（折银）+ 5% 的铜，最小 1。 */
function taxOf(m) {
  const silverBase = m.gold * 10 + m.silver;
  return {
    gold: 0,
    silver: silverBase > 0 ? Math.max(1, Math.floor(silverBase * TAX_RATE)) : 0,
    copper: m.copper > 0 ? Math.max(1, Math.floor(m.copper * TAX_RATE)) : 0,
  };
}
function unitOf(record) {
  return {
    gold: Math.max(0, Math.trunc(Number(record.priceGold ?? record.price) || 0)),
    silver: Math.max(0, Math.trunc(Number(record.priceSilver) || 0)),
    copper: Math.max(0, Math.trunc(Number(record.priceCopper) || 0)),
  };
}
function payMoney(player, amount, opts) {
  return recordMoney(player, negMoney(amount), opts);
}
function gainMoney(player, amount, opts) {
  return recordMoney(player, amount, opts);
}
function collectTaxMoney(seller, tax, ref) {
  if (isZero(tax)) return;
  const nation = social.nationOf(seller);
  if (nation) {
    if (tax.silver) nation.silver = Math.max(0, Number(nation.silver) || 0) + tax.silver;
    if (tax.copper) nation.copper = Math.max(0, Number(nation.copper) || 0) + tax.copper;
    liveops.save();
  }
}

// 挂单 id 必须是**能塞进 i32 的数字**：客户端 `au.a` 是 i32，
// r=94 购买/撤单会把它当 `mid` 原样回传（ai.d(byte,int,int) @ ai.java:1935）。
// 以前的 `auc_<base36>_<n>` 无法转数字，导致撤单/购买只能靠列表序号猜。
function nextId() {
  const st = liveops.state;
  const n = Math.max(1, Math.trunc(Number(st.auctionSeq) || 0) + 1);
  st.auctionSeq = n;
  return String(n);
}

// 域名层不直接依赖 accounts：由调用方（HTTP/GM/测试）注入 pid → player 解析器。
let playerResolver = null;
export function setPlayerResolver(fn) {
  playerResolver = typeof fn === 'function' ? fn : null;
}

// 成交后买家/卖家可能离线：物品与金币已经改在 accounts 里的角色对象上，
// 需要一个「把它标记为脏并落库」的回调（生产由 index.js 注入 accounts.updatePlayer）。
let playerPersister = null;
export function setPlayerPersister(fn) {
  playerPersister = typeof fn === 'function' ? fn : null;
}
function persistPlayer(p) {
  if (!p || !playerPersister) return;
  try { playerPersister(p); } catch { /* 交易不能因为落库回调失败而回滚 */ }
}
function resolvePlayer(pid) {
  if (!playerResolver) return null;
  try {
    return playerResolver(String(pid)) || null;
  } catch {
    return null;
  }
}

function modeOf(a) {
  return a?.mode === 'auction' ? 'auction' : 'fixed';
}

function findListing(listingId) {
  return liveops.state.auctions.find(x => String(x.id) === String(listingId)) || null;
}

function withRemaining(a, now) {
  const endAt = a.endAt == null ? null : Number(a.endAt);
  const remainingMs = endAt == null ? null : Math.max(0, endAt - now);
  return {
    ...a,
    bids: Array.isArray(a.bids) ? a.bids.map(b => ({ ...b })) : [],
    remainingMs,
    remainingSec: remainingMs == null ? null : Math.ceil(remainingMs / 1000),
  };
}

function recordPendingRefund(pid, money, ref, at) {
  if (!Array.isArray(liveops.state.auctionRefunds)) liveops.state.auctionRefunds = [];
  const m = moneyOf3(money);
  liveops.state.auctionRefunds.push({ pid: String(pid), amount: m.gold, money: m, ref, at });
  if (liveops.state.auctionRefunds.length > 500) {
    liveops.state.auctionRefunds.splice(0, liveops.state.auctionRefunds.length - 500);
  }
}

/** 退还上一买家（金币 + 已付税）；离线时挂账，下次心跳补发。 */
function refundBidder(pid, money, ref, at = Date.now()) {
  const m = moneyOf3(money);
  if (!pid || isZero(m)) return { ok: true, skipped: true };
  const p = resolvePlayer(pid);
  if (!p) {
    recordPendingRefund(pid, m, ref, at);
    return { ok: false, reason: 'player_missing', pending: true };
  }
  gainMoney(p, m, { reason: 'auction_bid_refund', ref });
  announce(pid, `竞拍被超过，${m.gold} 金币已退回`);
  return { ok: true, player: p };
}

/** 心跳/登录时补发离线期间产生的竞拍退款。 */
export function claimPendingRefunds(player) {
  if (!player) return { paid: 0, money: { gold: 0, silver: 0, copper: 0 } };
  const list = Array.isArray(liveops.state.auctionRefunds) ? liveops.state.auctionRefunds : [];
  let total = { gold: 0, silver: 0, copper: 0 };
  let n = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    const r = list[i];
    if (String(r.pid) !== String(player.id)) continue;
    const m = moneyOf3(r.money ?? { gold: r.amount });
    gainMoney(player, m, { reason: 'auction_bid_refund', ref: r.ref ?? `auction_refund:${i}` });
    total = addMoney(total, m); n++;
    list.splice(i, 1);
  }
  if (n) liveops.save();
  return { paid: n, money: total };
}

/**
 * 求购单 × 固定价挂单的自动撮合（**整单匹配**）。
 *
 * 设计边界（写进 PROTOCOL/LIVEOPS 文档）：
 *   - 只匹配 fixed 挂单；竞价单仍走 bid/buyout；
 *   - 只有「数量、物品 id 相同」才撮合，暂不做部分成交（托管金额的按比例拆分
 *     没有客户端依据，宁可留给后续版本）；
 *   - 成交价 = 卖家挂单价；买家求购总价高于成交价时，差额退回买家；
 *   - 买家离线也能成交：物品/退款直接写进其角色数据，并调用注入的 persister 落库。
 * @returns {{order:object, listing:object, price:number, refund:number, tax:number, net:number}|null}
 */
function matchOrderWithListing(buyer, seller, listing, order, at) {
  if (!buyer || !seller || !listing || !order) return null;
  if (String(listing.sellerPid) === String(buyer.id)) return null;
  if (modeOf(listing) !== 'fixed') return null;
  if (listing.status !== 'open' || order.status !== 'open') return null;
  if (Number(listing.defId) !== Number(order.defId)) return null;
  if (Number(listing.count) !== Number(order.count)) return null;
  const unit = unitOf(listing);
  const price = mulMoney(unit, listing.count);
  if (isZero(price)) return null;
  const tax = taxOf(price);
  const need = addMoney(price, tax);
  const escrow = moneyOf3(order.escrowMoney ?? { gold: order.escrow });
  if (moneyValue(escrow) < moneyValue(need)) return null;

  gainMoney(seller, price, { reason: 'auction_order_sell', ref: `auction_order_match:${order.id}:${listing.id}` });
  collectTaxMoney(seller, tax, `auction_order_tax:${order.id}:${listing.id}`);
  items.addItem(buyer, listing.defId, listing.count);
  items.syncPlayerRows(buyer);
  const refund = subMoney(escrow, need);
  if (!isZero(refund)) {
    gainMoney(buyer, refund, { reason: 'auction_order_refund', ref: `auction_order:${order.id}` });
  }

  listing.status = 'sold';
  listing.soldAt = at;
  listing.buyerPid = String(buyer.id);
  listing.finalPrice = moneyValue(price);
  listing.finalMoney = { ...price };
  listing.settledBy = 'order_match';
  listing.orderId = String(order.id);

  order.status = 'filled';
  order.filledAt = at;
  order.filledListingId = String(listing.id);
  order.finalMoney = { ...price };
  order.refundMoney = { ...refund };

  persistPlayer(buyer);
  persistPlayer(seller);
  announce(buyer.id, `求购成交：${listing.name || listing.defId} ×${listing.count}`);
  announce(seller.id, `求购单匹配成交：${listing.name || listing.defId} ×${listing.count}`);
  liveops.audit({
    actor: 'system', action: 'auction_order_match', pid: buyer.id,
    detail: { orderId: order.id, listingId: listing.id, price, refund, tax },
  });
  return { order: { ...order }, listing: { ...listing }, price, refund: { ...refund }, tax };
}

function oldestOpenOrder(defId, count) {
  const list = Array.isArray(liveops.state.auctionOrders) ? liveops.state.auctionOrders : [];
  return list
    .filter(o => o.status === 'open' && Number(o.defId) === Number(defId) && Number(o.count) === Number(count))
    .sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0))[0] || null;
}

function oldestOpenListing(defId, count) {
  return liveops.state.auctions
    .filter(a => a.status === 'open' && modeOf(a) === 'fixed'
      && Number(a.defId) === Number(defId) && Number(a.count) === Number(count))
    .sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0))[0] || null;
}

export function list({ status = 'open', now = Date.now() } = {}) {
  const at = Number(now) || Date.now();
  return liveops.state.auctions
    .filter(a => status === 'all' || a.status === status)
    .map(a => withRemaining(a, at));
}

/**
 * 上架。默认 fixed 保持原有行为；mode='auction' 时启用竞价字段。
 * endAt 缺省 now + 24h。
 */
export function sell(player, {
  defId, count = 1, price = 0, silver = 0, copper = 0,
  mode = 'fixed', startPrice = null, buyoutPrice = null,
  minIncrement = null, endAt = null, durationMs = null,
  now = Date.now(),
} = {}) {
  const at = Number(now) || Date.now();
  const id = Number(defId) || 0;
  const n = Math.max(1, Math.min(99, Math.trunc(Number(count) || 1)));
  const m = mode === 'auction' ? 'auction' : 'fixed';
  // fixed：三币种单价原样保存；auction：竞价只支持金币（没有三币种出价协议）。
  const unit = m === 'auction'
    ? { gold: Math.max(1, Math.trunc(Number(price) || 1)), silver: 0, copper: 0 }
    : moneyOf3({ gold: price, silver, copper });
  const basePrice = unit.gold;
  const row = items.findInBagByDefId(player, id);
  if (!row || Number(row.count) < n) return { ok: false, reason: 'not_enough_items' };
  if (typeof items.isTradeable === 'function' && !items.isTradeable(row)) {
    return { ok: false, reason: 'bound' };
  }

  let listing;
  if (m === 'auction') {
    const start = Math.max(1, Math.trunc(Number(startPrice ?? price) || 1));
    const inc = Math.max(1, Math.trunc(Number(minIncrement) || Math.max(1, Math.floor(start * 0.05))));
    let buyout = null;
    if (buyoutPrice != null && Number(buyoutPrice) > 0) {
      buyout = Math.max(start, Math.trunc(Number(buyoutPrice)));
    }
    const end = endAt != null
      ? Number(endAt)
      : at + Math.max(60_000, Math.trunc(Number(durationMs) || DEFAULT_DURATION_MS));
    if (!Number.isFinite(end) || end <= at) return { ok: false, reason: 'bad_end_at' };
    listing = {
      id: nextId(), sellerPid: String(player.id), sellerName: player.name ?? '',
      defId: id, name: items.catalogDef(id)?.name ?? '', count: n,
      mode: 'auction', price: start, startPrice: start, buyoutPrice: buyout,
      minIncrement: inc, endAt: end,
      bids: [], topBidderPid: null, topBid: null,
      status: 'open', createdAt: at, soldAt: null, buyerPid: null,
    };
  } else {
    const end = endAt != null
      ? Number(endAt)
      : at + (Math.trunc(Number(durationMs) || 0) > 0 ? Math.trunc(Number(durationMs)) : DEFAULT_DURATION_MS);
    if (!Number.isFinite(end) || end <= at) return { ok: false, reason: 'bad_end_at' };
    if (isZero(unit)) return { ok: false, reason: 'bad_price' };
    listing = {
      id: nextId(), sellerPid: String(player.id), sellerName: player.name ?? '',
      defId: id, name: items.catalogDef(id)?.name ?? '', count: n,
      mode: 'fixed', price: basePrice, priceGold: unit.gold,
      priceSilver: unit.silver, priceCopper: unit.copper,
      startPrice: null, buyoutPrice: null,
      minIncrement: null, endAt: end,
      bids: [], topBidderPid: null, topBid: null,
      status: 'open', createdAt: at, soldAt: null, buyerPid: null,
    };
  }

  if (!items.removeItem(player, row.uid, n)) return { ok: false, reason: 'remove_failed' };
  items.syncPlayerRows(player);
  liveops.state.auctions.push(listing);
  if (liveops.state.auctions.length > 500) liveops.state.auctions.splice(0, liveops.state.auctions.length - 500);

  // 固定价上架时，若有同物品/同数量的未成交求购单，直接撮合成交。
  let matched = null;
  if (m === 'fixed') {
    const order = oldestOpenOrder(listing.defId, listing.count);
    const escrow = moneyOf3(order?.escrowMoney ?? { gold: order?.escrow ?? 0 });
    const need = addMoney(mulMoney(unitOf(listing), listing.count), taxOf(mulMoney(unitOf(listing), listing.count)));
    if (order && moneyValue(escrow) >= moneyValue(need)) {
      const buyer = (typeof resolve === 'function' ? resolve(order.buyerPid) : null)
    || resolvePlayer(order.buyerPid);
      if (buyer) matched = matchOrderWithListing(buyer, player, listing, order, at);
    }
  }
  liveops.audit({ actor: String(player.id), action: 'auction_sell', pid: player.id, detail: { listingId: listing.id, mode: listing.mode, matchedOrderId: matched?.order?.id ?? null } });
  liveops.save();
  return { ok: true, listing: withRemaining(listing, at), matched };
}

/** 固定价购买（保持原行为）；竞价单请走 bid / buyout。 */
export function buy(buyer, seller, listingId, { ref = null, now = Date.now() } = {}) {
  const at = Number(now) || Date.now();
  const a = findListing(listingId);
  if (!a || a.status !== 'open') return { ok: false, reason: 'not_found' };
  if (modeOf(a) === 'auction') return { ok: false, reason: 'use_bid_or_buyout' };
  if (a.endAt != null && at > Number(a.endAt)) return { ok: false, reason: 'expired' };
  if (String(a.sellerPid) === String(buyer.id)) return { ok: false, reason: 'own_listing' };
  if (!seller) return { ok: false, reason: 'seller_missing' };
  const unit = unitOf(a);
  const total = mulMoney(unit, a.count);
  if (isZero(total)) return { ok: false, reason: 'bad_price' };
  // 客户端的购买确认：三币种分别校验（cg.java:696-712），税加在银/铜上。
  const tax = taxOf(total);
  const cost = addMoney(total, tax);
  const paid = payMoney(buyer, cost, {
    reason: 'auction_buy', ref: ref ?? `auction:${a.id}`,
  });
  if (!paid.ok) {
    return { ok: false, reason: paid.reason, gold: goldOf(buyer), need: cost };
  }
  // 卖家拿挂牌价全款，税由买家承担（客户端“market price = price + tax”）。
  gainMoney(seller, total, { reason: 'auction_sell', ref: `auction_sell:${a.id}` });
  collectTaxMoney(seller, tax, `auction_tax:${a.id}`);
  items.addItem(buyer, a.defId, a.count);
  items.syncPlayerRows(buyer);
  a.status = 'sold';
  a.soldAt = at;
  a.buyerPid = String(buyer.id);
  a.finalPrice = moneyValue(total);
  a.finalMoney = { ...total };
  a.taxMoney = { ...tax };
  a.settledBy = 'buy';
  liveops.audit({ actor: String(buyer.id), action: 'auction_buy', pid: buyer.id, detail: { listingId: a.id, price: total, tax } });
  liveops.save();
  return {
    ok: true, listing: { ...a }, tax, taxMoney: tax, net: total,
    gold: goldOf(buyer), paid: cost,
  };
}

/**
 * 竞价。出价即扣金币；被超价时上一买家自动退款。
 * 出价达到一口价时自动按一口价成交。
 */
export function bid(bidder, listingId, amount, { now = Date.now() } = {}) {
  const at = Number(now) || Date.now();
  const a = findListing(listingId);
  if (!a || a.status !== 'open') return { ok: false, reason: 'not_found' };
  if (modeOf(a) !== 'auction') return { ok: false, reason: 'not_auction' };
  if (String(a.sellerPid) === String(bidder.id)) return { ok: false, reason: 'own_listing' };
  if (a.endAt != null && at >= Number(a.endAt)) return { ok: false, reason: 'expired' };
  const amt = Math.trunc(Number(amount) || 0);
  if (amt <= 0) return { ok: false, reason: 'bad_amount' };
  const prevTop = Math.max(0, Math.trunc(Number(a.topBid) || 0));
  const isTop = a.topBidderPid && String(a.topBidderPid) === String(bidder.id);
  const minBid = prevTop > 0
    ? prevTop + Math.max(1, Math.trunc(Number(a.minIncrement) || 1))
    : Math.max(1, Math.trunc(Number(a.startPrice ?? a.price) || 1));
  if (amt < minBid) return { ok: false, reason: 'bid_too_low', minBid };

  // 一口价：达到即成交。
  if (a.buyoutPrice != null && amt >= Number(a.buyoutPrice)) {
    return buyout(bidder, a.id, { now: at });
  }

  const due = isTop ? Math.max(0, amt - prevTop) : amt;
  // 与固定价/一口价一致：买家付 5% 税（银/铜），税按当前最高价累计。
  const taxNew = taxOf({ gold: amt, silver: 0, copper: 0 });
  const prevTax = isTop ? moneyOf3(a.taxHeldMoney ?? {}) : { gold: 0, silver: 0, copper: 0 };
  const taxDelta = isTop ? subMoney(taxNew, prevTax) : taxNew;
  const cost = addMoney({ gold: due, silver: 0, copper: 0 }, taxDelta);
  if (!isZero(cost)) {
    const pay = payMoney(bidder, cost, {
      reason: 'auction_bid',
      ref: `auction_bid:${a.id}:${(a.bids || []).length}:${at}`,
    });
    if (!pay.ok) return { ok: false, reason: pay.reason || 'insufficient_gold', gold: goldOf(bidder), need: cost };
  }

  let refundedPid = null;
  let refundedAmount = 0;
  let refundedTax = { gold: 0, silver: 0, copper: 0 };
  if (prevTop > 0 && a.topBidderPid && !isTop) {
    refundedPid = String(a.topBidderPid);
    refundedAmount = prevTop;
    refundedTax = moneyOf3(a.taxHeldMoney ?? {});
    refundBidder(refundedPid, addMoney({ gold: prevTop, silver: 0, copper: 0 }, refundedTax),
      `auction_refund:${a.id}:${(a.bids || []).length}`, at);
  }

  a.bids ||= [];
  a.bids.push({ pid: String(bidder.id), amount: amt, at });
  a.topBidderPid = String(bidder.id);
  a.topBid = amt;
  a.taxHeldMoney = taxNew;
  if (String(a.sellerPid) !== String(bidder.id)) {
    announce(a.sellerPid, `你的挂单 #${a.id} 有人出价 ${amt} 金币`);
  }
  liveops.audit({
    actor: String(bidder.id), action: 'auction_bid', pid: bidder.id,
    detail: { listingId: a.id, amount: amt, refundedPid, refundedAmount },
  });
  liveops.save();
  return {
    ok: true,
    listing: withRemaining(a, at),
    bid: amt,
    topBid: amt,
    minNext: amt + Math.max(1, Math.trunc(Number(a.minIncrement) || 1)),
    refundedPid,
    refundedAmount,
    gold: goldOf(bidder),
  };
}

/**
 * 一口价直接成交。若买家当前就是最高出价者，只补差价；
 * 若已有其他买家，其冻结金币自动退回。
 */
export function buyout(buyer, listingId, { now = Date.now() } = {}) {
  const at = Number(now) || Date.now();
  const a = findListing(listingId);
  if (!a || a.status !== 'open') return { ok: false, reason: 'not_found' };
  if (modeOf(a) !== 'auction') return { ok: false, reason: 'not_auction' };
  if (String(a.sellerPid) === String(buyer.id)) return { ok: false, reason: 'own_listing' };
  if (a.endAt != null && at >= Number(a.endAt)) return { ok: false, reason: 'expired' };
  const price = Math.max(0, Math.trunc(Number(a.buyoutPrice) || 0));
  if (!price) return { ok: false, reason: 'no_buyout' };
  const seller = resolvePlayer(a.sellerPid);
  if (!seller) return { ok: false, reason: 'seller_missing' };

  const prevTop = Math.max(0, Math.trunc(Number(a.topBid) || 0));
  const isTop = a.topBidderPid && String(a.topBidderPid) === String(buyer.id);
  const due = isTop ? Math.max(0, price - prevTop) : price;
  // 一口价确认窗同样按客户端公式加税（cg.java:696-712），税由买家承担。
  // 若买家本来就是最高出价者，只补与已付税的差额。
  const tax = taxOf({ gold: price, silver: 0, copper: 0 });
  const prevTax = isTop ? moneyOf3(a.taxHeldMoney ?? {}) : { gold: 0, silver: 0, copper: 0 };
  const taxDue = isTop ? subMoney(tax, prevTax) : tax;
  const cost = addMoney({ gold: due, silver: 0, copper: 0 }, taxDue);
  if (!isZero(cost)) {
    const pay = payMoney(buyer, cost, {
      reason: 'auction_buyout',
      ref: `auction_buyout:${a.id}:${at}`,
    });
    if (!pay.ok) return { ok: false, reason: pay.reason || 'insufficient_gold', gold: goldOf(buyer), need: cost };
  }

  let refundedPid = null;
  let refundedAmount = 0;
  let refundedTax = { gold: 0, silver: 0, copper: 0 };
  if (prevTop > 0 && a.topBidderPid && !isTop) {
    refundedPid = String(a.topBidderPid);
    refundedAmount = prevTop;
    refundedTax = moneyOf3(a.taxHeldMoney ?? {});
    refundBidder(refundedPid, addMoney({ gold: prevTop, silver: 0, copper: 0 }, refundedTax),
      `auction_refund:${a.id}:buyout`, at);
  }
  a.taxHeldMoney = { gold: 0, silver: 0, copper: 0 };
  gainMoney(seller, { gold: price, silver: 0, copper: 0 }, {
    reason: 'auction_buyout_sell', ref: `auction_buyout:${a.id}`,
  });
  collectTaxMoney(seller, tax, `auction_buyout_tax:${a.id}`);
  const net = price;
  items.addItem(buyer, a.defId, a.count);
  items.syncPlayerRows(buyer);
  a.status = 'sold';
  a.soldAt = at;
  a.buyerPid = String(buyer.id);
  a.finalPrice = price;
  a.settledBy = 'buyout';
  liveops.audit({
    actor: String(buyer.id), action: 'auction_buyout', pid: buyer.id,
    detail: { listingId: a.id, price, tax, refundedPid, refundedAmount },
  });
  liveops.save();
  return {
    ok: true,
    listing: withRemaining(a, at),
    tax,
    net,
    refundedPid,
    refundedAmount,
    refundedTax,
    gold: goldOf(buyer),
  };
}

export function cancel(player, listingId, { now = Date.now() } = {}) {
  const at = Number(now) || Date.now();
  const a = findListing(listingId);
  if (!a || a.status !== 'open') return { ok: false, reason: 'not_found' };
  if (String(a.sellerPid) !== String(player.id)) return { ok: false, reason: 'not_owner' };
  if (modeOf(a) === 'auction' && Array.isArray(a.bids) && a.bids.length > 0) {
    return { ok: false, reason: 'has_bids' };
  }
  items.addItem(player, a.defId, a.count);
  items.syncPlayerRows(player);
  a.status = 'cancelled';
  a.cancelledAt = at;
  liveops.save();
  return { ok: true, listing: { ...a } };
}

/**
 * 到期结算：
 *  - 无出价 → 物品退回卖家，状态 expired；
 *  - 有出价 → 最高价成交，卖家拿净额，5% 税入卖家国家国库。
 */
export function settleExpired(now = Date.now()) {
  const at = Number(now) || Date.now();
  const settled = [];
  for (const a of liveops.state.auctions) {
    if (a.status !== 'open') continue;
    if (a.endAt == null || at < Number(a.endAt)) continue;
    if (modeOf(a) === 'auction' && a.topBidderPid && Number(a.topBid) > 0) {
      const buyer = resolvePlayer(a.topBidderPid);
      const seller = resolvePlayer(a.sellerPid);
      if (!buyer || !seller) {
        settled.push({
          ok: false, listingId: a.id, reason: !buyer ? 'buyer_missing' : 'seller_missing',
          sellerPid: a.sellerPid, buyerPid: a.topBidderPid,
        });
        continue;
      }
      const price = Math.max(0, Math.trunc(Number(a.topBid) || 0));
      // 出价时已由买家付税（taxHeldMoney），成交时卖家拿全款、税入国库。
      const tax = moneyOf3(a.taxHeldMoney ?? taxOf({ gold: price }));
      gainMoney(seller, { gold: price, silver: 0, copper: 0 }, {
        reason: 'auction_settle', ref: `auction_settle:${a.id}`,
      });
      collectTaxMoney(seller, tax, `auction_settle_tax:${a.id}`);
      const net = price;
      items.addItem(buyer, a.defId, a.count);
      items.syncPlayerRows(buyer);
      a.status = 'sold';
      a.soldAt = at;
      a.buyerPid = String(buyer.id);
      a.finalPrice = price;
      a.settledBy = 'expire';
      settled.push({
        ok: true, listingId: a.id, outcome: 'sold',
        sellerPid: String(a.sellerPid), buyerPid: String(buyer.id),
        price, tax, net,
      });
      liveops.audit({
        actor: 'system', action: 'auction_settle', pid: buyer.id,
        detail: { listingId: a.id, price, tax },
      });
    } else {
      const seller = resolvePlayer(a.sellerPid);
      if (!seller) {
        settled.push({ ok: false, listingId: a.id, reason: 'seller_missing', sellerPid: a.sellerPid });
        continue;
      }
      items.addItem(seller, a.defId, a.count);
      items.syncPlayerRows(seller);
      a.status = 'expired';
      a.expiredAt = at;
      a.settledBy = 'expired';
      settled.push({
        ok: true, listingId: a.id, outcome: 'expired',
        sellerPid: String(a.sellerPid), buyerPid: null,
      });
      liveops.audit({
        actor: 'system', action: 'auction_expire', pid: seller.id,
        detail: { listingId: a.id },
      });
    }
  }
  if (settled.length) liveops.save();
  return { ok: true, settled };
}

export function bidHistory(listingId) {
  const a = findListing(listingId);
  if (!a) return [];
  return (Array.isArray(a.bids) ? a.bids : []).map(b => ({ ...b }));
}

// ── 求购单（r=92 type=2）─────────────────────────────────────────────
//
// 客户端的「Acquisition Agent」菜单（av.d(818)）打开 cg(47) 对话框，
// 确认后发 `r=92&type=2&sl=<19B hex>`（bi.java:2870）——语义是**发布求购**，
// 不是立刻买下某个挂单（买现有挂单走 r=94 op=1/3，mid=au.a）。
// 这里登记求购单并把金币**托管**，避免空头订单。撮合规则（12-13）：
//   - 上架 fixed 时找同物品/同数量的未成交求购单，托管足够就立即成交；
//   - 发布求购时找同物品/同数量、价格不高于求购总价的 fixed 挂单，立即成交；
//   - 成交价 = 挂单价，差额退回买家；只做整单匹配（不做部分成交）；
//   - 买家离线也成交：物品/退款写进角色数据，并通过注入的 persister 落库。
export function placeOrder(player, {
  defId, count = 1, price = 0, silver = 0, copper = 0, now = Date.now(),
} = {}) {
  const at = Number(now) || Date.now();
  const id = Number(defId) || 0;
  const n = Math.max(1, Math.min(99, Math.trunc(Number(count) || 1)));
  if (!id) return { ok: false, reason: 'bad_item' };
  // 客户端 r=92 的 19 字节是**单价三币种 + 数量**（ai.java:1264），
  // 求购托管 = 单价×数量 + 税（cg.java:696-712 / 字符串 1255）。
  const unit = moneyOf3({ gold: price, silver, copper });
  if (isZero(unit)) return { ok: false, reason: 'bad_price' };
  const total = mulMoney(unit, n);
  const tax = taxOf(total);
  const escrowMoney = addMoney(total, tax);
  const paid = payMoney(player, escrowMoney, { reason: 'auction_order', ref: `order:${id}:${at}` });
  if (!paid.ok) return { ok: false, reason: paid.reason || 'insufficient_gold', need: escrowMoney };
  if (!Array.isArray(liveops.state.auctionOrders)) liveops.state.auctionOrders = [];
  const order = {
    id: nextId(), buyerPid: String(player.id), buyerName: player.name ?? '',
    defId: id, name: items.catalogDef(id)?.name ?? '', count: n,
    price: unit.gold, priceGold: unit.gold, priceSilver: unit.silver, priceCopper: unit.copper,
    escrow: moneyValue(escrowMoney), escrowMoney, taxMoney: tax,
    createdAt: at, status: 'open', matchable: true,
  };
  liveops.state.auctionOrders.push(order);
  if (liveops.state.auctionOrders.length > 500) {
    liveops.state.auctionOrders.splice(0, liveops.state.auctionOrders.length - 500);
  }

  // 发布求购时，若已有同物品/同数量的 fixed 挂单，尝试立即撮合。
  let matched = null;
  const listing = oldestOpenListing(order.defId, order.count);
  if (listing && String(listing.sellerPid) !== String(player.id)) {
    const seller = resolvePlayer(listing.sellerPid);
    if (seller) matched = matchOrderWithListing(player, seller, listing, order, at);
  }
  liveops.audit({ actor: String(player.id), action: 'auction_order', pid: player.id, detail: { orderId: order.id, defId: id, unit, matchedListingId: matched?.listing?.id ?? null } });
  liveops.save();
  return { ok: true, order, matched };
}

/**
 * 向求购单供货（r=94 op=3，`cnt`=数量、`pos`=背包槽）。
 *
 * 客户端证据：窗口 88 是「求购单列表」（bi.java:8280-8312），
 * 菜单 `av.d(829)`=Sell items → 数量框（`av.a(super.n(),0)`，上限为背包数量）
 * → `ai.d(3, au.a, cnt)`，再追加 `&pos=<背包槽>`（bi.java:2803-2810）；
 * `au.a` 是求购单 id，不是挂单 id。op=1 才是买挂单。
 *
 * 支持部分成交：客户端数量框最多填 min(背包数量, 求购剩余数量)，
 * 成交价按 `order.price * qty / order.count` 比例结算，订单剩余继续挂着。
 */
export function fulfillOrder(seller, orderId, {
  count = 0, bagSlot = null, now = Date.now(), resolve = null,
} = {}) {
  const at = Number(now) || Date.now();
  const list = Array.isArray(liveops.state.auctionOrders) ? liveops.state.auctionOrders : [];
  const order = list.find(o => String(o.id) === String(orderId) && o.status === 'open');
  if (!order) return { ok: false, reason: 'not_found' };
  if (String(order.buyerPid) === String(seller?.id)) return { ok: false, reason: 'own_order' };
  const buyer = (typeof resolve === 'function' ? resolve(order.buyerPid) : null)
    || resolvePlayer(order.buyerPid);
  if (!buyer) return { ok: false, reason: 'buyer_missing' };
  let row = null;
  if (bagSlot != null) {
    row = items.bagRowsOf(seller).find(r => Number(r.slot) === Number(bagSlot)) || null;
  }
  if (!row || Number(row.id) !== Number(order.defId)) row = items.findInBagByDefId(seller, order.defId);
  if (!row) return { ok: false, reason: 'not_enough_items' };
  const orderCount = Math.max(1, Number(order.count) || 1);
  const avail = Math.max(0, Number(row.count) || 0);
  const want = Math.max(1, Math.trunc(Number(count) || orderCount));
  const qty = Math.min(want, orderCount, avail);
  if (qty < 1) return { ok: false, reason: 'not_enough_items' };
  const unit = unitOf(order);
  const gross = mulMoney(unit, qty);
  const tax = taxOf(gross);
  const need = addMoney(gross, tax);
  if (!items.removeItem(seller, row.uid, qty)) return { ok: false, reason: 'remove_failed' };
  items.syncPlayerRows(seller);
  gainMoney(seller, gross, { reason: 'auction_order_supply', ref: `auction_order_supply:${order.id}:${at}` });
  collectTaxMoney(seller, tax, `auction_order_tax:${order.id}`);
  items.addItem(buyer, order.defId, qty);
  items.syncPlayerRows(buyer);
  const escrowBefore = moneyOf3(order.escrowMoney ?? { gold: order.escrow });
  let escrowAfter = subMoney(escrowBefore, need);
  order.count = orderCount - qty;
  if (order.count <= 0) {
    order.status = 'filled';
    order.filledAt = at;
    // 预缴税按整单计算，分次结算可能有取整差；成交完把余额退给买家。
    if (!isZero(escrowAfter)) {
      gainMoney(buyer, escrowAfter, { reason: 'auction_order_refund', ref: `auction_order:${order.id}` });
      escrowAfter = { gold: 0, silver: 0, copper: 0 };
    }
  }
  order.escrowMoney = escrowAfter;
  order.escrow = moneyValue(escrowAfter);
  persistPlayer(seller);
  persistPlayer(buyer);
  const name = order.name || items.catalogDef(order.defId)?.name || order.defId;
  announce(seller.id, `向求购单出售 ${name} ×${qty}`);
  announce(buyer.id, `求购成交：${name} ×${qty}`);
  liveops.audit({
    actor: String(seller.id), action: 'auction_order_supply', pid: seller.id,
    detail: { orderId: order.id, qty, gross, tax, remaining: order.count },
  });
  liveops.save();
  return { ok: true, qty, gross, tax, order: { ...order } };
}

/** 求购单列表；取消时把托管金币退回。 */
export function listOrders({ buyerPid = null, status = 'open' } = {}) {
  const list = Array.isArray(liveops.state.auctionOrders) ? liveops.state.auctionOrders : [];
  return list.filter(o => (status === 'all' || o.status === status)
    && (buyerPid == null || String(o.buyerPid) === String(buyerPid)));
}

export function cancelOrder(player, orderId) {
  const list = Array.isArray(liveops.state.auctionOrders) ? liveops.state.auctionOrders : [];
  const o = list.find(x => String(x.id) === String(orderId) && String(x.buyerPid) === String(player.id) && x.status === 'open');
  if (!o) return { ok: false, reason: 'not_found' };
  o.status = 'cancelled';
  o.closedAt = Date.now();
  const refund = moneyOf3(o.escrowMoney ?? { gold: o.escrow });
  if (!isZero(refund)) {
    gainMoney(player, refund, { reason: 'auction_order_refund', ref: `order:${o.id}` });
  }
  liveops.save();
  return { ok: true, order: { ...o } };
}
