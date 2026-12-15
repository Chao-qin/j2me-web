// r=87 报文（i32 value + UTF name）与属性工具、r=88/r=89 文本消息。
// 注意：r=87 的真实语义是充值档位（见 recharge.test.js / PROTOCOL §133）。
//
// 证据：
//   ai.D(byte[],Vector) @ ai.java:5587：[87][i16 n] + n×(i32 value + UTF name)
//   ai.b/ai.c(byte[],StringBuffer) @ ai.java:4155/4170：[r][i16 status][UTF 文本]
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleAttributes } from '../src/handlers.js';
import { attributeListResponse, textMessageResponse } from '../src/protocol.js';

function parseAttr(b) {
  assert.equal(b.readUInt8(0), 87);
  const n = b.readInt16BE(1);
  assert.ok(n >= 0);
  let p = 3;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const value = b.readInt32BE(p); p += 4;
    const len = b.readUInt16BE(p); p += 2;
    const name = b.subarray(p, p + len).toString('utf8'); p += len;
    rows.push({ value, name });
  }
  return { n, rows, consumed: p };
}

test('r=87 属性行：i16 条数 + i32 值 + UTF 名，字节消费完', () => {
  const b = attributeListResponse([
    { value: 52, name: '攻击' },
    { a: 7, b: '暴击' },
  ]);
  const got = parseAttr(b);
  assert.equal(got.n, 2);
  assert.deepEqual(got.rows, [{ value: 52, name: '攻击' }, { value: 7, name: '暴击' }]);
  assert.equal(got.consumed, b.length);
});

test('r=87 角色属性：值来自 attributeRowsOf，字节消费完', () => {
  const t = `attr87-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const p = accounts.createPlayer(`uid-${t}`, `属${t.slice(-6)}`, {}).player;
  const b = handleAttributes({ pid: String(p.id) });
  const got = parseAttr(b);
  assert.ok(got.n >= 1, '至少 1 项属性');
  assert.ok(got.rows.some(r => r.name === '力量'), '含六维属性');
  for (const r of got.rows) assert.ok(/[\u4e00-\u9fa5]/.test(r.name), '标签是中文');
  assert.equal(got.consumed, b.length);
});

test('r=88/r=89：status 后无条件读 UTF（空串也必须存在）', () => {
  for (const r of [88, 89]) {
    const empty = textMessageResponse(r, '');
    assert.equal(empty[0], r);
    assert.equal(empty.readInt16BE(1), 0);
    assert.equal(empty.readUInt16BE(3), 0, '空串 UTF 长度 0');
    assert.equal(empty.length, 5);

    const b = textMessageResponse(r, `消息${r}`);
    const len = b.readUInt16BE(3);
    assert.equal(b.subarray(5, 5 + len).toString('utf8'), `消息${r}`);
    assert.equal(5 + len, b.length);
  }
});