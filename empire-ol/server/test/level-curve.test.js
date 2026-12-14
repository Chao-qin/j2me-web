import test from 'node:test';
import assert from 'node:assert/strict';
import * as level from '../src/level.js';

test('内置经验表可用', () => {
  assert.equal(level.hasTable(), true);
  assert.ok(level.expToNext(1) > 0);
});

test('catalogs.levelCurve 覆盖经验表，空数组恢复内置', () => {
  const base1 = level.expToNext(1);
  level.setExpTable([{ level: 1, exp: 12345 }]);
  assert.equal(level.expToNext(1), 12345);
  assert.equal(level.expToNext(2), level.builtinExpTable()[2], '未覆盖的等级沿用内置');
  level.setExpTable([]);
  assert.equal(level.expToNext(1), base1);
});

test('applyExp 使用覆盖后的曲线', () => {
  level.setExpTable([{ level: 1, exp: 5 }, { level: 2, exp: 10 }]);
  const r = level.applyExp({ level: 1, exp: 4 }, 7);
  assert.equal(r.level, 2);
  assert.equal(r.exp, 6);
  level.setExpTable([]);
});
