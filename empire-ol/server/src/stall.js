// 摆摊 / 玩家摊位（r=77 发布 + r=80 shop=<pid> 浏览 + ce type15 e=1 购买）
//
// 客户端证据：
//   bi.java:15914  背包/商店窗（cg j=12）选自己的物品 →「摆摊」(av.d(45))
//                  → 填写 数量/金/银/铜 → ai.d(String) = `r=77&sl=<hex>`
//   ai.java:1246   每件 = 12 字节：slot(u8) count(u8) gold(i16) silver(i16) copper(i16) defId(i32)
//   ai.java:4586   r=77 解析：状态<0 报错；成功 `ai.g.bn=3`（自己的摊位状态），
//                  行 = u8 n × (u8 slot,u8 count,i32×3 价) → 标记背包物品 Z
//   bi.java:16148  点击玩家 →「交易」(av.d(107)) → `ai.p(pid)` = r=80&shop=<pid>
//   bi.java:8802   r=80 行 = 摊位物品（bu + 三币价 V/W/X），ai.M=自己时 cg(13) 管理，
//                  否则 cg(10) 购买；购买 = `ce.b((byte)1,count,ai.u,ai.M,货架下标,pid)`
import * as items from './items.js';
import * as economy from './economy.js';
import * as push from './push.js';

const IDLE_MS = 60 * 60_000;

function ensure(player) {
  if (!player) return null;
  if (player.stall && Date.now() - Number(player.stall.at || 0) > IDLE_MS) {
    player.stall = null;
    player.bn = 0;
  }
  return player;
}

function countInBag(player, defId) {
  return (player?.bag || []).filter(r => Number(r.defId) === Number(defId))
    .reduce((a, r) => a + (Number(r.count) || 0), 0);
}

/** `sl` hex → [{slot,count,gold,silver,copper,defId}]（12 字节/条，非法截断即停）。 */
export function parseSl(hex) {
  const text = String(hex ?? '').trim();
  if (!text || !/^[0-9a-fA-F]+$/.test(text) || text.length % 24 !== 0) return [];
  const buf = Buffer.from(text, 'hex');
  const out = [];
  for (let p = 0; p + 12 <= buf.length; p += 12) {
    out.push({
      slot: buf.readUInt8(p),
      count: Math.max(1, buf.readUInt8(p + 1)),
      gold: Math.max(0, buf.readInt16BE(p + 2)),
      silver: Math.max(0, buf.readInt16BE(p + 4)),
      copper: Math.max(0, buf.readInt16BE(p + 6)),
      defId: buf.readInt32BE(p + 8),
    });
  }
  return out;
}

/** 发布/更新摊位（r=77）。返回响应行；空 sl 表示收摊。 */
export function open(player, sl) {
  if (!player) return { ok: false, reason: 'no_player', rows: [] };
  const recs = parseSl(sl);
  if (!recs.length) {
    player.stall = null;
    player.bn = 0;
    return { ok: true, rows: [] };
  }
  // 同 defId 合并数量上限以背包为准；只接受背包里真实存在的物品
  const out = [];
  for (const r of recs) {
    const have = countInBag(player, r.defId);
    if (!have) continue;
    const count = Math.min(r.count, have);
    if (count <= 0) continue;
    const exist = out.find(x => x.defId === r.defId);
    if (exist) exist.count = Math.min(have, exist.count + count);
    else out.push({ defId: r.defId, count, gold: r.gold, silver: r.silver, copper: r.copper, slot: r.slot });
  }
  player.stall = { items: out, at: Date.now() };
  player.bn = out.length ? 3 : 0;
  return { ok: true, rows: out };
}

/** r=77 响应：`[u8 77][i16 0][u8 n] + n×(slot,count,i32×3)`（ai.m @ ai.java:3352）。 */
export function openResponse(rows = []) {
  const parts = [Buffer.from([77, 0, 0]), Buffer.from([Math.min(rows.length, 127)])];
  for (const r of rows) {
    const b = Buffer.alloc(14);
    b.writeUInt8(r.slot & 0xff, 0);
    b.writeUInt8(r.count & 0xff, 1);
    b.writeInt32BE(r.gold | 0, 2);
    b.writeInt32BE(r.silver | 0, 6);
    b.writeInt32BE(r.copper | 0, 10);
    parts.push(b);
  }
  return Buffer.concat(parts);
}

