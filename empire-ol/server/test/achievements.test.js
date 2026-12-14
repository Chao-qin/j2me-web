// 成就（r=107 type=1）/ 称号（type=2）：列表、领取、称号解锁与设置。
// 客户端证据：bi.java:13475-13490 / 11745-11829、ai.java:3750、bl.java:20-170、bm.java。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor, handleTaskList } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as achievements from '../src/achievements.js';
import { goldOf } from '../src/economy.js';
import { world } from '../src/world.js';

// ★ 测试进程共用 EMPIRE_DATA_DIR，角色会落盘影响后续测试文件（arena 的对手列表、
//   protocol 里 findPlayer('1') 的存在性）。所以角色**不删除**，只把临时改过的
//   等级恢复成 1；level 10 只在单个用例内出现，并用 t.after 还原。
function newPlayer(tag = 'ach') {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const acc = accounts.createPlayer(`uid-${t}`, `成${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  return acc;
}

function levelUpForTest(t, player, level = 10) {
  player.level = level;
  t.after(() => { player.level = 1; player.exp = 0; });
}

function deps() {
  return { resolvePlayer: id => accounts.findPlayer(id), players: accounts.state.players || [] };
}

function parseList(buf) {
  assert.equal(buf[0], 107);
  const n = buf.readInt16BE(1);
  const mode = buf[3];
  let p = 4;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const a = buf.readInt16BE(p); p += 2;
    const b = buf[p]; p += 1;
    const readUtf = () => { const len = buf.readUInt16BE(p); p += 2; const s = buf.subarray(p, p + len).toString('utf8'); p += len; return s; };
    if (mode === 1) {
      const c = readUtf(); const d = readUtf(); const e = readUtf();
      const f = buf[p]; p += 1;
      const g = buf.readInt32BE(p); p += 4;
      const h = readUtf();
      const it = buf[p]; p += 1;
      const m = buf.readInt32BE(p); p += 4;
      const j = buf.readInt32BE(p); p += 4;
      const k = buf.readInt32BE(p); p += 4;
      const l = buf.readInt32BE(p); p += 4;
      const note = readUtf();
      rows.push({ a, b, c, d, e, f, g, h, i: it, m, j, k, l, n: note });
    } else {
      rows.push({ a, b, n: readUtf() });
    }
  }
  assert.equal(p, buf.length, '列表字节完全消费');
  return { mode, rows };
}

test('成就列表：等级达标/未达标进度、奖励字段与分页', (t) => {
  const p = newPlayer('list');
  levelUpForTest(t, p);
  const page = parseList(handleTaskList({ pid: String(p.id), type: '1', page: '0' }));
  assert.equal(page.mode, 1, '成就窗是富行');
  const first = page.rows.find(r => r.a === 1);
  assert.ok(first, '包含「初出茅庐」');
  assert.equal(first.c, '初出茅庐');
  assert.equal(first.b, 1, '行 b = 等级（客户端显示 "1级"）');
  assert.equal(first.f, 100, '等级 10 → 100%');
  assert.equal(first.m, 200, 'm = 经验奖励');
  assert.equal(first.j, 100, 'j = 金币奖励');
  assert.match(first.e, /10\/10/, 'e = 目前进度（客户端加 "(目前 …)"）');
  assert.equal(page.rows.length, 6, '6 条成就');
});

test('成就领取：一次性、等级匹配、进度不足拒绝', (t) => {
  const p = newPlayer('claim');
  levelUpForTest(t, p);
  const beforeGold = goldOf(p);
  const beforeExp = Number(p.exp) || 0;
  const r = dispatchXCommand(p, 'xachievereward 1 1', deps());
  assert.equal(r.result.ok, true, JSON.stringify(r.result));
  assert.equal(goldOf(p), beforeGold + 100);
  assert.ok((Number(p.exp) || 0) > beforeExp, '经验奖励到账');
  assert.ok(p.achievements['1:1'], '领取时间已落库');

  assert.equal(dispatchXCommand(p, 'xachievereward 1 1', deps()).result.reason, 'already_claimed');
  assert.equal(dispatchXCommand(p, 'xachievereward 1 2', deps()).result.reason, 'level_mismatch');
  // 未完成（新号等级 1）
  const q = newPlayer('claim2');
  assert.equal(dispatchXCommand(q, 'xachievereward 1 1', deps()).result.reason, 'not_complete');
});

test('领取后从列表消失；称号解锁并可设置/清空', (t) => {
  const p = newPlayer('title');
  levelUpForTest(t, p);
  assert.deepEqual(achievements.titleRows(p), [], '未领取成就时没有称号');
  dispatchXCommand(p, 'xachievereward 1 1', deps());
  const rows = parseList(handleTaskList({ pid: String(p.id), type: '1', page: '0' }));
  assert.ok(!rows.rows.some(r => r.a === 1), '已领取的成就不再出现在列表');
  const titles = parseList(handleTaskList({ pid: String(p.id), type: '2', page: '0' }));
  assert.equal(titles.mode, 0, '称号窗是短行');
  assert.deepEqual(titles.rows.map(r => r.n), ['初出茅庐']);

  assert.equal(dispatchXCommand(p, 'xsettitle 1 0', deps()).result.ok, true);
  assert.equal(p.title, '初出茅庐');
  assert.equal(dispatchXCommand(p, 'xsettitle 0 0', deps()).result.ok, true);
  assert.equal(p.title, '');
  // 未解锁称号
  const q = newPlayer('title2');
  assert.equal(dispatchXCommand(q, 'xsettitle 2 0', deps()).result.reason, 'title_locked');
});

test('成就进度来源：击杀数、金币、任务、图鉴、国家', () => {
  const p = newPlayer('prog');
  p.bestiary = { 5001: 30, 5002: 20 };            // 50 杀 → 百战老兵完成
  p.quests = {};
  for (let i = 0; i < 10; i++) p.quests[String(1000 + i)] = { state: i % 2 ? 'done' : 'claimed' };
  p.nationId = 'n_x';
  const rows = parseList(handleTaskList({ pid: String(p.id), type: '1', page: '0' })).rows;
  const byId = Object.fromEntries(rows.map(r => [r.a, r]));
  assert.equal(byId[2].f, 100, '50 杀');
  assert.equal(byId[4].f, 100, '10 个任务');
  assert.equal(byId[5].f, 20, '2 种怪物 / 10');
  assert.equal(byId[6].f, 100, '已入国');
  assert.ok(byId[5].g > 0, '图鉴学者带物品奖励');
});