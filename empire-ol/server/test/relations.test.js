// xrelationadd enemy / xrelationdel（t4 358/359）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as social from '../src/social.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `关${t.slice(-6)}`, {}).player;
}
const deps = () => ({ resolvePlayer: id => accounts.findPlayer(String(id)), players: accounts.state.players || [] });

test('xrelationadd enemy：加入仇人列表；xrelationdel 删除', () => {
  const a = newPlayer('rel-a');
  const b = newPlayer('rel-b');
  let r = dispatchXCommand(a, `xrelationadd enemy ${b.id}`, deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(social.listEnemies(a), [String(b.id)]);
  r = dispatchXCommand(a, `xrelationdel ${b.id}`, deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.kind, 'enemy');
  assert.deepEqual(social.listEnemies(a), []);

  const again = dispatchXCommand(a, `xrelationdel ${b.id}`, deps()).result;
  assert.equal(again.reason, 'not_related');
});

test('xrelationdel 也删好友', () => {
  const a = newPlayer('rel-c');
  const b = newPlayer('rel-d');
  social.addFriend(a, b.id);
  assert.deepEqual(social.listFriends(a), [String(b.id)]);
  const r = dispatchXCommand(a, `xrelationdel ${b.id}`, deps()).result;
  assert.equal(r.ok, true);
  assert.equal(r.kind, 'friend');
  assert.deepEqual(social.listFriends(a), []);
});
test('xrelationadd friendID（客户端真实命令）：发出好友申请', () => {
  const a = newPlayer('rel-e');
  const b = newPlayer('rel-f');
  // bi.java:2930 → `xrelationadd friendID <pid>`；旧实现只认 friend/enemy，
  // 会把 friendID 判成 unsupported_relation。
  const r = dispatchXCommand(a, `xrelationadd friendID ${b.id}`, deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.pending, true);
  assert.ok(b.friendRequestsIn.includes(String(a.id)), '对方收到申请');
  assert.deepEqual(social.listFriends(a), [], '接受前还不是好友');
});
