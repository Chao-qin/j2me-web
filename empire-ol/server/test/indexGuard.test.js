import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createServer, parseBodyLimit, parseRateLimit,
} from '../src/index.js';
import { loadConfig } from '../src/config.js';

async function withServer(env, fn, configExtra = {}) {
  const saved = {};
  for (const [k, v] of Object.entries(env)) {
    saved[k] = process.env[k];
    if (v == null) delete process.env[k];
    else process.env[k] = String(v);
  }
  const config = {
    ...loadConfig({}),
    host: '127.0.0.1',
    port: 0,
    publicAddr: '127.0.0.1:0',
    captureRequests: false,
    logLevel: 'silent',
    ...configExtra,
  };
  const server = createServer(config);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base, server);
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const k of Object.keys(env)) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
}

test('EMPIRE_MAX_BODY / EMPIRE_RATE_LIMIT 解析与默认值', () => {
  assert.equal(parseBodyLimit(undefined), 64 * 1024);
  assert.equal(parseBodyLimit(''), 64 * 1024);
  assert.equal(parseBodyLimit('1024'), 1024);
  assert.equal(parseBodyLimit('bad'), 64 * 1024);
  assert.equal(parseBodyLimit('-1'), 64 * 1024);

  assert.deepEqual(parseRateLimit(undefined), { max: 120, windowMs: 10_000 });
  assert.deepEqual(parseRateLimit('2/10'), { max: 2, windowMs: 10_000 });
  assert.deepEqual(parseRateLimit('5'), { max: 5, windowMs: 10_000 });
  assert.deepEqual(parseRateLimit('30/2.5'), { max: 30, windowMs: 2500 });
  assert.deepEqual(parseRateLimit('bad'), { max: 120, windowMs: 10_000 });
});

test('/m/h 按 IP+路径限流；/healthz 不受影响', async () => {
  await withServer({ EMPIRE_RATE_LIMIT: '2/10' }, async (base) => {
    for (let i = 0; i < 2; i += 1) {
      const res = await fetch(`${base}/m/h?r=59`);
      assert.equal(res.status, 200, `第 ${i + 1} 次 /m/h 应放行`);
      await res.arrayBuffer();
    }
    const limited = await fetch(`${base}/m/h?r=59`);
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get('retry-after')) >= 1);
    await limited.arrayBuffer();

    // 限流只作用于 /m/h：健康检查继续可用。
    for (let i = 0; i < 5; i += 1) {
      const h = await fetch(`${base}/healthz`);
      assert.equal(h.status, 200);
      await h.json();
    }
  });
});

test('/m/h body 超过 EMPIRE_MAX_BODY 返回 413；正常大小与 /api/* 不受影响', async () => {
  await withServer({ EMPIRE_MAX_BODY: '1024', EMPIRE_RATE_LIMIT: '100/10' }, async (base) => {
    const big = await fetch(`${base}/m/h?r=59`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'x'.repeat(2048),
    });
    assert.equal(big.status, 413);
    await big.arrayBuffer();

    const normal = await fetch(`${base}/m/h?r=59`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'r=59',
    });
    assert.equal(normal.status, 200);
    await normal.arrayBuffer();

    // /api/* 在防护之前就被 handleHttpApi 接管，低 body 上限不应误伤。
    const un = `guard-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const login = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ un, pwd: 'pw' }),
    });
    assert.equal(login.status, 200);
    const body = await login.json();
    assert.equal(body.ok, true);
  });
});
