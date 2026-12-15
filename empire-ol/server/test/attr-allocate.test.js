// 属性点分配（ce type12 e=4..9）+ playerEntity 六维顺序。
//
// 客户端证据：
//   cp 窗口「Distribution of attribute points」确认时把 6 个增量一次发出：
//   `ce.b((byte)4/5/9/8/7/6, (short)0, pid, delta)`（bi.java:16956-16999）。
//   e 就是属性 id：av.c(4..9)=av.d(580..585)=力量/体质/智力/意志/敏捷/灵巧。
//   playerEntity 的 N/O/R/S/Q/P 必须按 c(4/5/8/9/7/6) 的顺序写。
import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatchCommands } from '../src/activities.js';
import { playerEntity } from '../src/protocol.js';

const cmd = (e, m) => ({ type: 12, fields: { e, m } });

test('type12 e=4..9：按属性 id 分配并扣属性点', () => {
  const p = { id: 'a1', name: '属', level: 1, attrPoints: 6, str: 10, vit: 10, intel: 10, wis: 10, agi: 10, dex: 10 };
  const r = dispatchCommands(p, [
    cmd(4, 2),  // 力量 +2
    cmd(5, 1),  // 体质 +1
    cmd(9, 3),  // 灵巧 +3
  ]);
  assert.equal(r.length, 3);
  assert.equal(r[0].field, 'str');
  assert.equal(r[2].field, 'dex');
  assert.equal(p.str, 12);
  assert.equal(p.vit, 11);
  assert.equal(p.dex, 13);
  assert.equal(p.attrPoints, 0, '6 点全部用完');
});

test('type12：点数不足拒绝；负增量退回点数', () => {
  const p = { id: 'a2', level: 1, attrPoints: 1, str: 10, vit: 10, intel: 10, wis: 10, agi: 10, dex: 10 };
  const bad = dispatchCommands(p, [cmd(4, 5)]);
  assert.equal(bad[0].ok, false);
  assert.equal(bad[0].reason, 'insufficient_attr_points');
  assert.equal(p.str, 10);
  const back = dispatchCommands(p, [cmd(8, -2)]);  // 敏捷 -2（客户端撤销分配）
  assert.equal(back[0].ok, true, JSON.stringify(back[0]));
  assert.equal(p.agi, 8);
  assert.equal(p.attrPoints, 3, '退回 2 点 + 原有 1 点');
});

test('playerEntity：N/O/R/S/Q/P = 力量/体质/敏捷/灵巧/意志/智力', () => {
  const b = playerEntity({
    id: 7, name: 'T',
    str: 11, vit: 12, agi: 13, dex: 14, wis: 15, intel: 16,
  });
  // [i32 id][N i16][O i16][R i16][S i16][Q i16][P i16]
  const vals = [];
  for (let i = 0; i < 6; i++) vals.push(b.readInt16BE(4 + i * 2));
  assert.deepEqual(vals, [11, 12, 13, 14, 15, 16]);
});