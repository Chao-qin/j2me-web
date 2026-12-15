// 商店列表（r=76/108 → cb 条目）的三段价与扣费口径（12-13 收尾）。
// 证据：
//   cb 条目布局 ai.java:4027-4062：
//     bu + (i16 aj, utf ak, i8 al) ×3（材料） + i32 as, i32 at, i32 au（金/银/铜）
//   购买时客户端 `var5_110.as/at/au` 逐个扣减（ce.java:1419-1445），
//   即**价格就是这三个字段**，不是客户端自己拆。
//   服务端 shop.buy 用 shopItems.v1 作单价 → 必须与 as 一致，否则显示价与实扣价分裂。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { accounts, handleMerchant, handleShop } from '../src/handlers.js';
import { world } from '../src/world.js';
import * as shop from '../src/shop.js';
import { dispatchCommands } from '../src/activities.js';
import * as items from '../src/items.js';
import * as economy from '../src/economy.js';

const map = world.getMap(1);
const PACK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'content', 'world.v2.json');

function newPlayer(prefix, gold = 100000) {
  const un = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 4)}`).player;
  accounts.updatePlayer(p.id, { gold, level: 10 });
  return { pid: String(p.id), player: accounts.findPlayer(p.id) };
}



test('ce type15 e=1：j 是商店货架下标（不是 defId），按 shop id 解析后成交', () => {
  const a = newPlayer('shop-buy-card', 500);
  const orig = map.shopItems;
  map.shopItems = [
    { id: 513, name: '红宝石', v1: 100, n: 1, shopId: 1001 },
    { id: 46581, name: '交易卡', v1: 10, n: 1, shopId: 1001 },
  ];
  try {
    const before = Number(accounts.findPlayer(a.pid).gold);
    const out = dispatchCommands(a.player, [{
      type: 15, fields: { e: 1, f: 1, g: 1, i: 1001, j: 1 },
    }], { map });
    assert.equal(out.length, 1);
    const p2 = accounts.findPlayer(a.pid);
    assert.equal(Number(p2.gold), before - 10, '按货架第 2 件（交易卡）价格扣金币');
    assert.ok(items.bagRowsOf(p2).some(r => Number(r.id) === 46581), '背包里出现交易卡');
  } finally {
    map.shopItems = orig;
  }
});
test('荒村商店 1001 出售交易卡 46581（寄售/收购前置，ai.e(ai.g) 查 46581-46584）', () => {
  const w = JSON.parse(fs.readFileSync(PACK, 'utf8'));
  const card = w.catalogs.items.find(i => Number(i.id) === 46581);
  assert.ok(card, '目录应有交易卡 46581');
  assert.equal(card.type, 0, 'type=27 会被客户端当宠物渲染，交易卡用普通物品 0');
  const shop = w.catalogs.shops.find(s => Number(s.id) === 1001);
  assert.ok(shop.items.some(i => Number(i.itemId) === 46581), '商店 1001 上架交易卡');
});

test('r76 商店列表尾部三段价 = shopItems 单价（金），银/铜为 0', () => {
  const a = newPlayer('merchant-price');
  const resp = handleMerchant({ pid: a.pid, map: String(map.id), r: '76' });
  assert.equal(resp[0], 76, '响应头 76');
  assert.ok(resp.readInt32BE(1) > 0, '有商品时 status 必须 > 0（否则窗口不打开）');
  const count = resp.readUInt8(6);
  assert.ok(count >= 1, '至少一件商品');

  const rows = shop.listShop(map);
  const last = rows[rows.length - 1];
  // 最后一行以 (材料×3: i16+utf+i8) + 三段价 结尾；我们的材料全 0/空 → 9 字节
  const tail = resp.subarray(resp.length - 12);
  assert.equal(tail.readInt32BE(0), shop.priceOf(map, last.defId), 'as = 单价（金）');
  assert.equal(tail.readInt32BE(4), 0, 'at（银）= 0');
  assert.equal(tail.readInt32BE(8), 0, 'au（铜）= 0');
});

test('r=80&shop=1001：按商店 id 出商品（NPC 商店入口）', () => {
  const a = newPlayer('shop-entry');
  const resp = handleShop({ pid: a.pid, shop: '1001', type: '1' });
  assert.equal(resp[0], 80);
  // shopListResponse 结构：[u8 80][i32 shopId][u8 u][u8 n][...]
  const id = resp.readInt32BE(1);
  assert.equal(id, 1001, '必须回显商店 id（客户端 ai.j(n2) 用来判定农场店）');
  const n = resp.readUInt8(6);
  assert.ok(n >= 1, '至少应有 1 件商品');
});

test('r=80&shop=<自己 pid>：查看自己商店 = 背包行 + 自己 pid', () => {
  const a = newPlayer('shop-self');
  a.player.bag = [
    { uid: 'u1', defId: 20001, count: 3 },
    { uid: 'u2', defId: 10090, count: 1 },
  ];
  const resp = handleShop({ pid: a.pid, shop: a.pid, type: '1' });
  assert.equal(resp[0], 80);
  assert.equal(resp.readInt32BE(1), Number(a.pid), '回显自己的 pid → 客户端走 ai.g.bN 分支');
  const n = resp.readUInt8(6);
  assert.equal(n, 2, '背包两件都要出');
  // 第一行 bu：id(i16) slot(i16)；槽位必须 >=20（am.b 只扫 20..h）
  const id0 = resp.readInt16BE(7);
  const slot0 = resp.readInt16BE(9);
  assert.equal(id0, 20001);
  assert.ok(slot0 >= 20, `背包槽必须 >=20，实际 ${slot0}`);
});

test('显示价与实扣价一致（shop.buy 扣的就是 as）', () => {
  const a = newPlayer('merchant-charge');
  const rows = shop.listShop(map);
  const target = rows[0];
  const price = shop.priceOf(map, target.defId);

  const before = economy.moneyOf(a.player).gold;
  const res = shop.buy(a.player, map, { defId: target.defId, count: 1 });
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(economy.moneyOf(a.player).gold, before - price, '扣费必须等于展示的 as');
});
// ── 三段价 + 材料（cb.as/at/au、aj/al，ce.java:1419-1445）──────────────
test('r76 尾部三段价来自 as/at/au（金/银/铜），不是只认 v1', () => {
  const a = newPlayer('merchant-tri');
  const orig = map.shopItems;
  map.shopItems = [{ id: 91001, name: '三币商品', as: 10, at: 5, au: 3, n: 1, shopId: 9001 }];
  try {
    const resp = handleMerchant({ pid: a.pid, map: String(map.id), r: '76' });
    assert.equal(resp.readUInt8(6), 1, '一件商品');
    const tail = resp.subarray(resp.length - 12);
    assert.equal(tail.readInt32BE(0), 10, 'as（金）');
    assert.equal(tail.readInt32BE(4), 5, 'at（银）');
    assert.equal(tail.readInt32BE(8), 3, 'au（铜）');
    assert.deepEqual(shop.pricesOf(map, 91001), { gold: 10, silver: 5, copper: 3 });
  } finally {
    map.shopItems = orig;
  }
});

test('shop.buy：金/银/铜一次扣，材料 aj/al 校验并消耗', () => {
  const a = newPlayer('tri-buy', 0);
  const p = accounts.findPlayer(a.pid);
  economy.recordMoney(p, { gold: 10, silver: 5, copper: 3 });
  items.addItem(p, 20006, 2);
  const orig = map.shopItems;
  map.shopItems = [{ id: 91002, name: '三币材料商品', as: 10, at: 5, au: 3, n: 1, aj: 20006, ak: '矿洞水晶', al: 2 }];
  try {
    assert.deepEqual(shop.materialsOf(map, 91002), [{ defId: 20006, count: 2 }]);
    const r = shop.buy(p, map, { defId: 91002, count: 1 });
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.deepEqual(r.materials, [{ defId: 20006, count: 2 }]);
    assert.deepEqual(economy.moneyOf(p), { gold: 0, silver: 0, copper: 0 });
    assert.equal(items.findInBagByDefId(p, 20006), null, '材料被消耗');
    assert.equal(items.findInBagByDefId(p, 91002)?.count, 1);
  } finally {
    map.shopItems = orig;
  }
});

test('shop.buy：银币不足 / 材料不足都整体失败，不部分扣款', () => {
  const a = newPlayer('tri-fail', 0);
  const p = accounts.findPlayer(a.pid);
  economy.recordMoney(p, { gold: 10, silver: 4, copper: 3 });
  items.addItem(p, 20006, 1);
  const orig = map.shopItems;
  map.shopItems = [{ id: 91003, name: '三币材料商品', as: 10, at: 5, au: 3, n: 1, aj: 20006, al: 2 }];
  try {
    const poor = shop.buy(p, map, { defId: 91003, count: 1 });
    assert.equal(poor.ok, false);
    assert.equal(poor.reason, 'insufficient_material', '先校验材料（只有 1 个，需要 2）');
    assert.deepEqual(economy.moneyOf(p), { gold: 10, silver: 4, copper: 3 }, '未扣款');

    items.addItem(p, 20006, 1); // 材料够了，银币仍不足
    const noSilver = shop.buy(p, map, { defId: 91003, count: 1 });
    assert.equal(noSilver.ok, false);
    assert.equal(noSilver.reason, 'insufficient_silver');
    assert.deepEqual(economy.moneyOf(p), { gold: 10, silver: 4, copper: 3 }, '未扣款');
    assert.equal(items.findInBagByDefId(p, 20006).count, 2, '材料未消耗');
  } finally {
    map.shopItems = orig;
  }
});
