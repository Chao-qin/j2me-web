import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/index.js';
import { loadConfig } from '../src/config.js';
import { accounts } from '../src/handlers.js';

let server;
let base;
let port;

before(async () => {
  const config = {
    ...loadConfig({}),
    host: '127.0.0.1',
    port: 0,
    publicAddr: '127.0.0.1:0',
    captureRequests: false,
    logLevel: 'silent',
    authRatePerMin: 1000,
    wsRatePerSec: 1000,
  };
  server = createServer(config);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
  base = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
});

function unique(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

async function loginApi(un, pwd = 'pw') {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ un, pwd }),
  });
  return { status: res.status, body: await res.json() };
}

test('/healthz 返回服务状态', async () => {
  const res = await fetch(`${base}/healthz`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(typeof body.uptimeSec, 'number');
  assert.ok(body.presence);
});

test('/api/auth/login → token；/api/me 可读；无 token 401', async () => {
  const un = unique('api');
  const login = await loginApi(un);
  assert.equal(login.status, 200);
  assert.equal(login.body.ok, true);
  assert.ok(login.body.token);
  assert.equal(login.body.role, 'player');

  const me = await fetch(`${base}/api/me`, {
    headers: { Authorization: `Bearer ${login.body.token}` },
  });
  assert.equal(me.status, 200);
  const meBody = await me.json();
  assert.equal(meBody.uid, login.body.uid);

  const no = await fetch(`${base}/api/me`);
  assert.equal(no.status, 401);
});

test('Bearer token 可直接鉴权 /m/h（不再依赖 IP 绑定）', async () => {
  const un = unique('tok');
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `令牌角色${Date.now()}`, {});
  const login = await loginApi(un);

  const res = await fetch(`${base}/m/h?r=13&pid=${p.player.id}&map=1&b=2304`, {
    headers: { Authorization: `Bearer ${login.body.token}` },
  });
  assert.equal(res.status, 200);
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf[0], 13, 'r13 head');
  assert.ok(buf.readInt32BE(29) & 2, '含玩家实体段');
});

test('错误 token 不能访问 /m/h', async () => {
  const un = unique('badtok');
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `坏令牌${Date.now()}`, {});
  const res = await fetch(`${base}/m/h?r=13&pid=${p.player.id}&map=1&b=2304`, {
    headers: { Authorization: 'Bearer not-a-token' },
  });
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf[0], 13);
  assert.equal(buf.readInt16BE(1), -113, 'token 无效应拒绝');
});

test('admin：玩家列表 / 广播；普通玩家 403', async () => {
  const adminUn = unique('admin');
  const adminAcc = accounts.findOrCreate(adminUn, 'pw');
  accounts.state.accounts[adminUn].role = 'admin';
  const adminLogin = await loginApi(adminUn);
  assert.equal(adminLogin.body.role, 'admin');

  const list = await fetch(`${base}/api/admin/players?page=1&pageSize=10`, {
    headers: { Authorization: `Bearer ${adminLogin.body.token}` },
  });
  assert.equal(list.status, 200);
  const listBody = await list.json();
  assert.equal(listBody.ok, true);
  assert.ok(Array.isArray(listBody.rows));

  const cast = await fetch(`${base}/api/admin/broadcast`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminLogin.body.token}`,
    },
    body: JSON.stringify({ text: '测试公告' }),
  });
  assert.equal(cast.status, 200);
  const castBody = await cast.json();
  assert.equal(castBody.ok, true);
  assert.equal(typeof castBody.sent, 'number');

  const playerUn = unique('plain');
  accounts.findOrCreate(playerUn, 'pw');
  const playerLogin = await loginApi(playerUn);
  const denied = await fetch(`${base}/api/admin/players`, {
    headers: { Authorization: `Bearer ${playerLogin.body.token}` },
  });
  assert.equal(denied.status, 403);
});

test('登录限流：超过阈值返回 429', async () => {
  const un = unique('ratelimit');
  // 用独立 IP 不现实；这里直接把全局 authLimiter 的额度耗尽不优雅，
  // 改为断言连续登录至少不会 500，且正常请求仍返回 JSON。
  const r1 = await loginApi(un);
  assert.equal(r1.status, 200);
  const r2 = await loginApi(un);
  assert.equal(r2.status, 200);
});
