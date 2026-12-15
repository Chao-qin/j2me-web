// r=83 mode=1 国家总览（bf.a>0 才会读后续字段）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleNationText, handleNationInfo } from '../src/handlers.js';
import { nationOverviewResponse } from '../src/protocol.js';
import * as social from '../src/social.js';

class DIS {
  constructor(b) { this.b = b; this.p = 0; }
  u8() { return this.b.readUInt8(this.p++); }
  i16() { const v = this.b.readInt16BE(this.p); this.p += 2; return v; }
  i32() { const v = this.b.readInt32BE(this.p); this.p += 4; return v; }
  i64() { const v = this.b.readBigInt64BE(this.p); this.p += 8; return v; }
  utf() { const n = this.b.readUInt16BE(this.p); this.p += 2; const s = this.b.subarray(this.p, this.p + n).toString('utf8'); this.p += n; return s; }
}

function parseOverview(buf) {
  const d = new DIS(buf);
  const o = { head: d.u8(), mode: d.u8(), status: d.i16(), a: d.i32() };
  if (o.a > 0) {
    o.h = d.u8(); o.b = d.utf(); o.k0 = d.utf();
    o.t = d.i32(); o.u = d.i32(); o.v = d.i32(); o.w = d.i32();
    o.x = d.i32(); o.y = d.i32(); o.z = d.i32(); o.A = d.i32(); o.B = d.i32();
    o.C = d.u8(); o.e = d.i32(); o.f = d.i32(); o.g = d.i32(); o.D = d.u8();
    o.c = d.i16(); o.d = d.i32(); o.N = d.i64();
    o.E = d.utf(); o.F = d.utf(); o.G = d.utf(); o.H = d.utf(); o.I = d.utf(); o.J = d.utf(); o.K = d.utf();
    o.l = d.i32(); o.m = d.u8(); o.n = d.u8(); d.i32();
    o.o = d.utf(); o.p = d.i32(); o.q = d.utf(); o.r = d.i32(); o.s = d.i32();
  }
  o.consumed = d.p; o.total = buf.length;
  return o;
}

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `总${t.slice(-6)}`, {}).player;
}

