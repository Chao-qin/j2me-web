// 列表响应 count 与 payload 的一致性：客户端只读 count 条，编码器必须用同一截断列表。
//
// 证据：
//   r=47 / r=46type1 / r=45：`n2 = readByte()`（ai.j/ai.d/ai.e），>127 会变负数；
//   r=25：`n2 = readShort()`（ai.q），i16 上限 32767。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bvListResponse, mailListResponse, simplePlayerListResponse, warListResponse,
} from '../src/protocol.js';

const bvRows = n => Array.from({ length: n }, (_, i) => ({ id: 1000 + i, name: `佣${i}`, level: 1 }));
const mailRows = n => Array.from({ length: n }, (_, i) => ({ a: i + 1, c: `标题${i}` }));
const simpleRows = n => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `人${i}`, klass: 1, level: 1 }));

test('r=45 bvList：200 行与截断到 127 行输出一致', () => {
  const all = bvListResponse(45, bvRows(200));
  const cut = bvListResponse(45, bvRows(127));
  assert.deepEqual(all, cut);
  assert.equal(all.readUInt8(4), 127, 'count 字节 = 127');
});

test('r=47 aq：200 行与截断到 127 行输出一致', () => {
  const all = mailListResponse(mailRows(200), 47);
  const cut = mailListResponse(mailRows(127), 47);
  assert.deepEqual(all, cut);
  assert.equal(all.readUInt8(3), 127);
});

test('r=46 type1 玩家列表：count 与 payload 一致', () => {
  const all = simplePlayerListResponse(46, simpleRows(200));
  const cut = simplePlayerListResponse(46, simpleRows(127));
  assert.deepEqual(all, cut);
  assert.equal(all.readUInt8(4), 127);
});

test('r=25 国战列表：count 与 payload 一致（i16 上限）', () => {
  const rows = n => Array.from({ length: n }, (_, i) => ({ a: i + 1, i: `国${i}`, e: '敌', d: '12-14 12:00' }));
  const all = warListResponse(rows(300));
  const cut = warListResponse(rows(300));
  assert.deepEqual(all, cut);
  assert.equal(all.readInt16BE(1), 300, '<32767 不截断');
});