import test from 'node:test';
import assert from 'node:assert/strict';
import { SessionBindingStore } from '../src/sessionBinding.js';
import {
  setDeps, requirePidOwner, requireAccountKey, setAuthMode,
} from '../src/middleware.js';
import {
  accounts, handleLogin, handleCreatePlayer, handleMainLogin, playerFor,
} from '../src/handlers.js';
import { world } from '../src/world.js';

test('SessionBindingStore：r60 登录 → 同 IP 的 pid 自动补绑；换 IP 拒绝', () => {
  let now = 1000;
  const store = new SessionBindingStore({ now: () => now, ttlMs: 10_000 });
  store.noteLogin({ uid: '7', key: 'k7', ip: '10.0.0.1' });

  assert.equal(store.check('101', { uid: '7', ip: '10.0.0.1' }).ok, true, '同 IP 补绑');
  assert.equal(store.check('101', { uid: '7', ip: '10.0.0.2' }).ok, false, '换 IP 拒绝');
  assert.equal(store.check('101', { uid: '7', ip: '10.0.0.1', key: 'k7' }).ok, true, 'key 也可');
  assert.equal(store.check('101', { uid: '7', ip: '10.0.0.1', key: 'bad' }).ok, false, '显式 key 错必须拒绝');

  // 同一 IP 先后登录两个账号：各自的 pid 都要能补绑
  store.noteLogin({ uid: '8', key: 'k8', ip: '10.0.0.1' });
  assert.equal(store.check('102', { uid: '8', ip: '10.0.0.1' }).ok, true, '后登录账号');
  assert.equal(store.check('103', { uid: '7', ip: '10.0.0.1' }).ok, true, '前一个账号仍可匹配');

  now += 20_000;
  assert.equal(store.check('101', { uid: '7', ip: '10.0.0.1' }).ok, false, '过期后需要重新登录');
});

test('requirePidOwner：同 IP 放行，异 IP 拒绝；warn 模式只放行', async () => {
  setAuthMode('strict');
  const fake = {
    findPlayer(pid) { return String(pid) === '77' ? { id: '77', uid: 'u77' } : null; },
  };
  // 通过 handleLogin 写入真实 sessionBindings 的登录记录
  const un = `bind-${Date.now()}`;
  const acc = accounts.findOrCreate(un, 'pw');
  handleLogin({ r: '60', un, pwd: 'pw' }, { ip: '192.0.2.10' });
  const pid = accounts.createPlayer(acc.uid, `绑${Date.now()}`, {}).player.id;
  // 把 fake 玩家挂到真实绑定上
  const { sessionBindings } = await import('../src/sessionBinding.js');
  sessionBindings.bind({ pid, uid: acc.uid, key: acc.key, ip: '192.0.2.10' });

  setDeps({ accounts: { ...fake, findPlayer: () => ({ id: String(pid), uid: acc.uid }) } });
  assert.equal(requirePidOwner({ pid }, undefined, { ip: '192.0.2.10' }), null);
  assert.equal(requirePidOwner({ pid }, undefined, { ip: '198.51.100.9' }).code, -113);

  setAuthMode('warn');
  assert.equal(requirePidOwner({ pid }, undefined, { ip: '198.51.100.9' }), null, 'warn 放行');
  setAuthMode('strict');
});

test('r63：带错误 key 拒绝；带正确 key 成功并绑定 pid', async () => {
  const un = `r63bind-${Date.now()}`;
  const acc = accounts.findOrCreate(un, 'pw');
  const cn = `绑定角色${Date.now()}`;
  const bad = handleCreatePlayer({ un, key: 'wrong', cn }, { ip: '192.0.2.20' });
  assert.ok(bad.readInt16BE(1) < 0, '错误 key 必须拒绝');
  assert.equal(bad.readInt16BE(1), -111);

  const good = handleCreatePlayer({ un, key: acc.key, cn }, { ip: '192.0.2.20' });
  assert.equal(good.readInt16BE(1), 1);
  const pid = good.readInt32BE(3);
  const { sessionBindings } = await import('../src/sessionBinding.js');
  const rec = sessionBindings.get(pid);
  assert.ok(rec, '创建角色后应绑定 pid');
  assert.equal(rec.uid, acc.uid);
  assert.equal(rec.ip, '192.0.2.20');
});

test('r65：同一 IP 的 r60 登录记录可补绑 pid', async () => {
  const un = `r65bind-${Date.now()}`;
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `主登${Date.now()}`, {}).player;
  playerFor(p.id, world.getMap(1));
  const ip = '192.0.2.30';
  handleLogin({ r: '60', un, pwd: 'pw' }, { ip });
  handleMainLogin({ r: '65', pid: p.id, map: '1' }, { ip });
  const { sessionBindings } = await import('../src/sessionBinding.js');
  const rec = sessionBindings.get(p.id);
  assert.ok(rec, 'r65 后应有 pid 绑定');
  assert.equal(rec.uid, acc.uid);
  assert.equal(rec.ip, ip);
});

test('requireAccountKey：无 key 时依赖同 IP 最近登录；无登录记录拒绝', () => {
  setAuthMode('strict');
  const fakeDeps = { accounts: { verifySession: (un, key) => un === 'u' && key === 'k' } };
  assert.equal(requireAccountKey({ un: 'u', key: 'k' }, fakeDeps, {}), null);
  assert.equal(requireAccountKey({ un: 'u', key: 'x' }, fakeDeps, {}).code, -111);
  assert.equal(requireAccountKey({ un: 'u' }, fakeDeps, { ip: '203.0.113.1' }).code, -110);
});