test('r=83 mode=1 国家总览：字段不再全 0，a=numId/名称/公告/皇帝/税率', () => {
  const king = newPlayer('ov');
  const created = social.createNation(king, `总览国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  social.setNationMessage(king, '总览公告');
  social.setNationEnterFee(king, 500);
  social.setNationTax(king, 0.1);
  const buf = handleNationText({ pid: String(king.id), type: '1' });
  const o = parseOverview(buf);
  assert.equal(o.head, 83);
  assert.equal(o.mode, 1);
  assert.equal(o.consumed, o.total, '字节必须恰好消费完');
  assert.equal(o.a, social.nationNumId(social.nationOf(king)));
  assert.equal(o.b, created.nation.name);
  assert.equal(o.k0, '总览公告');
  assert.equal(o.e, 500, '进入费用');
  assert.equal(o.E, king.name, '皇帝名');
  assert.equal(o.K, king.name, '创建者');
  assert.equal(o.C, 10, 'C = 税率 10%');
  assert.equal(o.D, 1, 'D = 国家等级');
  assert.equal(o.c, Number(social.nationOf(king).treasury) + 100, 'c = 国力 = 国库 + 成员×100');
});

test('r=83 mode=1 无国家：a=0 且只发 8 字节', () => {
  const b = nationOverviewResponse(null);
  assert.equal(b.length, 8);
  assert.equal(b.readInt32BE(4), 0);
});
test('r=83 mode=3 国家文本：5 行都有内容（公告/税率/入境费不再空）', () => {
  const king = newPlayer('txt');
  const created = social.createNation(king, `文本国${Date.now()}`);
  assert.equal(created.ok, true);
  social.setNationMessage(king, '文本公告');
  social.setNationEnterFee(king, 321);
  social.setNationTax(king, 0.05);
  const b = handleNationText({ pid: String(king.id), type: '3' });
  assert.equal(b[0], 83);
  assert.equal(b[1], 3);
  // 5 个 UTF 依次读
  let p = 4; const lines = [];
  for (let i = 0; i < 5; i++) {
    const n = b.readUInt16BE(p); p += 2;
    lines.push(b.subarray(p, p + n).toString('utf8')); p += n;
  }
  assert.equal(lines[0], created.nation.name);
  assert.ok(lines[1].includes(king.name));
  assert.ok(lines[2].includes('1'));
  assert.equal(lines[3], '公告：文本公告');
  assert.ok(lines[4].includes('5%') && lines[4].includes('321'));
  assert.equal(p, b.length);
});

test('r=84 尾字段 B/C = 国库金币/银币，不是成员数', () => {
  const king = newPlayer('ntail');
  const created = social.createNation(king, `国库国${Date.now()}`);
  assert.equal(created.ok, true);
  const n = social.nationOf(king);
  n.treasury = 12345;
  const b = handleNationInfo({ pid: String(king.id) });
  assert.equal(b[0], 84);
  assert.equal(b.readInt16BE(3), 1, '1 行成员');
  // 跳过 1 行：i32 a + UTF b + i32 i/e/f/g
  let p = 5;
  p += 4; const len = b.readUInt16BE(p); p += 2 + len; p += 16;
  p += 1 + 1; // n2, by2
  assert.equal(b.readInt32BE(p), 12345, 'B = treasury');
  assert.equal(b.readInt32BE(p + 4), 0, 'C = silver');
});

test('r=83 mode1 战争状态：l>0、敌对国名、攻/守角色 m/n', () => {
  const a = newPlayer('wara');
  const b = newPlayer('warb');
  const na = social.createNation(a, `战A${Date.now()}`);
  const nb = social.createNation(b, `战B${Date.now()}`);
  assert.equal(na.ok && nb.ok, true);
  const w = social.declareWar(a, nb.nation.id, 0);
  assert.equal(w.ok, true, JSON.stringify(w));

  const oa = parseOverview(handleNationText({ pid: String(a.id), type: '1' }));
  assert.equal(oa.l, 1, 'l>0 才有战争状态');
  assert.equal(oa.m, 0, '攻方 m=0 → 宣战');
  assert.equal(oa.o, nb.nation.name, '敌对国名');

  const ob = parseOverview(handleNationText({ pid: String(b.id), type: '1' }));
  assert.equal(ob.l, 1);
  assert.equal(ob.n, 1, '守方 n=1 → 应战');
  assert.equal(ob.o, na.nation.name);
  social.settleWar(w.war.id, nb.nation.id);   // 清理：避免影响其它 r=27 无战争用例
});

test('r=84 type=2 申请列表：返回 applicants，tail n2=2', () => {
  const king = newPlayer('appk');
  const applicant = newPlayer('appu');
  const created = social.createNation(king, `申请国${Date.now()}`, { joinMode: 'approval' });
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(social.applyNation(applicant, created.nation.id).ok, true);

  const b = handleNationInfo({ pid: String(king.id), type: '2', page: '1' });
  assert.equal(b[0], 84);
  const count = b.readInt16BE(3);
  assert.equal(count, 1, '1 个申请者');
  let p = 5;
  assert.equal(b.readInt32BE(p), Number(applicant.id), 'a=申请者 pid');
  p += 4;
  const n = b.readUInt16BE(p); p += 2;
  assert.equal(b.subarray(p, p + n).toString('utf8'), applicant.name);
  p += n + 16;
  assert.equal(b[p], 2, 'n2=2 → 名称后缀「级」');
  assert.equal(b[p + 1], 1, 'by2=1 → 首领权限');

  const members = handleNationInfo({ pid: String(king.id), type: '1', page: '1' });
  assert.equal(members.readInt16BE(3), 1, '成员列表不含申请者');
});

test('bit9 实体带真实国家 id/名称/官阶/称号，不再读空字段', async () => {
  const { mapSegmentPayload } = await import('../src/handlers.js');
  const king = newPlayer('bx2');
  king.title = '大侠';
  const created = social.createNation(king, `实体国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  const b = mapSegmentPayload('bx2', 1, king.id);
  const n = b.readUInt16BE(0);
  assert.ok(n >= 1, '至少含自己');
  let p = 2;
  const readUtf = () => { const len = b.readUInt16BE(p); p += 2; const s = b.subarray(p, p + len).toString('utf8'); p += len; return s; };
  assert.equal(b.readInt32BE(p), Number(king.id)); p += 4;
  assert.equal(readUtf(), king.name);
  assert.equal(readUtf(), '大侠', 'bm = 称号');
  assert.equal(b.readUInt8(p), Number(king.level) || 1); p += 1;
  assert.equal(b.readInt32BE(p), social.nationNumId(social.nationOf(king))); p += 4;
  assert.equal(readUtf(), created.nation.name, 'bH = 国家名');
  assert.equal(b.readUInt8(p), 4, 'bI = 国王');
});
