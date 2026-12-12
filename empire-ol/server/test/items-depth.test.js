import test from 'node:test';
import assert from 'node:assert/strict';
import * as items from '../src/items.js';

// 目录：强化长剑（2 孔、80 耐久）、绑定剑、不可交易戒指、宝石、低上限强化剑
items.setCatalog([
  {
    id: 41010, name: '强化长剑', type: 12, level: 1,
    stats: { atk: 10 }, gemSlots: 2, maxDurability: 80, enhanceRate: 0.75,
  },
  { id: 41011, name: '脆弱短剑', type: 12, level: 1, stats: { atk: 5 }, maxEnhanceLevel: 1 },
  { id: 41020, name: '红宝石', type: 0, level: 1 },
  { id: 41030, name: '绑定长剑', type: 12, level: 1, bound: true },
  { id: 41031, name: '灵魂饰品', type: 16, level: 1, tradeable: false },
]);

function newPlayer(extra = {}) {
  return { id: 'i1', name: 'I', level: 1, gold: 1000, bag: [], worn: {}, ...extra };
}

test('addItem 支持 bound，绑定/非绑定不混堆；isTradeable 判定', () => {
  const p = newPlayer();
  const free = items.addItem(p, 41010, 1);
  const bound = items.addItem(p, 41010, 1, { bound: true });
  assert.equal(p.bag.length, 2, '绑定与普通物品分开堆叠');
  assert.equal(free.bound, false);
  assert.equal(bound.bound, true);
  assert.equal(bound.count, 1);

  assert.equal(items.isTradeable(free), true);
  assert.equal(items.isTradeable(bound), false);
  assert.equal(items.isTradeable(41010), true);
  // def 级 bound / tradeable=false
  const defBound = items.addItem(p, 41030, 1);
  assert.equal(defBound.bound, true);
  assert.equal(items.isTradeable(41030), false);
  assert.equal(items.isTradeable(41031), false);
  assert.equal(items.isTradeable(null), false);
});

test('equip 初始化 enhanceLevel/durability/gemSlots', () => {
  const p = newPlayer();
  const row = items.addItem(p, 41010, 1);
  const r = items.equip(p, row.uid);
  assert.equal(r.ok, true);
  assert.equal(row.enhanceLevel, 0);
  assert.equal(row.maxDurability, 80);
  assert.equal(row.durability, 80);
  assert.deepEqual(row.gemSlots, [0, 0]);

  const bx = items.equipRowsOf(p);
  assert.equal(bx.length, 1);
  assert.equal(bx[0].enhanceLevel, 0);
  assert.equal(bx[0].maxDurability, 80);
  assert.deepEqual(bx[0].gemSlots, [0, 0]);

  // 已初始化的耐久不会被再次 equip 重置
  row.durability = 12;
  items.equip(p, row.uid);
  assert.equal(row.durability, 12);
});

test('statsOf 每级强化 +5% 基础并四舍五入', () => {
  const def = items.catalogDef(41010);
  assert.equal(items.statsOf(def).atk, 10);
  assert.equal(items.statsOf(def, 1).atk, 11);  // 10 * 1.05 = 10.5 -> 11
  assert.equal(items.statsOf(def, 3).atk, 12);  // 10 * 1.15 = 11.5 -> 12
  assert.equal(items.statsOf({ stats: { maxHp: 100 } }, 2).maxHp, 110);
});

test('enhance 成功升级、失败只扣材料不降级，优先消耗强化石', () => {
  const p = newPlayer();
  const row = items.addItem(p, 41010, 1);
  items.equip(p, row.uid);

  const ok = items.enhance(p, row.uid, { rng: () => 0 });
  assert.equal(ok.ok, true);
  assert.equal(ok.success, true);
  assert.equal(ok.level, 1);
  assert.ok(ok.cost.gold > 0);
  assert.ok(p.gold < 1000);
  assert.equal(row.enhanceLevel, 1);

  const goldBefore = p.gold;
  const fail = items.enhance(p, row.uid, { rng: () => 0.99 });
  assert.equal(fail.ok, true);
  assert.equal(fail.success, false);
  assert.equal(fail.level, 1, '失败不降级');
  assert.ok(p.gold < goldBefore, '失败仍扣金币材料');

  // 有强化石时优先用石头，不再扣金币
  items.addItem(p, items.ENHANCE_STONE_ID, 1);
  const stoneGold = p.gold;
  const withStone = items.enhance(p, row.uid, { rng: () => 0 });
  assert.equal(withStone.ok, true);
  assert.equal(withStone.success, true);
  assert.equal(withStone.level, 2);
  assert.equal(withStone.cost.stone, items.ENHANCE_STONE_ID);
  assert.equal(p.gold, stoneGold, '用石头时不扣金币');
  assert.equal(items.findInBagByDefId(p, items.ENHANCE_STONE_ID), null, '石头已消耗');

  // 强化上限
  const capped = newPlayer();
  const weak = items.addItem(capped, 41011, 1);
  items.equip(capped, weak.uid);
  assert.equal(items.enhance(capped, weak.uid, { rng: () => 0 }).success, true);
  assert.equal(items.enhance(capped, weak.uid, { rng: () => 0 }).reason, 'max_enhance');
});

