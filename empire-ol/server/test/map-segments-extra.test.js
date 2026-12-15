// r13 bit16 stats / bit23 timer / bit26 time 的段编码核对。
//
// 客户端证据：
//   bit16 (65536)   → ai.i(dis) @ ai.java:3202
//                     u8 n；每条 i16 id + u8 bC + u8 成员数 + 成员×(i16 + u8)
//                     bC>0 时 ai.N() 为真，通关后触发 33 号后续战斗（bi.java:11046）
//   bit23 (0x800000) → ai.n case 0x800000：先 readInt bJ，<=0 直接跳过
//   bit26 (0x4000000) → ai.n case 0x4000000：readInt aU，<=0 直接跳过
//                     （aU 只用于 bi.java:13658 的「You have not Home!」判断）
import test from 'node:test';
import assert from 'node:assert/strict';
import { mapSegmentPayload } from '../src/handlers.js';
import { world } from '../src/world.js';

test('bit16 stats 段：ai.i 逐字段可读，bC 原样下发', () => {
  const groups = world.getMap(1)?.monsterGroups || [];
  assert.ok(groups.length > 0, '地图 1 应有怪物组');
  const b = mapSegmentPayload('stats', 1, 1);
  let p = 0;
  const n = b.readUInt8(p++);
  assert.equal(n, groups.length);
  const parsed = [];
  for (let i = 0; i < n; i++) {
    const id = b.readInt16BE(p); p += 2;
    const bC = b.readUInt8(p++);
    const count = b.readUInt8(p++);
    const members = [];
    for (let k = 0; k < count; k++) {
      members.push({ id: b.readInt16BE(p), flag: b.readUInt8(p + 2) });
      p += 3;
    }
    parsed.push({ id, bC, members });
  }
  assert.equal(p, b.length, 'bit16 字节完全消费');
  assert.equal(parsed[0].id, groups[0].id);
  assert.equal(parsed[0].bC, Number(groups[0].bC) || 0, 'bC 原样下发（客户端 ai.N() 用它）');
  assert.deepEqual(parsed[0].members, groups[0].members.map(m => ({ id: m.id, flag: m.flag ?? 0 })));
});

test('bit23 timer / bit26 time：i32(0) 让解析器安全跳过', () => {
  for (const type of ['timer', 'time']) {
    const b = mapSegmentPayload(type, 1, 1);
    assert.equal(b.length, 4);
    const n = b.readInt32BE(0);
    assert.ok(n <= 0, `${type} 首字段 <=0 → 客户端 continue，不读后续字段`);
  }
});

