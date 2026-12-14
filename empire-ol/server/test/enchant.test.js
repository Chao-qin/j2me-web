// 附魔 / 消除附魔（ce type20 e=5/e=6）
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.EMPIRE_CONTENT_FILE = new URL('../content/world.v2.json', import.meta.url).pathname;

const { accounts, playerFor } = await import('../src/handlers.js');
const activities = await import('../src/activities.js');
const items = await import('../src/items.js');
const enchant = await import('../src/enchant.js');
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
  const acc = accounts.createPlayer(`uid-${t}`, `魔${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  return acc;
}
const slotOf = (p, defId) => 20 + p.bag.findIndex(r => Number(r.defId) === Number(defId));

test('e=5 附魔：装备行写入 ag/ah，卷轴消耗 1 张，bagRowsOf 能读回', () => {
  const p = newPlayer('apply');
  const sword = items.addItem(p, 10090, 1);
  items.addItem(p, 44001, 2);
  const itemId = Number(sword.defId);
  const scrollId = 44001;
  const out = activities.dispatchCommands(p, [{
    type: 20, fields: { e: 5, f: slotOf(p, itemId), g: slotOf(p, scrollId), i: itemId, j: scrollId },
  }], { persist: () => {} });
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  const row = p.bag.find(r => Number(r.defId) === itemId);
  assert.equal(row.enchantId, 54);
  assert.equal(row.enchantValue, 5);
  assert.equal(p.bag.find(r => Number(r.defId) === scrollId).count, 1, '卷轴 2→1');
  const bu = items.bagRowsOf(p).find(r => Number(r.id) === itemId);
  assert.equal(bu.enchantId, 54);
  assert.equal(bu.enchantValue, 5);
});

test('e=6 消除附魔：需要 46587，清空 ag/ah 并消耗卷轴', () => {
  const p = newPlayer('remove');
  const sword = items.addItem(p, 10090, 1);
  items.addItem(p, 44001, 1);
  items.addItem(p, 46587, 1);
  const itemId = Number(sword.defId);
  activities.dispatchCommands(p, [{
    type: 20, fields: { e: 5, f: slotOf(p, itemId), g: slotOf(p, 44001), i: itemId, j: 44001 },
  }], { persist: () => {} });
  const out = activities.dispatchCommands(p, [{
    type: 20, fields: { e: 6, f: slotOf(p, 46587), g: slotOf(p, itemId), i: 46587, j: itemId },
  }], { persist: () => {} });
  assert.equal(out[0].ok, true, JSON.stringify(out[0]));
  const row = p.bag.find(r => Number(r.defId) === itemId);
  assert.equal(row.enchantId, 0);
  assert.equal(row.enchantValue, 0);
  assert.equal(p.bag.find(r => Number(r.defId) === 46587), undefined, '消除卷轴被消耗');
});

test('没有卷轴/不是附魔卷轴时失败且不改装备', () => {
  const p = newPlayer('fail');
  items.addItem(p, 10090, 1);
  items.addItem(p, 20001, 1);          // 普通药品，不是卷轴
  const out = activities.dispatchCommands(p, [{
    type: 20, fields: { e: 5, f: slotOf(p, 10090), g: slotOf(p, 20001), i: 10090, j: 20001 },
  }], { persist: () => {} });
  assert.equal(out[0].ok, false);
  assert.ok(['not_scroll', 'not_in_bag', 'bad_scroll'].includes(out[0].reason));
  assert.equal(p.bag.find(r => Number(r.defId) === 10090).enchantId || 0, 0);
  assert.equal(enchant.REMOVE_SCROLL_ID, 46587);
});
