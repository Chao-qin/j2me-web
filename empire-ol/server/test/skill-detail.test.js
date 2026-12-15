// r=79 技能详情：cm.a(bz) @ cm.java:380-450 的字段语义。
//
// 解析器 ai.c(byte[],Vector,StringBuffer) @ ai.java:2824：
//   [79][i32 status][u8 u][u8 n] + n×(bz + u8 w + i32 x/y/z)
//
// 窗口显示：
//   b=当前等级（0=未学习）、g=职业限制下标、h=需求角色等级、
//   o/x/y/z=费用(技能点/金币/银币/铜币)、q/r/s 与 t/u/v=两条效果。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleSkillDetail } from '../src/handlers.js';
import * as skills from '../src/skills.js';

function reader(b, start) {
  let p = start;
  return {
    get pos() { return p; },
    u8() { return b.readUInt8(p++); },
    i8() { return b.readInt8(p++); },
    i16() { const v = b.readInt16BE(p); p += 2; return v; },
    i32() { const v = b.readInt32BE(p); p += 4; return v; },
    utf() { const n = b.readUInt16BE(p); p += 2; const s = b.subarray(p, p + n).toString('utf8'); p += n; return s; },
  };
}

function readBz(r) {
  return {
    a: r.i16(), b: r.u8(), c: r.u8(), d: r.utf(), e: r.utf(),
    o: r.i16(), f: r.u8(), g: r.u8(), h: r.u8(), i: r.u8(),
    j: r.u8(), k: r.u8(), l: r.u8(), n: r.u8(),
    p: r.i16(), m: r.u8(), q: r.u8(), r: r.i16(),
    s: r.i8(), t: r.u8(), u: r.i16(), v: r.i8(),
  };
}

test('r=79：等级/需求等级/费用字段按 cm 语义下发', () => {
  const t = `skill79-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const p = accounts.createPlayer(`uid-${t}`, `技${t.slice(-6)}`, {}).player;
  p.skills = [{ id: 1, level: 2 }];

  const b = handleSkillDetail({ pid: String(p.id), type: '0' });
  assert.equal(b[0], 79);
  const status = b.readInt32BE(1);
  assert.ok(status >= 0);
  let q = 5;
  const u = b.readUInt8(q++);
  const n = b.readUInt8(q++);
  assert.equal(n, 1, '只学了一个技能');
  const r = reader(b, q);
  const row = readBz(r);
  const w = r.u8(); const x = r.i32(); const y = r.i32(); const z = r.i32();
  const def = skills.skillDef(1);

  assert.equal(row.a, 1);
  assert.equal(row.b, 2, 'b = 当前等级（不是 attackType）');
  assert.equal(row.g, 0, 'g = 无职业限制');
  assert.equal(row.h, def.reqLevel, 'h = 需求角色等级');
  assert.equal(row.o, def.upgradeCost ?? def.cost ?? 1, 'o = 费用(技能点)');
  assert.equal(x, 0, 'x = 金币费用');
  assert.equal(y, 0, 'y = 银币费用');
  assert.equal(z, 0, 'z = 铜币费用');
  assert.equal(row.q, def.power1, 'q = 效果1 id');
  assert.equal(row.r, def.powerValue1, 'r = 效果1 数值');
  assert.equal(row.s, -1, 's = 无子类型');
  assert.equal(row.t, def.power2, 't = 效果2 id');
  assert.equal(row.u, def.powerValue2, 'u = 效果2 数值');
  assert.equal(row.v, -1, 'v = 无子类型');
  assert.equal(w, 1, 'w = 已学习');
  assert.equal(u, 0, 'u 头部（请求 type）');
  assert.equal(r.pos, b.length, 'r=79 字节完全消费');
});

test('r=79：未学习技能 b=0，费用仍可显示', () => {
  const t = `skill79b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const p = accounts.createPlayer(`uid-${t}`, `技${t.slice(-6)}`, {}).player;
  const b = handleSkillDetail({ pid: String(p.id), type: '0' });
  let q = 5; q += 1;
  const n = b.readUInt8(q++);
  assert.ok(n > 1, '未学技能时下发全部定义');
  const r = reader(b, q);
  const row = readBz(r);
  assert.equal(row.b, 0, '未学习 → b=0');
  assert.ok(row.o >= 0, '费用(技能点) 仍有值');
  assert.equal(row.g, 0);
});
test('r=79：非默认 upgradeCost + 需求等级 + 效果，g 仍为 0（无职业限制）', () => {
  skills.setSkillDefs([{
    id: 9001, name: '测试技', kind: 'attack', attackType: 2,
    upgradeCost: 7, cost: 3, reqLevel: 5, maxLevel: 9, useMP: 11,
    power1: 60, powerValue1: 9, power2: 61, powerValue2: 4,
  }]);
  const t = `skill79c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const p = accounts.createPlayer(`uid-${t}`, `技${t.slice(-6)}`, {}).player;
  p.skills = [{ id: 9001, level: 3 }];

  const b = handleSkillDetail({ pid: String(p.id), type: '0' });
  let q = 5; q += 1;
  const n = b.readUInt8(q++);
  assert.equal(n, 1);
  const r = reader(b, q);
  const row = readBz(r);
  const w = r.u8(); const x = r.i32(); const y = r.i32(); const z = r.i32();
  assert.equal(row.b, 3, 'b = 当前等级');
  assert.equal(row.g, 0, 'g = 0（无职业限制）');
  assert.equal(row.h, 5, 'h = reqLevel');
  assert.equal(row.o, 7, 'o = upgradeCost 非默认值');
  assert.equal(x, 0); assert.equal(y, 0); assert.equal(z, 0);
  assert.equal(row.q, 60); assert.equal(row.r, 9);
  assert.equal(row.t, 61); assert.equal(row.u, 4);
  assert.equal(w, 1);
  assert.equal(r.pos, b.length);
});
