// r=87 充值档位（窗口 87 → 119）。
//
// 证据：
//   bi.java:13077  主菜单「充值」展开 Gold/Silver recharge、三种币种兑换、Top-Mail
//   bi.java:13306  Gold recharge → u(0,0) → ai.c(0,0) = r=87&pid=&rmb=&type=0
//   bi.java:13308  Silver recharge → u(1,0) → type=1
//   ai.java:5587   [87][i16 n] + n×(i32 value, UTF name)
//   bi.java:10142  value == -100 → name 按 \n 拆「标题 / 详情」，点击只弹说明
//   bi.java:14883  value != -100 → G(value) 打开设备上的 wappay 网关
import test from 'node:test';
import assert from 'node:assert/strict';
import * as recharge from '../src/recharge.js';
import { handleRecharge } from '../src/handlers.js';

function parse(buf) {
  assert.equal(buf[0], 87);
  const n = buf.readInt16BE(1);
  const rows = [];
  let p = 3;
  for (let i = 0; i < n; i += 1) {
    const value = buf.readInt32BE(p); p += 4;
    const len = buf.readUInt16BE(p); p += 2;
    const name = buf.toString('utf8', p, p + len); p += len;
    rows.push({ value, name });
  }
  assert.equal(p, buf.length, '字节必须消费完');
  return rows;
}

test('r=87 未配置支付渠道：回 -100 说明行（不伪造商品 id）', () => {
  const rows = parse(handleRecharge({ type: '0' }));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].value, -100);
  const [title, detail] = rows[0].name.split('\n');
  assert.equal(title, '金币充值');
  assert.ok(detail.includes('未配置支付渠道'), detail);

  const silver = parse(handleRecharge({ type: '1' }));
  assert.equal(silver[0].name.split('\n')[0], '银币充值');
});

test('r=87 内容配置档位：保留商品 id 与两行文案，按 type 过滤', () => {
  const products = [
    { id: 1001, type: 0, name: '60 金币', desc: '¥6' },
    { id: 1002, type: 0, name: '300 金币', desc: '¥30' },
    { id: 2001, type: 1, name: '600 银币', desc: '¥6' },
  ];
  const gold = recharge.rows(products, 0);
  assert.deepEqual(gold, [
    { value: 1001, name: '60 金币\n¥6' },
    { value: 1002, name: '300 金币\n¥30' },
  ]);
  const silver = recharge.rows(products, 1);
  assert.deepEqual(silver, [{ value: 2001, name: '600 银币\n¥6' }]);
});

test('r=87 空名字/非法行被丢弃，缺 desc 时保持单行', () => {
  const rows = recharge.rows([
    { id: 1, type: 0, name: '  ' },
    { id: 2, type: 0, name: '单行档位' },
  ], 0);
  assert.deepEqual(rows, [{ value: 2, name: '单行档位' }]);
});

test('r=87 报文与 ai.D 一致（i16 条数 + i32/UTF 循环，空表也合法）', () => {
  const buf = handleRecharge({ type: '9' }); // 非法 type 归一为 0
  const rows = parse(buf);
  assert.equal(rows.length, 1);
  assert.equal(buf.readInt16BE(1), 1);
});