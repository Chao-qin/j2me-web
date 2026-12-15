// 全路由 / x 命令覆盖审计（防止「客户端有请求、服务端没注册」回归）。
//
// 口径（与 PROTOCOL §145 一致）：
//   · 客户端 r= 字面量 → server/src/index.js 的 register('rNN', ...)；
//   · 客户端发出的 x 命令字面量 → xcommands.js 的 case；
//   · `xalter*/xenter_farm/xnewtopic` 是服务端→客户端通知前缀，不算请求。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DECOMPILED = path.join(ROOT, 'decompiled');

function readAllJava() {
  const out = [];
  for (const f of fs.readdirSync(DECOMPILED)) {
    if (!f.endsWith('.java')) continue;
    out.push(fs.readFileSync(path.join(DECOMPILED, f), 'utf8'));
  }
  return out.join('\n');
}

test('客户端所有 r= 字面量都有服务端 register（r33/r79 为动态拼接）', (t) => {
  if (!fs.existsSync(DECOMPILED)) return t.skip('decompiled/ 未随仓库检出');
  const java = readAllJava();
  const client = new Set([...java.matchAll(/"r=(\d+)/g)].map(m => Number(m[1])));
  if (!client.size) return t.skip('decompiled/ 为空');
  const index = fs.readFileSync(path.join(ROOT, 'server', 'src', 'index.js'), 'utf8');
  const server = new Set([...index.matchAll(/register\('r(\d+)'/g)].map(m => Number(m[1])));
  assert.ok(client.size >= 60, `客户端路由太少：${client.size}`);
  const missing = [...client].filter(n => !server.has(n)).sort((a, b) => a - b);
  assert.deepEqual(missing, [], `未注册的客户端路由：${missing.join(',')}`);
  // 动态构造、没有字面量的两条
  assert.ok(server.has(33) && server.has(79), 'r33/r79 动态请求也要注册');
});

test('客户端发出的 x 命令都有 case；xalter*/xenter_farm/xnewtopic 是下行通知', (t) => {
  if (!fs.existsSync(DECOMPILED)) return t.skip('decompiled/ 未随仓库检出');
  const java = readAllJava();
  const cmds = new Set([...java.matchAll(/"(x[a-zA-Z0-9_]+)/g)].map(m => m[1].trim()));
  const xcmds = fs.readFileSync(path.join(ROOT, 'server', 'src', 'xcommands.js'), 'utf8');
  const cases = new Set([...xcmds.matchAll(/case '([a-zA-Z0-9_]+)'/g)].map(m => m[1]));
  const DOWNLINK = new Set([
    'xalter', 'xalter_guide_missionid', 'xalter_playername', 'xalter_recover_soldier',
    'xalter_remove_soldier', 'xalter_store_id', 'xalter_title', 'xalter_weather',
    'xalter_wedding_ready', 'xalter_wedding_state', 'xalternextmap', 'xalteropenmail',
    'xalterpet', 'xalterphoto', 'xalterplayer', 'xenter_farm', 'xnewtopic',
  ]);
  const missing = [...cmds].filter(c => !cases.has(c) && !DOWNLINK.has(c)).sort();
  assert.deepEqual(missing, [], `缺少 x 命令 case：${missing.join(',')}`);
  assert.ok(cases.size >= 70, `x 命令 case 太少：${cases.size}`);
});