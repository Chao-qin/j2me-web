// 玩家摊位：r=77 发布 / r=80 浏览 / ce type15 e=1 买入 / e=2 向摊主出售。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor, handleStall, handleShop } from '../src/handlers.js';
import * as activities from '../src/activities.js';
import * as items from '../src/items.js';
import * as stall from '../src/stall.js';
import { goldOf, grantGold } from '../src/economy.js';
import { world } from '../src/world.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.createPlayer(`uid-${t}`, `摊${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  return acc;
}

function slHex(rows) {
  return rows.map(r => {
    const b = Buffer.alloc(12);
    b.writeUInt8(r.slot ?? 20, 0);
    b.writeUInt8(r.count ?? 1, 1);
    b.writeInt16BE(r.gold ?? 0, 2);
    b.writeInt16BE(r.silver ?? 0, 4);
    b.writeInt16BE(r.copper ?? 0, 6);
    b.writeInt32BE(r.defId, 8);
    return b.toString('hex');
  }).join('');
}

const deps = () => ({
  resolvePlayer: id => accounts.findPlayer(id),
  persist: () => {},
});

test('r=77 发布：行字节 = slot/count/i32×3，服务端 stall+bn=3', () => {
  const p = newPlayer('open');
  items.addItem(p, 20001, 3);
  const buf = handleStall({ pid: String(p.id), sl: slHex([{ slot: 24, count: 2, gold: 10, silver: 1, copper: 2, defId: 20001 }]) });
  assert.equal(buf[0], 77);
  assert.equal(buf.readInt16BE(1), 0);
  const n = buf[3];
  assert.equal(n, 1);
  assert.equal(buf[4], 24, 'slot');
  assert.equal(buf[5], 2, 'count');
  assert.equal(buf.readInt32BE(6), 10);
  assert.equal(buf.readInt32BE(10), 1);
  assert.equal(buf.readInt32BE(14), 2);
  const saved = accounts.findPlayer(p.id);
  assert.equal(saved.bn, 3);
  assert.equal(saved.stall.items[0].defId, 20001);
  assert.equal(saved.stall.items[0].count, 2);
});

test('r=80 shop=<摊主pid>：买家看到摊位物品 + 三币价（cg 10/13）', () => {
  const p = newPlayer('list');
  const buyer = newPlayer('list-buyer');
  items.addItem(p, 20001, 2);
  items.addItem(p, 20002, 1);
  handleStall({ pid: String(p.id), sl: slHex([
    { slot: 24, count: 2, gold: 15, silver: 0, copper: 0, defId: 20001 },
    { slot: 25, count: 1, gold: 0, silver: 3, copper: 0, defId: 20002 },
  ]) });
  // 买家（pid != 摊主）→ 直接返回摊位行，客户端 cg 10/13 原样渲染
  const buf = handleShop({ pid: String(buyer.id), shop: String(p.id), type: '1' });
  assert.equal(buf[0], 80);
  assert.equal(buf.readInt32BE(1), Number(p.id), '回显摊主 shop id');
  assert.equal(buf.readUInt8(6), 2, '两件摊位物品');
  // 首行 bu：id(i16) slot(i16) 名字… ；尾部三币价 V/W/X
  const tail = buf.subarray(buf.length - 12);
  assert.equal(tail.readInt32BE(4), 3, '第二件银价 = 3（v2）');
  // 摊主自己查看商店：客户端 ai.g @4758 会换成背包行（槽位 >=20）
  const own = handleShop({ pid: String(p.id), shop: String(p.id), type: '1' });
  assert.equal(own.readInt32BE(1), Number(p.id), '自己商店回显自己 pid');
});

test('r=80 shop=<无摊位玩家pid>：空列表，不回落到本地 NPC 商品', () => {
  const noStall = newPlayer('nostall');
  const buyer = newPlayer('nostall-buyer');
  const buf = handleShop({ pid: String(buyer.id), shop: String(noStall.id), type: '1' });
  assert.equal(buf[0], 80);
  assert.equal(buf.readInt32BE(1), Number(noStall.id), '回显请求的玩家 id');
  assert.equal(buf.readUInt8(6), 0, '没有摊位 → 0 件，不能是地图商店的货');
});

test('ce type15 e=1：买家扣三币，卖家得钱，物品转移；卖空后 bn=0', () => {
  const seller = newPlayer('sell');
  const buyer = newPlayer('buy');
  grantGold(buyer, 1000, { reason: 'test' });
  items.addItem(seller, 20001, 2);
  handleStall({ pid: String(seller.id), sl: slHex([{ slot: 24, count: 2, gold: 100, silver: 0, copper: 0, defId: 20001 }]) });
  const sellerGold = goldOf(seller);
  const buyerGold = goldOf(buyer);
  const out = activities.dispatchCommands(buyer, [{ type: 15, fields: { e: 1, i: seller.id, j: 0, f: 1 } }], deps());
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  assert.equal(goldOf(buyer), buyerGold - 100);
  assert.equal(goldOf(seller), sellerGold + 100);
  assert.ok((buyer.bag || []).some(r => Number(r.defId) === 20001 && r.count >= 1), '买家背包有物品');
  const savedSeller = accounts.findPlayer(seller.id);
  assert.equal(savedSeller.stall.items[0].count, 1, '摊位剩 1 件');
  // 买第二件 → 摊位空 → bn=0
  activities.dispatchCommands(buyer, [{ type: 15, fields: { e: 1, i: seller.id, j: 0, f: 1 } }], deps());
  const after = accounts.findPlayer(seller.id);
  assert.equal(after.bn, 0);
  assert.equal(after.stall, null);
});

test('ce type15 e=2：访客向摊主出售，摊主扣钱得物品', () => {
  const owner = newPlayer('owner');
  const visitor = newPlayer('visitor');
  grantGold(owner, 1000, { reason: 'test' });
  items.addItem(owner, 20001, 1);       // 有摊位即可
  handleStall({ pid: String(owner.id), sl: slHex([{ slot: 24, count: 1, gold: 1, silver: 0, copper: 0, defId: 20001 }]) });
  items.addItem(visitor, 20002, 1);
  const ownerGold = goldOf(owner);
  const visitorGold = goldOf(visitor);
  const out = activities.dispatchCommands(visitor, [{ type: 15, fields: { e: 2, i: owner.id, j: 20002, f: 1 } }], deps());
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  assert.ok(goldOf(visitor) > visitorGold, '访客得到金币');
  assert.ok(goldOf(owner) < ownerGold, '摊主付金币');
  assert.ok((owner.bag || []).some(r => Number(r.defId) === 20002), '摊主得到物品');
});