test('enhance/repair 校验金币与非装备', () => {
  const p = newPlayer({ gold: 0 });
  const row = items.addItem(p, 41010, 1);
  items.equip(p, row.uid);
  const poor = items.enhance(p, row.uid, { rng: () => 0 });
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'insufficient_gold');
  assert.equal(row.enhanceLevel, 0);

  const potion = items.addItem(p, 20001, 1);
  assert.equal(items.enhance(p, potion.uid).reason, 'not_equipment');
  assert.equal(items.repair(p, potion.uid, 0).reason, 'not_equipment');
  assert.equal(items.enhance(p, 'nope').reason, 'not_in_bag');
});

test('repair 拉满耐久并按传入费用扣金币；满耐久免费', () => {
  const p = newPlayer();
  const row = items.addItem(p, 41010, 1);
  items.equip(p, row.uid);
  row.durability = 20;

  const goldBefore = p.gold;
  const r = items.repair(p, row.uid, 30);
  assert.equal(r.ok, true);
  assert.equal(r.durability, 80);
  assert.equal(r.repaired, 60);
  assert.equal(r.cost, 30);
  assert.equal(p.gold, goldBefore - 30);

  const again = items.repair(p, row.uid, 30);
  assert.equal(again.ok, true);
  assert.equal(again.repaired, 0);
  assert.equal(again.cost, 0);
  assert.equal(p.gold, goldBefore - 30, '满耐久不收费');

  // 金币不足时不修
  row.durability = 1;
  p.gold = 5;
  const broke = items.repair(p, row.uid, 30);
  assert.equal(broke.ok, false);
  assert.equal(broke.reason, 'insufficient_gold');
  assert.equal(row.durability, 1);
});

test('socketGem/removeGem 消耗与返还宝石，孔满拒绝', () => {
  const p = newPlayer();
  const row = items.addItem(p, 41010, 1);
  items.equip(p, row.uid);
  items.addItem(p, 41020, 3);

  const g1 = items.socketGem(p, row.uid, 41020);
  assert.equal(g1.ok, true);
  assert.equal(g1.slot, 0);
  assert.equal(g1.gemSlots[0], 41020);
  assert.equal(items.findInBagByDefId(p, 41020).count, 2);

  const g2 = items.socketGem(p, row.uid, 41020);
  assert.equal(g2.ok, true);
  assert.equal(g2.slot, 1);
  assert.equal(items.findInBagByDefId(p, 41020).count, 1);

  const full = items.socketGem(p, row.uid, 41020);
  assert.equal(full.ok, false);
  assert.equal(full.reason, 'no_socket');

  const removed = items.removeGem(p, row.uid, 0);
  assert.equal(removed.ok, true);
  assert.equal(removed.gemDefId, 41020);
  assert.equal(row.gemSlots[0], 0);
  assert.equal(items.findInBagByDefId(p, 41020).count, 2, '宝石返还背包');

  assert.equal(items.removeGem(p, row.uid, 0).reason, 'no_gem');
  assert.equal(items.removeGem(p, row.uid, 9).reason, 'bad_slot');
  assert.equal(items.socketGem(p, row.uid, 99999).reason, 'no_gem');
});

test('强化后的装备加成进入 bonusOf / bu 行', () => {
  const p = newPlayer();
  const row = items.addItem(p, 41010, 1);
  items.equip(p, row.uid);
  row.enhanceLevel = 2;

  assert.equal(items.bonusOf(p).atk, Math.round(10 * 1.1));
  const bu = items.bagRowsOf(p)[0];
  assert.equal(bu.enhanceLevel, 2);
  assert.equal(bu.attr1Val, 11);
  assert.equal(bu.bound, false);
});
