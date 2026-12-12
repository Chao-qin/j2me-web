import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor } from '../src/handlers.js';
import { world } from '../src/world.js';
import * as shop from '../src/shop.js';
import { liveops } from '../src/liveopsStore.js';

function newPlayer(prefix, gold = 1000) {
  const un = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 4)}`).player;
  accounts.updatePlayer(p.id, { gold });
  return playerFor(p.id, world.getMap(1));
}

test('商店库存：stock 生效、卖完拒绝、按 restockSec 补货', () => {
  const map = { id: 99001, shopItems: [{ id: 20001, name: '药', v1: 10, n: 1, stock: 2, restockSec: 60 }] };
  delete liveops.state.shopStock;
  const p = newPlayer('stock');
  assert.equal(shop.buy(p, map, { defId: 20001, count: 1 }).ok, true);
  assert.equal(shop.buy(p, map, { defId: 20001, count: 1 }).ok, true);
  const out = shop.buy(p, map, { defId: 20001, count: 1 });
  assert.equal(out.ok, false);
  assert.equal(out.reason, 'out_of_stock');
  // 60s 后补满
  const later = shop.stockOf(map, map.shopItems[0], Date.now() + 61_000);
  assert.equal(later.count, 2);
});
