// r=96 宝石合成：客户端真实请求是 `ai.e(row.a, row.d)` @ ai.java:2573 →
//   `r=96&pid=&hid=<row.a>&type=<row.d>`，其中 row.a = type*100+level（列表编码），
//   row.d = 拥有数量。旧实现只认 `op=combine`，点合成永远只刷新列表。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleGem } from '../src/handlers.js';
import * as gems from '../src/gems.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `宝${t.slice(-6)}`, {}).player;
}

function parse(b) {
  assert.equal(b[0], 96);
  const status = b.readInt16BE(1);
  const by2 = b.readUInt8(3);
  let p = 4;
  const out = { status, by2 };
  if (by2 === 0) {
    const n = b.readUInt8(p++);
    out.rows = [];
    for (let i = 0; i < n; i++) {
      const a = b.readInt32BE(p); p += 4;
      const len = b.readUInt16BE(p); p += 2;
      const name = b.subarray(p, p + len).toString('utf8'); p += len;
      const d = b.readUInt8(p++);
      out.rows.push({ a, name, d });
    }
  } else {
    out.a = b.readInt32BE(p); p += 4;
    for (const k of ['b', 'c']) {
      const len = b.readUInt16BE(p); p += 2;
      out[k] = b.subarray(p, p + len).toString('utf8'); p += len;
    }
  }
  out.consumed = p;
  out.total = b.length;
  return out;
}

test('r=96 客户端合成请求：hid=type*100+level、type=数量 → 3 颗升 1 颗', () => {
  const p = newPlayer('gem-ok');
  gems.add(p, 1, 1, 3);
  const r = parse(handleGem({ pid: String(p.id), hid: '101', type: '3' }));
  assert.equal(r.status, 0);
  assert.equal(r.by2, 1, '合成结果走单条弹框');
  assert.equal(r.a, 102, '红1(101) → 红2(102)');
  assert.equal(r.c, '合成成功');
  assert.equal(r.consumed, r.total, '字节恰好消费完');

  const lv1 = gems.list(p).find(g => Number(g.type) === 1 && Number(g.level) === 1);
  assert.equal(lv1, undefined, '3 颗低一级被消耗');
  assert.equal(gems.list(p).find(g => Number(g.type) === 1 && Number(g.level) === 2).count, 1);
});

test('不足 3 颗：by2=1 提示失败且库存不变', () => {
  const p = newPlayer('gem-bad');
  gems.add(p, 2, 1, 2);
  const before = JSON.stringify(gems.list(p));
  const r = parse(handleGem({ pid: String(p.id), hid: '201', type: '2' }));
  assert.equal(r.by2, 1);
  assert.match(r.c, /合成失败/);
  assert.equal(JSON.stringify(gems.list(p)), before, '失败不改库存');
});

test('无 hid 的列表请求仍返回 by2=0 列表（带数量 d）', () => {
  const p = newPlayer('gem-list');
  gems.add(p, 3, 2, 5);
  const r = parse(handleGem({ pid: String(p.id) }));
  assert.equal(r.by2, 0);
  const row = r.rows.find(x => x.a === 302);
  assert.ok(row, '302 = 绿2');
  assert.equal(row.d, 5, 'd = 拥有数量');
  assert.equal(r.consumed, r.total);
});

test('旧 op=combine 路径仍可用（type/level 直接给）', () => {
  const p = newPlayer('gem-legacy');
  gems.add(p, 4, 1, 3);
  const r = parse(handleGem({ pid: String(p.id), op: 'combine', gemType: '4', level: '1' }));
  assert.equal(r.by2, 1);
  assert.equal(r.a, 402, '黄1 → 黄2');
});