test('r=41 战绩/贡献字段：新角色为 0（有统计后见 nation-overview）', async () => {
  const { accounts, handleProfile } = await import('../src/handlers.js');
  const t = `profstat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const pl = accounts.createPlayer(`uid-${t}`, `战绩${t.slice(-6)}`, {}).player;
  const b = handleProfile({ pid: String(pl.id) });
  let p = 3;
  // bxDetailEntity 标量块
  p += 4 + 4 + 1 + 1 + 4 + 4 + 4 + 1 + 1 + 4 + 4 + 1 + 1 + 1;
  const utf = () => { const n = b.readUInt16BE(p); p += 2; const s = b.subarray(p, p + n).toString('utf8'); p += n; return s; };
  utf(); utf(); p += 1 + 4; utf(); p += 1 + 1; // name/bm/lv/bG/bH/bI/bo
  const aA = b.readInt32BE(p); p += 4;          // 声望
  p += 1;                                        // bI
  const ar = b.readInt32BE(p); p += 4;          // 国家贡献度 c(95)
  p += 2;                                        // aH = 空串（未结婚）
  const aE = b.readInt32BE(p); p += 4;          // 胜利次数 c(98)
  const aF = b.readInt32BE(p); p += 4;          // 杀敌次数 c(99)
  assert.equal(aA, 0, 'c(96) 声望值：新角色无统计');
  assert.equal(ar, 0, 'c(95) 国家贡献度：新角色无统计');
  assert.equal(aE, 0, 'c(98) 胜利次数：新角色无统计');
  assert.equal(aF, 0, 'c(99) 杀敌次数：新角色无统计');
});
test('r13 player 实体：ar/aA/aE/aF 下发 player.stats', async () => {
  const { playerEntity } = await import('../src/protocol.js');
  const b = playerEntity({ id: 7, stats: { nationContrib: 3, rep: 9, wins: 4, kills: 5 }, farmPoints: 123 });
  // 偏移：id4 + 六维12 + hp4 + mp/skill/attr6 + lv1 + 5×i32(20) + M4 + aq8 + seed4 + bI1 = 64
  assert.equal(b.readInt32BE(47), 123, 'M = 农场点（bv.c(109)）');
  assert.equal(b.readInt32BE(64), 3, 'ar = 国家贡献度');
  assert.equal(b.readInt32BE(68), 9, 'aA = 声望值');
  assert.equal(b.readInt32BE(72), 4, 'aE = 胜利次数');
  assert.equal(b.readInt32BE(76), 5, 'aF = 杀敌次数');
});

test('bit21 notice：ai.v 无条件读第二个 u8，旧 1 字节会 EOF', () => {
  // 复刻 ai.v @ ai.java:5387-5409
  const parse = (b) => {
    let p = 0;
    const n = b.readUInt8(p++);
    const lines = [];
    for (let i = 0; i < n; i++) {
      const len = b.readUInt16BE(p); p += 2;
      lines.push(b.subarray(p, p + len).toString('utf8')); p += len;
    }
    const hasRecord = b.readUInt8(p++);   // ★ 无条件读取
    return { lines, hasRecord, consumed: p };
  };

  const empty = mapSegmentPayload('notice', 1, 1);
  assert.equal(empty.length, 2, '空公告也必须两个字节');
  const e = parse(empty);
  assert.deepEqual(e.lines, []);
  assert.equal(e.hasRecord, 0);
  assert.equal(e.consumed, empty.length);

  const m = world.getMap(1);
  const old = m.noticeText;
  m.noticeText = '全服公告';
  try {
    const b = mapSegmentPayload('notice', 1, 1);
    const got = parse(b);
    assert.deepEqual(got.lines, ['全服公告']);
    assert.equal(got.consumed, b.length);
  } finally {
    m.noticeText = old;
  }
});

test('bit20 resourceSegment：帧数按 short 个数，超过 85 组截断防溢出', async () => {
  const { resourceSegment } = await import('../src/protocol.js');
  const many = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, png: Buffer.from([1, 2, 3]) }));
  const b = resourceSegment(many);
  assert.equal(b.readUInt8(0), 85 * 3, 'u8 最多 255 个 short');
});

test('bit17 entities：ai.h 逐字段 + 外观表 u8 0 恰好消费完', () => {
  const b = mapSegmentPayload('entities', 1, 1);
  const defs = world.getMap(1)?.monsterDefs || [];
  assert.ok(defs.length > 0);
  let p = 0;
  const n = b.readUInt8(p++);
  assert.equal(n, defs.length);
  const first = defs[0];
  assert.equal(b.readInt16BE(p), first.id); p += 2;
  let len = b.readUInt16BE(p); p += 2;
  assert.equal(b.subarray(p, p + len).toString('utf8'), first.name); p += len;
  const bz = b.readInt32BE(p); p += 4;
  assert.equal(bz & 0xff, Number(first.bz) & 0xff, 'bz 低字节 = 模型');
  assert.equal(b.readInt32BE(p), Number(first.bA) || 0); p += 4;
  p += 4;                    // look/bt/bv/bw
  p += 1;                    // ax
  assert.equal(b.readInt32BE(p), Number(first.hp) ?? 100); p += 4;
  p += 2 + 2 + 1;            // mp / i / j
  p += 15 * 2;               // 15 个战斗属性 short
  p += 4 * 4;                // 4 组 (i16 + u8 + u8)
  p += 1 + 1 + 2;            // ay / az / C
  // 其余 def 用同一布局跳过
  function skipDef() {
    p += 2;
    const l = b.readUInt16BE(p); p += 2 + l;
    p += 4 + 4 + 4 + 1 + 4 + 2 + 2 + 1 + 15 * 2 + 4 * 4 + 1 + 1 + 2;
  }
  for (let i = 1; i < n; i++) skipDef();
  assert.equal(b.readUInt8(p), 0, '外观表空'); p += 1;
  assert.equal(p, b.length, 'bit17 字节完全消费');
});

test('bit19 fra propSegment：组数/帧表边界不溢出、v 为空的条目被过滤', async () => {
  const { propSegment } = await import('../src/protocol.js');
  // 200 个 prop：首字节是 short 数，最多 127*2=254
  const many = Array.from({ length: 200 }, (_, i) => ({ id: i + 1, frames: [{ j: 1, model: Buffer.from([1]) }] }));
  const b = propSegment(many, []);
  assert.equal(b.readUInt8(0), 254);

  // v 为空的 spriteArt 必须过滤：否则客户端 n4=0 continue 会把 u 长度当下一 id
  const art = [
    { id: 1, v: Buffer.alloc(0), u: Buffer.from([9, 9]) },
    { id: 2, v: Buffer.from([1, 2]), u: Buffer.from([3, 4]) },
  ];
  const c = propSegment([{ id: 5, frames: [{ j: 1, model: Buffer.from([7]) }] }], art);
  let q = 0;
  assert.equal(c.readUInt8(q), 2); q += 1;     // 1 组 × 2 shorts
  q += 2 + 2;                                   // id + mask
  const flen = c.readInt16BE(q); q += 2 + flen; // 帧数据
  assert.equal(c.readUInt8(q), 1, '只剩 1 条有效 spriteArt'); q += 1;
  assert.equal(c.readInt16BE(q), 2); q += 2;
  const vlen = c.readUInt8(q); q += 1;
  assert.deepEqual([...c.subarray(q, q + vlen)], [1, 2]); q += vlen;
  const ulen = c.readInt16BE(q); q += 2;
  assert.deepEqual([...c.subarray(q, q + ulen)], [3, 4]); q += ulen;
  assert.equal(q, c.length, 'propSegment 字节完全消费');
});

test('bit24 flag：无载荷（ai.n case 0x1000000 只置 bl=true）', () => {
  const b = mapSegmentPayload('flag', 1, 1);
  assert.equal(b.length, 0, 'flag 段没有字节，解析器也不读');
});

test('r=76/108 商店行：count 与实际下发行数一致（>127 截断）', async () => {
  const { merchantListResponse } = await import('../src/protocol.js');
  const rows = Array.from({ length: 200 }, (_, i) => ({
    id: 1000 + i, name: `商品${i}`, count: 1, slot: i,
    as: 10 + i, at: 0, au: 0,
  }));
  const all = merchantListResponse(76, rows);
  const cut = merchantListResponse(76, rows.slice(0, 127));
  assert.deepEqual(all, cut, 'count 与 payload 必须都是 127 行');
  assert.equal(all.readUInt8(6), 127);
});

test('r=76/108 状态字段：有商品时 M=1，客户端据此打开商店窗', async () => {
  const { merchantListResponse } = await import('../src/protocol.js');
  const b = merchantListResponse(108, [{ id: 1, name: 'x', count: 1, as: 5 }]);
  assert.equal(b[0], 108);
  assert.equal(b.readInt32BE(1), 1, 'M>0 才开窗');
  assert.equal(b.readUInt8(6), 1, '1 行');
});
