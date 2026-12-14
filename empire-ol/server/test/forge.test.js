// 锻造（r=108 配方 + ce type15 e=7）：客户端 NPC 窗口码 4800..4899 → r=108。
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.EMPIRE_CONTENT_FILE = new URL('../content/world.v2.json', import.meta.url).pathname;

const { accounts, playerFor, handleForgeList, handleMerchant } = await import('../src/handlers.js');
const activities = await import('../src/activities.js');
const items = await import('../src/items.js');
const forge = await import('../src/forge.js');
const { goldOf, grantGold } = await import('../src/economy.js');
const { world } = await import('../src/world.js');

{
  const defs = [...(world.catalogs()?.items || []), ...(world.catalogs()?.equipment || [])];
  for (const m of world.allMaps() || []) {
    for (const list of [m.inventory, m.equipment, m.shopItems, m.warehouse]) {
      if (Array.isArray(list)) defs.push(...list);
    }
  }
  items.setCatalog(defs);
}

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.createPlayer(`uid-${t}`, `锻${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  return acc;
}

function parseR108(buf) {
  let p = 0;
  const head = buf.readUInt8(p++);
  const status = buf.readInt32BE(p); p += 4;
  p += 1;                       // u8 丢弃
  const n = buf.readUInt8(p++);
  const rows = [];
  for (let i = 0; i < n; i++) {
    const id = buf.readInt16BE(p); p += 2;
    p += 2;                     // slot
    let len = buf.readUInt16BE(p); p += 2; const name = buf.subarray(p, p + len).toString(); p += len;
    len = buf.readUInt16BE(p); p += 2 + len;   // desc
    p += 1 + 1 + 1;             // s / type / p
    p += 4 + 1 + 1 + 2;         // B / j / A / expire
    p += 1 + 2 + 1 + 2;         // attr1Id/Val + attr2Id/Val
    p += 4 + 1 + 1;             // count / o / reqLevel
    p += 2 * 6;                 // u v w x y z
    p += 1 + 2 + 1 + 2;         // attr3/4
    p += 1 + 1 + 1 + 1 + 2;     // durability / max / c / d / e
    const f = buf.readInt16BE(p); p += 2;   // f：>0 才跟 g/h
    if (f > 0) { p += 1; const l = buf.readUInt16BE(p); p += 2 + l; }
    p += 2 + 1 + 2;             // enchantId / value / extra
    p += 6;                     // case1：L(u8) M(i16) N(i16) O(u8)；本配方成品 type=12
    const mats = [];
    for (let k = 0; k < 3; k++) {
      const mid = buf.readInt16BE(p); p += 2;
      const l = buf.readUInt16BE(p); p += 2; const mn = buf.subarray(p, p + l).toString(); p += l;
      const mc = buf.readInt8(p); p += 1;
      mats.push({ id: mid, name: mn, count: mc });
    }
    const as = buf.readInt32BE(p); p += 4;
    const at = buf.readInt32BE(p); p += 4;
    const au = buf.readInt32BE(p); p += 4;
    rows.push({ id, name, mats, as, at, au });
  }
  return { head, status, rows, consumed: p, total: buf.length };
}

test('r=108 锻造列表：成品 + 3 组材料 + 三币价格，字节完全消费', () => {
  const got = parseR108(handleForgeList());
  assert.equal(got.head, 108);
  assert.ok(got.status > 0, 'status 必须 >0，否则客户端不打开锻造窗');
  assert.equal(got.consumed, got.total);
  const row = got.rows.find(r => r.id === 10093);
  assert.ok(row, '应有精铁剑配方');
  assert.equal(row.name, '精铁剑');
  assert.deepEqual(row.mats.slice(0, 2).map(m => [m.id, m.count]), [[513, 1], [514, 1]]);
  assert.equal(row.as, 500);
});

test('ce type15 e=7：扣材料 + 扣金币 + 产出成品', () => {
  const p = newPlayer('forge');
  grantGold(p, 1000, { reason: 'test' });
  items.addItem(p, 513, 1);
  items.addItem(p, 514, 1);
  const idx = forge.recipes().findIndex(r => Number(r.id) === 10093);
  assert.ok(idx >= 0);
  const beforeGold = goldOf(p);
  const count = id => (p.bag || []).filter(r => Number(r.defId) === id)
    .reduce((a, r) => a + (Number(r.count) || 0), 0);
  const gems = [count(513), count(514)];
  const out = activities.dispatchCommands(p, [{ type: 15, fields: { e: 7, i: 4801, j: idx } }], {
    resolvePlayer: id => accounts.findPlayer(id),
    persist: () => {},
  });
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  assert.equal(goldOf(p), beforeGold - 500);
  assert.equal(count(513), gems[0] - 1, '红宝石 -1');
  assert.equal(count(514), gems[1] - 1, '绿宝石 -1');
  assert.ok((p.bag || []).some(r => Number(r.defId) === 10093), '精铁剑进背包');
});

test('ce type15 e=7：材料不足/金币不足都整体失败，不改背包', () => {
  const p = newPlayer('forge-fail');
  grantGold(p, 0, { reason: 'test' });
  items.addItem(p, 513, 1);
  const idx = forge.recipes().findIndex(r => Number(r.id) === 10093);
  const out = activities.dispatchCommands(p, [{ type: 15, fields: { e: 7, i: 4801, j: idx } }], { persist: () => {} });
  assert.equal(out[0].ok, false);
  assert.ok(['missing_material', 'insufficient_gold'].includes(out[0].reason), JSON.stringify(out[0]));
  assert.ok((p.bag || []).some(r => Number(r.defId) === 513), '失败不扣材料');
  assert.equal((p.bag || []).some(r => Number(r.defId) === 10093), false);
});

test('r=76&shop=4001 合成列表：大还丹 = 金创药×2 + 200金', () => {
  const buf = handleMerchant({ r: '76', shop: '4001', pid: '1' });
  assert.equal(buf[0], 76);
  assert.ok(buf.readInt32BE(1) > 0);
  const rows = forge.synthRows();
  const rec = rows.find(r => Number(r.id) === 20003);
  assert.ok(rec, '应包含大还丹配方');
  assert.equal(rec.aj, 20001);
  assert.equal(rec.al, 2);
  assert.equal(rec.as, 200);
});

test('ce type15 e=6（合成）：扣材料+金币，产出大还丹', () => {
  const p = newPlayer('synth');
  grantGold(p, 1000, { reason: 'test' });
  items.addItem(p, 20001, 3);
  const idx = forge.synthRecipes().findIndex(r => Number(r.id) === 20003);
  assert.ok(idx >= 0);
  const beforeGold = goldOf(p);
  const count = id => (p.bag || []).filter(r => Number(r.defId) === id)
    .reduce((a, r) => a + (Number(r.count) || 0), 0);
  const before = count(20001);
  const out = activities.dispatchCommands(p, [{ type: 15, fields: { e: 6, i: 4001, j: idx, f: 0 } }], {
    resolvePlayer: id => accounts.findPlayer(id), persist: () => {},
  });
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  assert.equal(goldOf(p), beforeGold - 200);
  assert.equal(count(20001), before - 2);
  assert.ok((p.bag || []).some(r => Number(r.defId) === 20003), '大还丹进背包');
});
