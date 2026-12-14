// r=21 客服/举报/角色恢复表单 → 工单（原实现静默丢弃）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleAttack } from '../src/handlers.js';
import * as gm from '../src/gm.js';

function utf16beHex(text) {
  return Buffer.from(String(text), 'utf16le').swap16().toString('hex').toUpperCase();
}

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `客${t.slice(-6)}`, {}).player;
}

test('r=21 客服表单：msg/att 落成工单，回包 [21][0][0]', () => {
  const p = newPlayer('ticket');
  const att = Buffer.alloc(30);
  att.writeInt32BE(100, 0);   // l 金
  att.writeInt32BE(2, 12);    // o 物品 1
  const msg = '角色恢复：丢失了精铁剑，请帮忙找回';
  const b = handleAttack({ r: '21', pid: p.id, att: att.toString('hex'), msg: utf16beHex(msg) });
  assert.equal(b[0], 21);
  assert.equal(b.readInt16BE(1), 0);
  assert.equal(b.readInt16BE(3), 0);
  const list = gm.listTickets({ pid: p.id });
  assert.equal(list.length, 1);
  assert.equal(list[0].title, '客服/举报');
  assert.ok(list[0].body.includes(msg), 'UTF-16BE hex 已还原');
  assert.ok(list[0].body.includes('gold:100'), '附件金额进入工单');
  assert.ok(list[0].body.includes('item1:2'), '附件物品进入工单');
});

test('r=21 空内容/角色不存在：返回负 status + UTF', () => {
  const empty = handleAttack({ r: '21', pid: 'nobody', msg: '' });
  assert.equal(empty[0], 21);
  assert.ok(empty.readInt16BE(1) < 0);
  const p = newPlayer('ticket-empty');
  const b = handleAttack({ r: '21', pid: p.id, att: '', msg: '' });
  assert.ok(b.readInt16BE(1) < 0, '空内容应失败');
});
