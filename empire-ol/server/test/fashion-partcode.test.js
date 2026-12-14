import test from 'node:test';
import assert from 'node:assert/strict';
import * as items from '../src/items.js';
import { bxDetailEntity, bxListResponse } from '../src/protocol.js';

// P3：装备/时装 → partCode → bz 高字节。
// bz = (partCode << 8) | baseModel；bit8-15 给 partCode，bit30-31 仍是 face。

items.setCatalog([
  { id: 11001, name: '换色短剑', type: 12, level: 1, partCode: 5 },
  { id: 21001, name: '换色布衣', type: 13, level: 1, partCode: 9 },
]);

function newPlayer() {
  return { id: '1', name: 'T', level: 1, str: 10, vit: 10, bag: [], worn: {} };
}

test('partCode 由已穿戴装备提供，武器优先', () => {
  const p = newPlayer();
  const sword = items.addItem(p, 11001, 1);
  const armor = items.addItem(p, 21001, 1);
  items.equip(p, armor.uid);
  assert.equal(items.partCodeOf(p), 9);
  items.equip(p, sword.uid);
  assert.equal(items.partCodeOf(p), 5, '武器槽优先于护甲');
  const rows = items.equipRowsOf(p);
  assert.deepEqual(rows.map(r => [r.slot, r.partCode]), [[0, 5], [1, 9]]);
});

test('applyPartCode 只改 bit8-15，保留低字节模型与高位 face', () => {
  const bz = 0x40000007; // face=1，baseModel=7
  const next = items.applyPartCode(bz, 5);
  assert.equal(next, 0x40000507);
  assert.equal(items.applyPartCode(next, 0), 0x40000007, 'partCode 0 恢复默认部件');
});

test('卸下装备后 partCode 归零', () => {
  const p = newPlayer();
  const sword = items.addItem(p, 11001, 1);
  items.equip(p, sword.uid);
  assert.equal(items.partCodeOf(p), 5);
  items.unequip(p, { uid: sword.uid });
  assert.equal(items.partCodeOf(p), 0);
});

test('r=13 bit256 的 bz 高字节带 partCode', () => {
  const buf = bxListResponse([{
    id: 1, gender: 0, race: 0, klass: 0, face: 0,
    bz: items.applyPartCode(0, 5), x: 2, y: 2,
  }]);
  // [u16 count][i32 id][i32 bF][u8 x][u8 y][i32 bz]
  assert.equal(buf.readUInt16BE(0), 1);
  assert.equal(buf.readInt32BE(12), 0x00000500);
});

test('r=40/r=41 的 bxDetailEntity bz 高字节带 partCode', () => {
  const buf = bxDetailEntity({ id: 1, bz: items.applyPartCode(0, 9), gx: 8, gy: 6 });
  // [i32 id][i32 bF][u8 gx][u8 gy][i32 bz]
  assert.equal(buf.readInt32BE(10), 0x00000900);
});