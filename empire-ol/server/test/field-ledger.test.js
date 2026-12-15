// 机器校验的字段台账：
//   1) 每个注册路由 → handler 必须带 decompiled 证据引用（file.java:line）；
//   2) protocol.js 的每个响应 builder（除基础编码器）必须带证据引用或 NO-SOURCE；
//   3) PROTOCOL §2 的「逐字段解析表」每条都要有可解析的 ai.java 行号；
//   4) 无源项必须同时有客户端读点、缺失原因、服务端回退实现（机器检查）。
//
// 没有 decompiled/ 时只校验第 1/2/4 条（PROTOCOL/代码都在仓库里）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DECOMPILED = path.join(ROOT, 'decompiled');
const HAS_JAVA = fs.existsSync(path.join(DECOMPILED, 'ai.java'));

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function jsFunctionBody(src, name) {
  const lines = src.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (!new RegExp(`^export (?:function|const) ${name}\\b`).test(lines[i])) continue;
    // const alias：export const a = b; → 继续找 b 的函数体
    const alias = lines[i].match(/^export const \w+ = (\w+);/);
    if (alias) return jsFunctionBody(src, alias[1]);
    for (let j = i + 1; j < lines.length; j++) {
      if (/^export (?:function|const) /.test(lines[j])) return lines.slice(i, j).join('\n');
    }
    return lines.slice(i).join('\n');
  }
  return '';
}

function builderBlocks(src) {
  const lines = src.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(?:export )?function (\w+)\(/);
    if (!m) continue;
    let end = lines.length;
    for (let j = i + 1; j < lines.length; j++) {
      if (/^(?:export )?function \w+\(/.test(lines[j])) { end = j; break; }
    }
    // 往上收集连续注释块（多数 builder 的证据在函数前注释里）
    let start = i;
    while (start > 0 && /^\s*(\*|\/\/|\/\*\*)/.test(lines[start - 1])) {
      start -= 1;
      if (/^\s*\/\*\*/.test(lines[start])) break;
    }
    out.push({ name: m[1], body: lines.slice(start, end).join('\n') });
  }
  return out;
}

const PRIMITIVES = new Set([
  'u8', 'u16', 'i16', 'i32', 'i64', 'big64', 'utf', 'ok', 'err', 'packFaceCoords',
  'unpackFaceCoords', 'packText', 'unpackText', 'parseQuery', 'compressCeRecord',
]);

test('每个注册路由的 handler 都有 decompiled 字段/行号证据', () => {
  const index = read('server/src/index.js');
  const pairs = [...index.matchAll(/register\('r(\d+)',\s*(\w+)\)/g)].map(m => [Number(m[1]), m[2]]);
  assert.equal(pairs.length, 67, '67 条注册路由');
  const handlers = read('server/src/handlers.js');
  const missing = [];
  for (const [r, name] of pairs) {
    const body = jsFunctionBody(handlers, name);
    if (!/\.java:\d+/.test(body) && !/NO-SOURCE|无源/.test(body)) missing.push(`r=${r}:${name}`);
  }
  assert.deepEqual(missing, [], `缺少证据引用：${missing.join(', ')}`);
});

test('每个响应 builder 都有字段证据（或显式 NO-SOURCE）', () => {
  const src = read('server/src/protocol.js');
  const missing = [];
  for (const b of builderBlocks(src)) {
    if (PRIMITIVES.has(b.name)) continue;
    if (!/\.java:\d+/.test(b.body) && !/NO-SOURCE|无源/.test(b.body)) missing.push(b.name);
  }
  assert.deepEqual(missing, [], `缺少字段证据的 builder：${missing.join(', ')}`);
});

test('PROTOCOL §2 逐字段表与 ai.java 行号一致', (t) => {
  const md = read('PROTOCOL.md');
  const rows = [...md.matchAll(/^\| (ai\.\w+) \| :(\d+) \| ([^|]+) \| (\d+) \|/gm)];
  assert.ok(rows.length >= 30, `§2 字段表行数异常：${rows.length}`);
  if (!HAS_JAVA) return t.skip('decompiled/ai.java 未检出，跳过行号边界校验');
  const aiLines = fs.readFileSync(path.join(DECOMPILED, 'ai.java'), 'utf8').split('\n').length;
  for (const [, parser, line, fields, raw] of rows) {
    assert.ok(fields.trim().length > 0, `${parser} 字段序列不能为空`);
    assert.ok(Number(raw) >= 3, `${parser} 裸读取数应 >=3`);
    const n = Number(line);
    assert.ok(n > 0 && n <= aiLines + 1, `${parser} 行号越界：${n}/${aiLines}`);
  }
});

test('无源项台账：客户端读点 + 缺失原因 + 回退实现都可机器定位', () => {
  const proto = read('PROTOCOL.md');
  const handlers = read('server/src/handlers.js');
  const protocol = read('server/src/protocol.js');
  const api = read('server/src/liveopsApi.js');
  const wmi = read('server/src/worldMapImage.js');
  const auction = read('server/src/auction.js');
  const bi = fs.existsSync(path.join(DECOMPILED, 'bi.java'))
    ? fs.readFileSync(path.join(DECOMPILED, 'bi.java'), 'utf8') : '';

  // r=83 D/t：只读点 + 数据驱动写入口
  assert.match(proto, /bf\.D/); assert.match(proto, /ai\.java:4952/);
  assert.match(proto, /bf\.t/); assert.match(proto, /ai\.java:4939/);
  assert.match(protocol, /n\.level|n\.rep/);
  assert.match(api, /api\/admin\/nation\/meta/);

  // r=90：原始素材缺失，但有 env 注入 + 生成回退
  assert.match(proto, /EMPIRE_WORLD_MAP_PNG/);
  assert.match(wmi, /EMPIRE_WORLD_MAP_PNG/);
  assert.match(wmi, /EMPIRE_WORLD_MAP_ICON_PNG/);
  assert.match(handlers, /worldMapBackgroundPng/);

  // 竞拍：客户端无竞价请求；服务端出价即收税
  if (bi) assert.match(bi, /ai\.d\(\(byte\)(\d+)/);
  assert.match(auction, /taxOf\(\{ gold: amt/);
  assert.match(auction, /claimPendingRefunds/);

  // 外部依赖：wappay / 照片
  assert.match(proto, /wappay/);
  if (bi) assert.match(bi, /myalbum\.do/);
});