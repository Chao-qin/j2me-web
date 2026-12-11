#!/usr/bin/env node
// WebSocket 网关自检（服务端需先启动）：
//   hello → login → welcome(token) → r63 建角 → r65 进游戏 → r13 首包
//   → subscribe chat:global → 发一条聊天
//
// 用法：
//   node tools/verify-ws-flow.mjs [ws://127.0.0.1:8910/ws]
import { createRequire } from 'node:module';

const require = createRequire(new URL('../server/package.json', import.meta.url));
const WebSocket = require('ws');

const URL_WS = process.argv[2] || 'ws://127.0.0.1:8910/ws';
let failures = 0;

function ok(cond, msg, extra = '') {
  if (cond) console.log(`ok  : ${msg}`);
  else { failures += 1; console.error(`FAIL: ${msg}${extra ? ` (${extra})` : ''}`); }
}

function hexUtf(s) {
  const body = Buffer.from(s, 'utf8');
  const b = Buffer.alloc(2 + body.length);
  b.writeUInt16BE(body.length, 0);
  body.copy(b, 2);
  return b.toString('hex');
}

function connect() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(URL_WS);
    const queue = [];
    const waiters = [];
    ws.on('message', (data, isBinary) => {
      const item = { data: Buffer.from(data), isBinary };
      if (waiters.length) waiters.shift()(item);
      else queue.push(item);
    });
    const next = (timeoutMs = 5000) => {
      if (queue.length) return Promise.resolve(queue.shift());
      return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('ws timeout')), timeoutMs);
        waiters.push(item => { clearTimeout(t); res(item); });
      });
    };
    ws.once('open', () => resolve({
      send(obj) { ws.send(JSON.stringify(obj)); },
      async nextJson() {
        const item = await next();
        if (item.isBinary) throw new Error('期望 JSON，收到 binary');
        return JSON.parse(item.data.toString('utf8'));
      },
      async nextJsonOfType(type) {
        for (let i = 0; i < 20; i += 1) {
          const msg = await this.nextJson();
          if (msg.type === type) return msg;
        }
        throw new Error(`没有收到 type=${type}`);
      },
      async nextBinary() {
        const item = await next();
        if (!item.isBinary) throw new Error(`期望 binary，收到 ${item.data.toString('utf8')}`);
        return {
          id: item.data.readUInt32BE(0),
          body: item.data.subarray(8, 8 + item.data.readUInt32BE(4)),
        };
      },
      close() { try { ws.close(); } catch { /* ignore */ } },
    }));
    ws.once('error', reject);
  });
}

async function main() {
  console.log(`== verify-ws-flow ${URL_WS} ==`);
  const tag = Date.now().toString(36);
  const un = `wsverify-${tag}`;
  const c = await connect();
  const hello = await c.nextJson();
  ok(hello.type === 'hello', '收到 hello');
  c.send({ type: 'login', un, pwd: 'pw' });
  const welcome = await c.nextJsonOfType('welcome');
  ok(welcome.type === 'welcome' && !!welcome.token, '登录成功，拿到 token');

  c.send({
    type: 'req', id: 1, r: 63,
    params: { un, cn: hexUtf(`WS验收${tag}`), d: '00010101', lan: '0' },
  });
  const create = await c.nextBinary();
  ok(create.id === 1 && create.body[0] === 63 && create.body.readInt16BE(1) > 0, 'r63 建角成功', create.body.readInt16BE(1));
  const pid = create.body.readInt32BE(3);

  c.send({ type: 'req', id: 2, r: 65, params: { pid, map: 1 } });
  const main = await c.nextBinary();
  ok(main.id === 2 && main.body[0] === 65 && main.body.readInt16BE(1) === 0, 'r65 进游戏', main.body.readInt16BE(1));

  c.send({ type: 'req', id: 3, r: 13, params: { pid, map: 1, b: 2304, t: 1 } });
  const map = await c.nextBinary();
  ok(map.id === 3 && map.body[0] === 13, 'r13 地图响应');
  const flags = map.body.readInt32BE(29);
  ok((flags & 8192) !== 0 && (flags & 0x10000) !== 0 && (flags & 0x20000) !== 0, 'r13 含 bit13/16/17');
  const seed = map.body.readInt32BE(33 + 59);
  ok(seed > 0, 'r13 携带战斗种子', String(seed));

  c.send({ type: 'subscribe', channels: ['chat:global', 'presence:global'] });
  const sub = await c.nextJsonOfType('subscribed');
  ok(sub.channels.includes('chat:global'), '订阅 chat:global');
  c.send({ type: 'chat', channel: 'chat:global', text: `hello-${tag}` });
  let chat = null;
  for (let i = 0; i < 20; i += 1) {
    const msg = await c.nextJson();
    if (msg.type === 'chat') { chat = msg; break; }
  }
  ok(chat && chat.text === `hello-${tag}`, '聊天广播回显');

  c.close();
  if (failures) {
    console.error(`\n${failures} 项失败`);
    process.exit(1);
  }
  console.log('\n全部通过');
}

main().catch(e => { console.error(e); process.exit(1); });