/** r=80 摊位货架行（shopListResponse 用：bu + 三币价）。 */
export function shopRows(player) {
  ensure(player);
  const list = player?.stall?.items || [];
  return list.map((it, i) => {
    const def = items.catalogDef(it.defId);
    return {
      id: Number(it.defId), name: def.name || '', desc: def.desc || '',
      type: Number(def.type) || 0, count: Number(it.count) || 1, n: Number(it.count) || 1,
      slot: Number(it.slot ?? 20 + i),
      v1: Number(it.gold) || 0, v2: Number(it.silver) || 0, v3: Number(it.copper) || 0,
      shopId: Number(player.id) || 0,
    };
  });
}

/**
 * 买家从摊位购买（ce type15 e=1，i=卖家 pid、j=货架下标、f=数量）。
 * ★ 客户端 cg j=10 不做本地加减，这里**不能**在静默作用域执行：
 *   买家要收到 xalter_money* / ce type14 增量，卖家要收到 item/bag 增量。
 */
export function buy(buyer, seller, index, count = 1) {
  ensure(seller);
  if (!buyer || !seller) return { ok: false, reason: 'bad_args' };
  if (String(buyer.id) === String(seller.id)) return { ok: false, reason: 'self_trade' };
  const list = seller.stall?.items || [];
  const idx = Math.trunc(Number(index) || 0);
  const it = list[idx];
  if (!it) return { ok: false, reason: 'not_found' };
  const n = Math.max(1, Math.min(Math.trunc(Number(count) || 1), Number(it.count) || 1));
  const price = {
    gold: (Number(it.gold) || 0) * n,
    silver: (Number(it.silver) || 0) * n,
    copper: (Number(it.copper) || 0) * n,
  };
  const ref = `stall:${seller.id}:${buyer.id}:${idx}:${Date.now()}`;
  const pay = economy.recordMoney(buyer, {
    gold: -price.gold, silver: -price.silver, copper: -price.copper,
  }, { reason: 'stall_buy', ref: `${ref}:out` });
  if (!pay.ok) return pay;
  economy.recordMoney(seller, {
    gold: price.gold, silver: price.silver, copper: price.copper,
  }, { reason: 'stall_sell', ref: `${ref}:in` });

  const bagRow = (seller.bag || []).find(r => Number(r.defId) === Number(it.defId) && Number(r.count) > 0);
  if (bagRow) items.removeItem(seller, bagRow.uid, n);
  items.addItem(buyer, it.defId, n);

  it.count -= n;
  if (it.count <= 0) list.splice(idx, 1);
  if (!list.length) {
    seller.stall = null;
    seller.bn = 0;
  }
  return {
    ok: true, defId: Number(it.defId), count: n, price,
    name: items.catalogDef(it.defId).name || '',
  };
}

/**
 * 访客向摊主出售（cg j=10 的「出售」：`ce.b((byte)2,count,0,卖家pid,defId,pid)`）。
 * 价格按物品定义的基础价（金）付给访客；摊主金币不足则失败。
 */
export function sellToStall(visitor, owner, defId, count = 1) {
  ensure(owner);
  if (!visitor || !owner) return { ok: false, reason: 'bad_args' };
  if (String(visitor.id) === String(owner.id)) return { ok: false, reason: 'self_trade' };
  const id = Number(defId) || 0;
  const n = Math.max(1, Math.trunc(Number(count) || 1));
  const row = (visitor.bag || []).find(r => Number(r.defId) === id && Number(r.count) > 0);
  if (!row) return { ok: false, reason: 'not_in_bag' };
  const take = Math.min(n, Number(row.count) || 1);
  const def = items.catalogDef(id);
  const unit = Math.max(1, Number(def.price) || Number(def.value) || 1);
  const gold = unit * take;
  const pay = economy.recordMoney(owner, { gold: -gold }, {
    reason: 'stall_buy_item', ref: `stall:${owner.id}:${visitor.id}:${id}:${Date.now()}:out`,
  });
  if (!pay.ok) return pay;
  economy.recordMoney(visitor, { gold }, {
    reason: 'stall_sell_item', ref: `stall:${owner.id}:${visitor.id}:${id}:${Date.now()}:in`,
  });
  items.removeItem(visitor, row.uid, take);
  items.addItem(owner, id, take);
  return { ok: true, defId: id, count: take, gold, name: def.name || '' };
}

export function notifyBuy(buyer, seller, result) {
  if (!result?.ok) return;
  try {
    push.notify(seller.id, `摆摊售出：${result.name} ×${result.count}`, { name: '摆摊' });
    push.notify(buyer.id, `购得：${result.name} ×${result.count}`, { name: '摆摊' });
  } catch { /* ignore */ }
}
