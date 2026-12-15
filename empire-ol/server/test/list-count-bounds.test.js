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
import {
  inventorySegment, warehouseResponse, shopListResponse, skillDetailResponse,
  itemDetailResponse, auctionListResponse, gemListResponse, mapUpdateResponse,
  rankPairListResponse, zoneLoginResponse, skillInfoResponse, mapSwitchResponse,
  cfListResponse, baSegment, monsterGroupsSegment, monsterDefsSegment,
} from '../src/protocol.js';

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test('其余动态列表：200 行与截断到 127 行输出一致', () => {
  const cases = [
    ['inventory', n => inventorySegment(many(n, i => ({ defId: i + 1, count: 1 }))), 0],
    ['warehouse', n => warehouseResponse(3, many(n, i => ({ defId: i + 1, count: 1 }))), 4],
    ['shopList', n => shopListResponse(many(n, i => ({ defId: i + 1, name: `货${i}`, count: 1 })), 1), 6],
    ['skillDetail', n => skillDetailResponse(many(n, i => ({ a: i + 1, d: `技能${i}` })), 1), 6],
    ['itemDetail', n => itemDetailResponse(many(n, i => ({ defId: i + 1, name: `物${i}` })), 1, 1), 4],
    ['auction', n => auctionListResponse(many(n, i => ({ a: i + 1, c: `拍${i}` })), 0), 4],
    ['gem', n => gemListResponse({ rows: many(n, i => ({ a: i + 1, b: `宝石${i}` })) }), 4],
    ['mapUpdate', n => mapUpdateResponse(many(n, i => ({ a: 1, b: 2, c: i }))), 3],
    ['rankPair', n => rankPairListResponse(many(n, i => ({ a: i + 1, b: `名${i}` }))), 4],
    ['zoneLogin', n => zoneLoginResponse({ players: many(n, i => ({ id: i + 1, name: `人${i}` })) }), 5],
    ['skillInfo', n => skillInfoResponse(0, many(n, i => ({ a: i + 1, b: `技${i}` }))), 3],
    ['mapSwitch', n => mapSwitchResponse(1, many(n, i => ({ c: i + 1, g: `图${i}` }))), 3],
    ['cfList', n => cfListResponse(many(n, i => ({ a: i + 1, c: `战${i}` }))), 3],
  ];
  for (const [name, build, countAt] of cases) {
    const all = build(200);
    const cut = build(127);
    assert.deepEqual(all, cut, `${name}: 200 行应等同 127 行`);
    assert.equal(all.readUInt8(countAt), 127, `${name}: count=127`);
  }
});

test('怪物组/定义与 ba 嵌套动作：u8/u16 上限截断', () => {
  const groups = many(300, i => ({ id: i + 1, bC: 0, members: many(300, k => ({ id: k + 1 })) }));
  assert.deepEqual(monsterGroupsSegment(groups), monsterGroupsSegment(groups.slice(0, 255)));
  const defs = many(300, i => ({ id: i + 1, name: `怪${i}` }));
  assert.deepEqual(monsterDefsSegment(defs), monsterDefsSegment(defs.slice(0, 255)));
  const obj = (acts) => ({ id: 1, name: '物', actions: acts });
  const acts = many(300, i => ({ id: i + 1, name: `动作${i}` }));
  assert.deepEqual(baSegment([obj(acts)]), baSegment([obj(acts.slice(0, 255))]));
});
test('r=52/r=55 排行行：200 行 count 与 payload 一致、名称/数值可读', async () => {
  const { rankListResponse, rankRowsResponse } = await import('../src/protocol.js');
  const rows52 = many => Array.from({ length: many }, (_, i) => ({ a: i + 1, b: `名${i}` }));
  const a = rankListResponse(rows52(200));
  assert.equal(a.readInt32BE(3), 200, 'r=52 条数是 i32');
  const rows55 = many => Array.from({ length: many }, (_, i) => ({ id: i + 1, name: `名${i}`, value: 1000 + i }));
  const c = rankRowsResponse(rows55(200));
  assert.equal(c.readInt16BE(3), 200, 'r=55 条数是 i16');
  // 行尾可读：bz 数值在 UTF 之后
  let q = 5;
  for (let i = 0; i < 200; i++) {
    assert.equal(c.readInt32BE(q), i + 1); q += 4;
    const len = c.readUInt16BE(q); q += 2 + len;
    assert.equal(c.readInt32BE(q), 1000 + i); q += 4;
  }
  assert.equal(q, c.length, 'r=55 字节完全消费');
});
