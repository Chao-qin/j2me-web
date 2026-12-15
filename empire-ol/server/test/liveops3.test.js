import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts } from '../src/handlers.js';
import * as social from '../src/social.js';
import * as auction from '../src/auction.js';

function newPlayer(prefix, gold = 1000) {
  const un = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 4)}`).player;
  accounts.updatePlayer(p.id, { gold, silver: 1_000_000, copper: 1_000_000 });
  const player = accounts.findPlayer(p.id);
  if (!Array.isArray(player.bag)) player.bag = [];
  return { un, pid: String(p.id), player };
}

function itemCount(player, defId) {
  return (player.bag || [])
    .filter(r => Number(r.defId) === Number(defId))
    .reduce((n, r) => n + Number(r.count || 0), 0);
}

test('公会：捐献 → 科技升级 → 公告 / 仓库 / 踢人 / 转让 / 贡献榜', () => {
  const a = newPlayer('g3-a', 5000);
  const b = newPlayer('g3-b', 5000);
  const c = newPlayer('g3-c', 5000);
  const g = social.createGuild(a.player, `科技会${Date.now()}`);
  assert.equal(g.ok, true);
  const gid = g.guild.id;
  assert.equal(social.joinGuild(b.player, gid).ok, true);
  assert.equal(social.joinGuild(c.player, gid).ok, true);

  // 捐献：金币 → 公会资金 + 个人贡献
  const d = social.donate(b.player, 300);
  assert.equal(d.ok, true);
  assert.equal(d.funds, 300);
  assert.equal(d.contribution, 300);
  assert.equal(b.player.gold, 4700);

  // 会长先捐，供科技扣除个人贡献
  assert.equal(social.donate(a.player, 1000).ok, true);

  // 普通成员无研究权限
  assert.equal(social.researchTech(b.player, 'attack').reason, 'no_permission');

  const r1 = social.researchTech(a.player, 'attack', 1);
  assert.equal(r1.ok, true);
  assert.equal(r1.level, 1);
  assert.equal(r1.bonus, 0.01);
  assert.equal(r1.cost.funds, 500);
  assert.equal(r1.cost.contribution, 10);
  assert.equal(r1.funds, 800);
  assert.equal(r1.contribution, 990);

  // 再捐一笔，够升二级
  assert.equal(social.donate(a.player, 1000).ok, true);

  // 二级费用随等级递增
  const r2 = social.researchTech(a.player, 'attack', 1);
  assert.equal(r2.ok, true);
  assert.equal(r2.level, 2);
  assert.equal(r2.cost.funds, 1000);
  assert.equal(r2.cost.contribution, 20);
  assert.equal(r2.funds, 800, '1300 + 1000 捐献 - 500 - 1000 研究 = 800');

  // 资金不足
  const poor = social.researchTech(a.player, 'attack', 1);
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'insufficient_funds');

  // 公告：副会长可设，普通成员不可
  assert.equal(social.setGuildRank(a.player, b.pid, 'officer').ok, true);
  const ann = social.setAnnouncement(b.player, '  今晚八点集合  ');
  assert.equal(ann.ok, true);
  assert.equal(ann.announcement, '今晚八点集合');
  assert.equal(social.setAnnouncement(c.player, '越权').reason, 'no_permission');

  // 仓库只做记账
  const dep = social.warehouseDeposit(a.player, 513, 2);
  assert.equal(dep.ok, true);
  assert.equal(dep.total, 2);
  const wd = social.warehouseWithdraw(a.player, 513, 1);
  assert.equal(wd.ok, true);
  assert.equal(wd.total, 1);
  assert.equal(social.warehouseWithdraw(a.player, 513, 5).reason, 'not_enough_stock');

  // 信息快照包含新字段
  const info = social.guildInfo(a.player);
  assert.equal(info.ok, true);
  assert.equal(info.guild.funds, 800);
  assert.equal(info.guild.tech.attack, 2);
  assert.equal(info.guild.warehouse.find(x => x.defId === 513).count, 1);
  assert.equal(info.guild.myContribution, 1970);
  assert.equal(info.guild.techTree.length, 6);

  // 踢人：副会长可踢普通成员
  const kicked = social.kickMember(b.player, c.pid);
  assert.equal(kicked.ok, true);
  assert.equal(kicked.members.includes(c.pid), false);
  assert.equal(social.kickMember(b.player, b.pid).reason, 'cannot_kick_self');

  // 转让会长
  const tr = social.transferGuild(a.player, b.pid);
  assert.equal(tr.ok, true);
  assert.equal(tr.leaderPid, b.pid);
  assert.equal(tr.memberRanks[a.pid], 'member');
  assert.equal(social.transferGuild(a.player, a.pid).reason, 'not_leader');

  // 贡献榜（a 990 > b 300）
  const rank = social.contributionRank(b.player);
  assert.equal(rank.ok, true);
  assert.equal(rank.rows[0].pid, a.pid);
  assert.equal(rank.rows[0].contribution, 1970);
  assert.equal(rank.rows[0].rank, 1);
  assert.equal(rank.rows.find(x => x.pid === b.pid).contribution, 300);
});

test('国家：税率/国库/官职/外交/战争状态机与结算', () => {
  const a = newPlayer('n3-a', 5000);
  const b = newPlayer('n3-b', 5000);
  const c = newPlayer('n3-c', 5000);
  const outsider = newPlayer('n3-d', 5000);

  const n = social.createNation(a.player, `税收国${Date.now()}`);
  assert.equal(n.ok, true);
  assert.equal(social.joinNation(b.player, n.nation.id).ok, true);
  assert.equal(social.joinNation(c.player, n.nation.id).ok, true);
  const other = social.createNation(outsider.player, `邻国${Date.now()}`);
  assert.equal(other.ok, true);

  // 税率取所属国；无国家为 0
  assert.equal(social.setNationTax(a.player, 0.1).taxRate, 0.1);
  assert.equal(social.nationTaxFor(b.player), 0.1);
  assert.equal(social.nationTaxFor(outsider.player), 0);
  assert.equal(social.nationTaxFor(newPlayer('n3-none').player), 0);

  // 收税入国库
  const tax = social.collectTax(n.nation.id, 250);
  assert.equal(tax.ok, true);
  assert.equal(tax.treasury, 250);
  assert.equal(social.treasuryInfo(n.nation.id).treasury, 250);

  // 官职：仅国王可任命
  assert.equal(social.appointOfficer(a.player, b.pid, 'chancellor').ok, true);
  assert.equal(social.nationRank(b.player), 'chancellor');
  assert.equal(social.appointOfficer(b.player, c.pid, 'general').reason, 'not_leader');
  assert.equal(social.appointOfficer(a.player, b.pid, 'king').reason, 'bad_role');

  // 国库发放：丞相可发，普通成员不可
  const grant = social.grantTreasury(b.player, c.player, 100);
  assert.equal(grant.ok, true);
  assert.equal(grant.treasury, 150);
  assert.equal(c.player.gold, 5100);
  assert.equal(social.grantTreasury(c.player, a.player, 10).reason, 'no_permission');

  // 外交：双向写入
  const hostile = social.setRelation(a.player, other.nation.id, 'hostile');
  assert.equal(hostile.ok, true);
  assert.equal(hostile.relation, 'hostile');
  assert.equal(social.relationOf(other.nation.id, n.nation.id), 'hostile');
  assert.equal(social.setRelation(b.player, other.nation.id, 'ally').ok, true);
  assert.equal(social.relationOf(other.nation.id, n.nation.id), 'ally');
  assert.equal(social.setRelation(c.player, other.nation.id, 'neutral').reason, 'no_permission');
  assert.equal(social.setRelation(a.player, other.nation.id, 'enemy').reason, 'bad_relation');

  // 宣战：会长/将军，储备金从国库冻结
  const decl = social.declareWar(a.player, other.nation.id, 100);
  assert.equal(decl.ok, true);
  assert.equal(decl.war.state, 'pending');
  assert.equal(decl.treasury, 50);
  assert.equal(social.declareWar(a.player, other.nation.id, 10).reason, 'already_at_war');

  // 丞相不能宣战
  assert.equal(social.declareWar(b.player, other.nation.id, 10).reason, 'no_permission');

  const warId = decl.war.id;
  const createdAt = decl.war.createdAt;
  // pending → prep → battle（注入 now）
  assert.equal(social.warInfo(warId, { now: createdAt }).state, 'prep');
  assert.equal(social.warInfo(warId, { now: createdAt + social.WAR_PREP_MS }).state, 'battle');
  assert.equal(social.warInfo(warId, { now: createdAt + social.WAR_PREP_MS + social.WAR_BATTLE_MS }).state, 'battle');

  assert.equal(social.settleWar(warId, 'n_not_exists').reason, 'bad_winner');
  const settled = social.settleWar(warId, n.nation.id, { now: createdAt + social.WAR_PREP_MS + 1000 });
  assert.equal(settled.ok, true);
  assert.equal(settled.war.state, 'settled');
  assert.equal(settled.war.winnerNationId, n.nation.id);
  assert.equal(settled.payout, 100);
  assert.equal(settled.treasury, 150, '攻击方胜：50 + 冻结的 100 储备金');
  assert.equal(settled.war.report.winnerNationId, n.nation.id);
  assert.equal(settled.war.report.loserNationId, other.nation.id);
  assert.equal(social.settleWar(warId, n.nation.id).reason, 'already_settled');

  const list = social.warList({ now: createdAt + 2000 });
  assert.ok(list.some(w => w.id === warId && w.state === 'settled'));

  const info = social.nationInfo(a.player);
  assert.equal(info.ok, true);
  assert.equal(info.nation.treasury, 150);
  assert.equal(info.nation.officers.length, 1);
  assert.equal(info.nation.myRank, 'leader');
  assert.equal(info.nation.diplomacy[other.nation.id], 'ally');
});

test('拍卖：竞价加价 / 超价退款 / 一口价 / 到期结算 / 5% 税', () => {
  auction.setPlayerResolver(id => accounts.findPlayer(id));
  const seller = newPlayer('auc3-s', 0);
  const a = newPlayer('auc3-a', 1000);
  const b = newPlayer('auc3-b', 1000);
  const now = Date.now();
  seller.player.bag.push({ uid: `auc3-${Date.now()}`, defId: 513, count: 10 });

  // 固定价保持兼容：50 成交，5% 税系统回收（此时卖家无国家）
  const fixed = auction.sell(seller.player, { defId: 513, count: 1, price: 50, now });
  assert.equal(fixed.ok, true);
  assert.equal(fixed.listing.mode, 'fixed');
  assert.equal(fixed.listing.endAt, now + 24 * 60 * 60 * 1000);
  const bought = auction.buy(a.player, seller.player, fixed.listing.id, { now });
  assert.equal(bought.ok, true);
  assert.equal(a.player.gold, 950, '金币价 50（税在银/铜）');
  assert.equal(seller.player.gold, 50, '卖家拿挂牌价全款');
  assert.deepEqual(bought.tax, { gold: 0, silver: 25, copper: 0 }, '5% 税=25 银');

  // 竞价单
  const auc = auction.sell(seller.player, {
    defId: 513, count: 1, mode: 'auction', startPrice: 100,
    minIncrement: 10, buyoutPrice: 500, now,
  });
  assert.equal(auc.ok, true);
  const id = auc.listing.id;
  assert.equal(auc.listing.mode, 'auction');
  assert.equal(auc.listing.price, 100);
  assert.equal(auc.listing.minIncrement, 10);
  assert.ok(auc.listing.remainingMs > 23 * 60 * 60 * 1000);

  const open = auction.list({ status: 'open', now }).find(x => x.id === id);
  assert.ok(open.remainingMs > 0);

  // A 100 领先
  assert.equal(auction.bid(a.player, id, 100, { now }).ok, true);
  assert.equal(a.player.gold, 850);
  assert.equal(auction.bid(b.player, id, 105, { now }).reason, 'bid_too_low');

  // B 110 超价，A 的 100 退回
  const b2 = auction.bid(b.player, id, 110, { now });
  assert.equal(b2.ok, true);
  assert.equal(b2.refundedPid, a.pid);
  assert.equal(b2.refundedAmount, 100);
  assert.equal(a.player.gold, 950);
  assert.equal(b.player.gold, 890);

  assert.equal(auction.bid(seller.player, id, 120, { now }).reason, 'own_listing');
  const fixed2 = auction.sell(seller.player, { defId: 513, count: 1, price: 50, now });
  assert.equal(auction.bid(b.player, fixed2.listing.id, 200, { now }).reason, 'not_auction');

  const hist = auction.bidHistory(id);
  assert.equal(hist.length, 2);
  assert.equal(hist[1].amount, 110);

  // 卖家入国后，一口价税入国库：A 500 买断，B 的 110 退回
  const nat = social.createNation(seller.player, `拍卖国${Date.now()}`);
  assert.equal(nat.ok, true);
  const bo = auction.buyout(a.player, id, { now });
  assert.equal(bo.ok, true);
  assert.deepEqual(bo.tax, { gold: 0, silver: 250, copper: 0 }, '一口价税加在银币');
  assert.equal(bo.net, 500);
  assert.equal(bo.refundedPid, b.pid);
  assert.equal(bo.refundedAmount, 110);
  assert.equal(a.player.gold, 450);
  assert.equal(b.player.gold, 1000);
  assert.equal(seller.player.gold, 50 + 500, '卖家拿一口价全款');
  const tre = social.treasuryInfo(nat.nation.id);
  assert.equal(tre.treasury, 0, '税在银币上');
  assert.equal(tre.silver, 250);
  assert.equal(itemCount(a.player, 513) >= 1, true);

  // 到期无出价 → 退回卖家
  const before = itemCount(seller.player, 513);
  const noBid = auction.sell(seller.player, {
    defId: 513, count: 1, mode: 'auction', startPrice: 100, endAt: now + 1000, now,
  });
  const exp = auction.settleExpired(now + 2000);
  const noBidRow = exp.settled.find(x => x.listingId === noBid.listing.id);
  assert.equal(noBidRow.outcome, 'expired');
  assert.equal(itemCount(seller.player, 513), before, '物品退回卖家');

  // 到期有出价 → 成交，卖家全款，出价时买家已付税入国库
  const expAuc = auction.sell(seller.player, {
    defId: 513, count: 1, mode: 'auction', startPrice: 100,
    minIncrement: 10, endAt: now + 1000, now,
  });
  assert.equal(auction.bid(b.player, expAuc.listing.id, 100, { now }).ok, true);
  assert.equal(b.player.gold, 900);
  const sellerGoldBefore = seller.player.gold;
  const treasuryBefore = social.treasuryInfo(nat.nation.id);
  const exp2 = auction.settleExpired(now + 2000);
  const soldRow = exp2.settled.find(x => x.listingId === expAuc.listing.id);
  assert.equal(soldRow.outcome, 'sold');
  assert.equal(soldRow.price, 100);
  assert.deepEqual(soldRow.tax, { gold: 0, silver: 50, copper: 0 }, '出价时买家已付 5% 银税');
  assert.equal(soldRow.net, 100);
  assert.equal(seller.player.gold, sellerGoldBefore + 100, '卖家拿最高出价全款');
  const treasuryAfter = social.treasuryInfo(nat.nation.id);
  assert.equal(treasuryAfter.treasury, treasuryBefore.treasury, '税不进金币国库');
  assert.equal(treasuryAfter.silver, treasuryBefore.silver + 50, '税进银币国库');
  assert.equal(itemCount(b.player, 513) >= 1, true);
});
