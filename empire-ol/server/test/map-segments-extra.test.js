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

test('r=41 战绩/贡献字段明确保持 0（无服务端统计源）', async () => {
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
  assert.equal(aA, 0);
  assert.equal(ar, 0, 'c(95) 国家贡献度：无统计源，保持 0');
  assert.equal(aE, 0, 'c(98) 胜利次数：无统计源，保持 0');
  assert.equal(aF, 0, 'c(99) 杀敌次数：无统计源，保持 0');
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
