import test from 'node:test';
import assert from 'node:assert/strict';
import { SessionTokenStore } from '../src/sessionTokens.js';

test('token：签发/校验/绑定 pid/滑动续期/撤销', () => {
  let now = 1000;
  const store = new SessionTokenStore({ now: () => now, ttlMs: 10_000 });
  const t = store.issue({ uid: '7', un: 'alice', role: 'admin' });
  assert.ok(t.token.length >= 32);
  assert.equal(t.uid, '7');
  assert.equal(t.role, 'admin');

  const v = store.verify(t.token);
  assert.equal(v.uid, '7');
  assert.equal(store.owns(t.token, { uid: '7' }), true);
  assert.equal(store.owns(t.token, { uid: '8' }), false);

  store.bindPid(t.token, '42');
  assert.equal(store.verify(t.token).pid, '42');
  assert.equal(store.owns(t.token, { pid: '42' }), true);
  assert.equal(store.owns(t.token, { pid: '43' }), false);

  now += 5_000;
  assert.ok(store.verify(t.token), 'TTL 内有效并滑动续期');
  now += 20_000;
  assert.equal(store.verify(t.token), null, '超过滑动后的 TTL 失效');
});

test('token：同一账号多设备并存，可整体撤销', () => {
  const store = new SessionTokenStore({ ttlMs: 60_000 });
  const a = store.issue({ uid: '9', un: 'bob' });
  const b = store.issue({ uid: '9', un: 'bob' });
  assert.notEqual(a.token, b.token);
  assert.equal(store.stats().tokens, 2);
  assert.equal(store.revokeUid('9'), 2);
  assert.equal(store.verify(a.token), null);
  assert.equal(store.verify(b.token), null);
});

test('token：revoke 单个 token 不影响其他设备', () => {
  const store = new SessionTokenStore({ ttlMs: 60_000 });
  const a = store.issue({ uid: '10' });
  const b = store.issue({ uid: '10' });
  store.revoke(a.token);
  assert.equal(store.verify(a.token), null);
  assert.ok(store.verify(b.token));
});
