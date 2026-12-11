import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createServer } from '../src/index.js';
import { loadConfig } from '../src/config.js';
import { accounts } from '../src/handlers.js';

let server;
let base;
let wsUrl;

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
  const port = server.address().port;
  base = `http://127.0.0.1:${port}`;
  wsUrl = `ws://127.0.0.1:${port}/ws`;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
});

function unique(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function connect() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const queue = [];
    const waiters = [];
    ws.on('message', (data, isBinary) => {
      const item = { data: Buffer.from(data), isBinary };
      if (waiters.length) waiters.shift()(item);
      else queue.push(item);
    });
    const next = (timeoutMs = 4000) => {
      if (queue.length) return Promise.resolve(queue.shift());
      return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('ws timeout')), timeoutMs);
        waiters.push(item => { clearTimeout(t); res(item); });
      });
    };
    ws.once('open', () => resolve({
      ws,
      send(obj) { ws.send(JSON.stringify(obj)); },
      async nextJson() {
        const item = await next();
        assert.equal(item.isBinary, false, '期望 JSON text');
        return JSON.parse(item.data.toString('utf8'));
      },
      async nextJsonOfType(type) {
        for (let i = 0; i < 10; i += 1) {
          const msg = await this.nextJson();
          if (msg.type === type) return msg;
        }
        throw new Error(`没有收到 type=${type}`);
      },
      async nextBinary() {
        const item = await next();
        assert.equal(item.isBinary, true, '期望 binary');
        const id = item.data.readUInt32BE(0);
        const len = item.data.readUInt32BE(4);
        return { id, body: item.data.subarray(8, 8 + len) };
      },
      close() { try { ws.close(); } catch { /* ignore */ } },
    }));
    ws.once('error', reject);
  });
}

async function loginWs(client, un, pwd = 'pw') {
  const hello = await client.nextJson();
  assert.equal(hello.type, 'hello');
  client.send({ type: 'login', un, pwd });
  return client.nextJsonOfType('welcome');
}

test('WS：hello → login → welcome(token) → r13 请求二进制回包', async () => {
  const un = unique('ws');
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `WS角色${Date.now()}`, {});
  const c = await connect();
  const welcome = await loginWs(c, un);
  assert.equal(welcome.type, 'welcome');
  assert.ok(welcome.token);
  assert.ok(welcome.players.some(x => x.id === Number(p.player.id)));

  c.send({
    type: 'req', id: 7, r: 13,
    params: { pid: String(p.player.id), map: '1', b: '2304' },
  });
  const res = await c.nextBinary();
  assert.equal(res.id, 7);
  assert.equal(res.body[0], 13, 'r13 head');
  assert.ok(res.body.readInt32BE(29) & 8192, '含 bit13 怪物段');
  c.close();
});

test('WS：pid 不属于当前 token → -113，不返回游戏包', async () => {
  const un = unique('wsbad');
  const acc = accounts.findOrCreate(un, 'pw');
  const victim = accounts.findOrCreate(unique('victim'), 'pw');
  const p = accounts.createPlayer(victim.uid, `别人的角色${Date.now()}`, {});
  const c = await connect();
  await loginWs(c, un);
  c.send({
    type: 'req', id: 1, r: 13,
    params: { pid: String(p.player.id), map: '1', b: '2304' },
  });
  const msg = await c.nextJson();
  assert.equal(msg.type, 'error');
  assert.equal(msg.code, -113);
  c.close();
});

test('WS：未认证的 req 返回 401', async () => {
  const c = await connect();
  const hello = await c.nextJson();
  assert.equal(hello.type, 'hello');
  c.send({ type: 'req', id: 1, r: 13, params: {} });
  const msg = await c.nextJson();
  assert.equal(msg.type, 'error');
  assert.equal(msg.code, 401);
  c.close();
});

test('WS：HTTP 登录拿到的 token 可用于 WS 重连', async () => {
  const un = unique('wstoken');
  const acc = accounts.findOrCreate(un, 'pw');
  accounts.createPlayer(acc.uid, `重连角色${Date.now()}`, {});
  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ un, pwd: 'pw' }),
  });
  const body = await login.json();
  assert.ok(body.token);
  const c = await connect();
  await c.nextJson();          // hello
  c.send({ type: 'auth', token: body.token });
  const welcome = await c.nextJsonOfType('welcome');
  assert.equal(welcome.uid, body.uid);
  assert.equal(welcome.token, body.token);
  c.close();
});

test('WS：两个客户端订阅 chat:global，消息可广播', async () => {
  const a = await connect();
  const b = await connect();
  await loginWs(a, unique('chatA'));
  await loginWs(b, unique('chatB'));
  a.send({ type: 'subscribe', channels: ['chat:global'] });
  b.send({ type: 'subscribe', channels: ['chat:global'] });
  await a.nextJsonOfType('subscribed');
  await b.nextJsonOfType('subscribed');

  a.send({ type: 'chat', channel: 'chat:global', text: '你好，世界' });
  const got = await b.nextJsonOfType('chat');
  assert.equal(got.text, '你好，世界');
  assert.equal(got.channel, 'chat:global');
  assert.ok(got.from);
  a.close();
  b.close();
});

test('WS：presence 订阅能收到上线/离线事件', async () => {
  const watcher = await connect();
  await loginWs(watcher, unique('watch'));
  watcher.send({ type: 'subscribe', channels: ['presence:global'] });
  await watcher.nextJsonOfType('subscribed');

  const un = unique('online');
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `上线角色${Date.now()}`, {});
  const c = await connect();
  await loginWs(c, un);
  // 绑定 pid 后才会广播 online；发一次 r13
  c.send({ type: 'req', id: 1, r: 13, params: { pid: String(p.player.id), map: '1', b: '0' } });
  await c.nextBinary();
  let online = null;
  for (let i = 0; i < 10; i += 1) {
    const msg = await watcher.nextJson();
    if (msg.type === 'presence' && msg.event === 'online' && String(msg.pid) === String(p.player.id)) {
      online = msg;
      break;
    }
  }
  assert.ok(online, '应收到 online 事件');
  c.close();
  watcher.close();
});
