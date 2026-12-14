import test from 'node:test';
import assert from 'node:assert/strict';
import { world } from '../src/world.js';

test('P4：map.walk 显式覆盖优先于图块组 walk', () => {
  const map = {
    width: 2, height: 1, grid: [[0, 0]],
    tiles: [{ id: 1, cols: 2, rows: 1, walk: true }],
    walk: [[false, true]],
  };
  assert.equal(world.isWalkable(map, 0, 0), false);
  assert.equal(world.isWalkable(map, 1, 0), true);
});

test('没有 map.walk 时退回图块组 walk', () => {
  const map = {
    width: 2, height: 1, grid: [[0, 1]],
    tiles: [{ id: 1, cols: 1, rows: 1, walk: true }, { id: 2, cols: 1, rows: 1, walk: false }],
  };
  assert.equal(world.isWalkable(map, 0, 0), true);
  assert.equal(world.isWalkable(map, 1, 0), false);
});
