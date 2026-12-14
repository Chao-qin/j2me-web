// 商城分类（bi.a(short) 回落到 ai.p(s2) → r=80&shop=1..6）与外观时装 partCode。
// 客户端证据：av.java:510-524（商城子菜单 av.a(false) 的 6 个分类 + 时装商店）、
// bi.java:5915-5920（未知窗口码 → ai.p(s2)）、ai.java:1946（r=80 构造）、
// bx.java:744-748（bx.c() 用 bz>>8 作为 partCode）、ar.java:177-230（按 partCode 换部件）。
//
// 这些用例需要**内容包**（商城分类在家园图 121 上），所以本文件先把
// EMPIRE_CONTENT_FILE 指向 content/world.v2.json 再动态 import（每个测试文件独立进程）。
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.EMPIRE_CONTENT_FILE = new URL('../content/world.v2.json', import.meta.url).pathname;

const { accounts, playerFor, handleShop, handleMap } = await import('../src/handlers.js');
const activities = await import('../src/activities.js');
const items = await import('../src/items.js');
const { goldOf, grantGold } = await import('../src/economy.js');
const { world } = await import('../src/world.js');

// 服务端启动时由 index.js 注入物品目录（含 shops 里的新时装）；测试里手动做同样的事。
{
  const defs = [...(world.catalogs()?.items || []), ...(world.catalogs()?.equipment || [])];
  for (const m of world.allMaps() || []) {
    for (const list of [m.inventory, m.equipment, m.shopItems, m.warehouse]) {
      if (Array.isArray(list)) defs.push(...list);
    }
  }
  items.setCatalog(defs);
}

function newPlayer(tag = 'mall') {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const acc = accounts.createPlayer(`uid-${t}`, `商${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  return acc;
}

function shopMapOf({ shopId = 0, defId = 0 } = {}) {
  return (world.allMaps() || []).find(m => (m.shopItems || []).some(it =>
    (shopId && Number(it.shopId) === shopId) || (defId && Number(it.id ?? it.defId) === defId))) || null;
}

function deps(map) {
  return { map, shopMap: shopMapOf, isMap: id => (world.allMaps() || []).some(m => Number(m.id) === Number(id)) };
}

function buy(player, { shopId, shelf, count = 1, map = world.getMap(1) }) {
  return activities.dispatchCommands(
    player,
    [{ type: 15, fields: { e: 1, i: shopId, j: shelf, f: count } }],
    deps(map),
  )[0];
}

function parseShopFirstRow(buf) {
  assert.equal(buf[0], 80);
  // shopListResponse：[u8 80][i32 0][u8 u][u8 n][每条 bu + i32×3]
  const n = buf.readUInt8(6);
  // bu：i16 id + i16 slot + UTF 名字 …
  const defId = buf.readUInt16BE(7);
  const len = buf.readUInt16BE(11);
  const name = buf.subarray(13, 13 + len).toString('utf8');
  return { n, defId, name };
}

test('家园图 121 的 6 个商城分类都进了 shopItems（不再只取第一个 shop）', () => {
  const m = world.getMap(121);
  const ids = new Set((m.shopItems || []).map(x => Number(x.shopId)));
  for (const sid of [1, 2, 3, 4, 5, 6]) assert.ok(ids.has(sid), `shop ${sid} 缺失`);
  const fashion = (m.shopItems || []).filter(x => Number(x.shopId) === 6);
  assert.deepEqual(fashion.map(x => Number(x.id)), [11001, 11002, 11003]);
});

test('r=80 shop=6 只回时装商店的 3 件，不混入其它分类', () => {
  const p = newPlayer('list');
  const buf = handleShop({ r: '80', pid: String(p.id), shop: '6', map: '1' });
  const got = parseShopFirstRow(buf);
  assert.equal(got.n, 3);
  assert.equal(got.defId, 11001);
  assert.equal(got.name, '时装·赤焰');
});

test('玩家在 1 号图也能从商城 6 按货架下标购买（shopMap 反查）', () => {
  const p = newPlayer('buyer');
  grantGold(p, 5000, { reason: 'test' });
  const before = goldOf(p);
  const res = buy(p, { shopId: 6, shelf: 1 });
  assert.ok(res, '购买有结果');
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(goldOf(p), before - 900, '第二件 900 金');
  assert.ok((p.bag || []).some(r => Number(r.defId) === 11002), '时装进背包');
});

test('穿戴时装后 partCode 生效：写入 bz 的 bit8-15（bx.k()）', () => {
  const p = newPlayer('wear');
  grantGold(p, 5000, { reason: 'test' });
  const res = buy(p, { shopId: 6, shelf: 2 });   // 坐骑·踏雪 partCode 3
  assert.equal(res.ok, true, JSON.stringify(res));
  const row = (p.bag || []).find(r => Number(r.defId) === 11003);
  assert.ok(row);
  const eq = items.equip(p, row.uid);
  assert.equal(eq.ok, true, JSON.stringify(eq));
  assert.equal(eq.slot, 'necklace', '时装/坐骑占项链槽（客户端 e[] 槽 7，am.g(7) 只认 type 8）');
  assert.equal(items.partCodeOf(p), 3);
  const bz = items.applyPartCode(0x00000005, items.partCodeOf(p));
  assert.equal(bz, 0x00000305, 'partCode=3 → bit8-15 = 0x03，低位模型保留');
  assert.equal((bz >> 8) & 0xff, 3);
});

test('r13 bit4 背包段发角色自己的背包（买到的时装重登后仍在）', () => {
  const p = newPlayer('r13bag');
  grantGold(p, 5000, { reason: 'test' });
  const res = buy(p, { shopId: 6, shelf: 0 });   // 时装·赤焰 11001
  assert.equal(res.ok, true, JSON.stringify(res));
  // pid 走真实角色：r13 段必须包含刚买到的 11001
  const buf = handleMap({ map: '-1', b: '2304', pid: String(p.id) });
  assert.ok(buf.includes(Buffer.from([0x2a, 0xf9])), '背包段应包含 11001（时装·赤焰）');
});


test('客户端穿外观走 ce type14 e=2（不是丢弃）：服务端 worn 生效且 partCode 进 bz', () => {
  const p = newPlayer('ce-equip');
  grantGold(p, 5000, { reason: 'test' });
  const bought = buy(p, { shopId: 6, shelf: 0 });   // 时装·赤焰
  assert.equal(bought.ok, true, JSON.stringify(bought));
  const slot = 20 + (p.bag.findIndex(r => Number(r.defId) === 11001));
  // w.java:17049：ce.b(2, 0, amSlot, pid, defId) → type14 e=2 g=slot m=defId
  const out = activities.dispatchCommands(p, [{ type: 14, fields: { e: 2, f: 0, g: slot, m: 11001 } }], deps(world.getMap(1)));
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  assert.equal(out[0].kind, 'item_equip');
  assert.ok((p.bag || []).some(r => Number(r.defId) === 11001), '装备后物品仍在背包');
  assert.equal(items.partCodeOf(p), 1, '已穿戴 → partCode=1');
  // 卸下 e=3
  const off = activities.dispatchCommands(p, [{ type: 14, fields: { e: 3, f: 0, g: slot, m: 11001 } }], deps(world.getMap(1)));
  assert.equal(off[0].ok, true, JSON.stringify(off[0]));
  assert.equal(items.partCodeOf(p), 0);
});
