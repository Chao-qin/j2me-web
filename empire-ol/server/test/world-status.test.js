// 世界状态（buff/debuff）：ce 18 编码、实体 Y/Z/aa/ac/ad/ae、过期与广播。
// 客户端证据：ce.b @ ce.java:2214-2221（布局）、ce.java:1860-1890（执行）、
//             ai.java:3395-3404（实体字段）、v.java:335-340（图标）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleItemUse, pushWorldStatus } from '../src/handlers.js';
import * as worldStatus from '../src/worldStatus.js';
import * as items from '../src/items.js';
import { ceStatusCommand } from '../src/protocol.js';
import { inflateQueue, decodeCommand } from '../src/commands.js';

function newPlayer(tag = 'ws') {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const p = accounts.createPlayer(`uid-${t}`, `状${t.slice(-6)}`, {}).player;
  accounts.updatePlayer(p.id, { mapId: 1 });
  return accounts.findPlayer(p.id);
}

/** 先按 ce.d 解压，再用 ce.b case 18 的字段序还原（ce.java:2214-2221）。 */
function decodeStatus(buf) {
  const recs = inflateQueue(Buffer.isBuffer(buf) ? buf : Buffer.from(buf));
  assert.equal(recs.length, 1);
  const r = decodeCommand(recs[0]);
  assert.equal(r.type, 18);
  return {
    type: r.type,
    pid: r.l,
    clear: r.fields.e,
    kind: r.fields.f,
    state: r.fields.g,
    value: r.fields.h,
    minutes: r.fields.i,
  };
}

test('ce 18：设置 buff 的字段布局与客户端 case 18 一致', () => {
  const got = decodeStatus(ceStatusCommand({ pid: 24, kind: 'buff', state: 7, value: 12, minutes: 30 }));
  assert.deepEqual(got, { type: 18, pid: 24, clear: 0, kind: 1, state: 7, value: 12, minutes: 30 });
});

test('ce 18：清除 debuff 只置 e=1、f=2', () => {
  const got = decodeStatus(ceStatusCommand({ pid: 1000, kind: 'debuff', clear: true }));
  assert.equal(got.pid, 1000);
  assert.equal(got.clear, 1);
  assert.equal(got.kind, 2);
  assert.equal(got.state, 0);
  assert.equal(got.minutes, 0);
});

test('apply/entityFields：Y/Z/aa 与 ac/ad/ae 分别对应 buff/debuff，剩余分钟向上取整', () => {
  const p = newPlayer('fields');
  const now = Date.now();
  const b = worldStatus.apply(p, { kind: 'buff', state: 6, value: 15, minutes: 34 }, now);
  assert.equal(b.ok, true);
  const d = worldStatus.apply(p, { kind: 'debuff', state: 81, value: -5, minutes: 2 }, now);
  assert.equal(d.ok, true);

  const f = worldStatus.entityFields(p, now);
  assert.equal(f.buffState, 6);
  assert.equal(f.buffValue, 15);
  assert.equal(f.buffMinutes, 34);
  assert.equal(f.debuffState, 81);
  assert.equal(f.debuffValue, -5);
  assert.equal(f.debuffMinutes, 2);

  // 半分钟之后剩余分钟向上取整仍是原值，避免客户端提前消失
  const f2 = worldStatus.entityFields(p, now + 30_000);
  assert.equal(f2.buffMinutes, 34);
});

test('expire：到期后实体归零并产生清除事件；clear 立即清空', () => {
  const p = newPlayer('expire');
  const now = Date.now();
  worldStatus.apply(p, { kind: 'buff', state: 3, value: 1, minutes: 5 }, now);
  assert.equal(worldStatus.entityFields(p, now + 5 * 60000 + 1).buffState, 0);
  const ev = worldStatus.expire(p, now + 5 * 60000 + 1);
  assert.deepEqual(ev, [{ kind: 'buff', state: 0, value: 0, minutes: 0, clear: true }]);
  assert.equal(worldStatus.entityFields(p, now).buffState, 0);

  worldStatus.apply(p, { kind: 'debuff', state: 4, value: 2, minutes: 5 }, now);
  const c = worldStatus.clear(p, 'debuff');
  assert.equal(c.ok, true);
  assert.equal(c.event.clear, true);
  assert.equal(worldStatus.current(p, now).debuff, null);
  assert.equal(worldStatus.clear(p, 'debuff').reason, 'not_active');
});

test('pushWorldStatus：同图玩家（含自己）各排一条 ce 18，异图不投递', () => {
  const a = newPlayer('push-a');
  const b = newPlayer('push-b');
  const c = newPlayer('push-c');
  accounts.updatePlayer(c.id, { mapId: 2 });
  const res = worldStatus.apply(a, { kind: 'buff', state: 5, value: 9, minutes: 10 });
  pushWorldStatus(a, res.event);
  assert.equal(worldStatus.drain(accounts.findPlayer(a.id)).length, 1);
  assert.equal(worldStatus.drain(accounts.findPlayer(b.id)).length, 1);
  assert.equal(worldStatus.drain(accounts.findPlayer(c.id)).length, 0);
  // 再 drain 一次为空（不会重复推）
  assert.equal(worldStatus.drain(accounts.findPlayer(a.id)).length, 0);
});

test('解毒草 20004：使用后清除 debuff 并进入广播队列', () => {
  // 测试环境没启动服务端内容加载，手动注入 world.v2.json 里的解毒草定义。
  items.setCatalog([{ id: 20004, name: '解毒草', desc: '恢复 80 点生命并解除中毒', type: 27, level: 5, heal: 80, price: 60 }]);
  const p = newPlayer('antidote');
  worldStatus.apply(p, { kind: 'debuff', state: 8, value: 3, minutes: 10 });
  items.addItem(p, 20004, 1);
  const res = handleItemUse({ pid: String(p.id), map: '1', item: '20004' });
  assert.ok(res.length > 0, 'r=81 有返回');
  const acc = accounts.findPlayer(p.id);
  assert.equal(worldStatus.current(acc).debuff, null, '中毒被解除');
  assert.equal(worldStatus.drain(acc).filter(e => e.clear && e.kind === 'debuff').length, 1);
});