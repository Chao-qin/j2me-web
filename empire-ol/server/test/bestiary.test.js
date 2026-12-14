// 图鉴（怪物/任务）：r=23 列表 + r=24 详情 + 击杀记录 → 完成度。
// 客户端证据：bi.java:13551-13570（子菜单发 r=23）、br.java:29-140、l.java:31-58。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor, handleList23 } from '../src/handlers.js';
import * as bestiary from '../src/bestiary.js';
import { world } from '../src/world.js';

// 测试环境的 world 是内置默认包（3 只怪、无任务）；任务图鉴用例补两条任务。
function ensureQuests() {
  const m = world.getMap(1);
  if (!Array.isArray(m.quests)) m.quests = [];
  if (m.quests.length === 0) {
    m.quests.push(
      { id: 1001, name: '初次狩猎', type: 'kill', count: 3, desc: '击败 3 只荒野狼', reward: { exp: 100, gold: 50, items: [] } },
      { id: 1002, name: '村长的委托', type: 'kill', count: 5, desc: '击败 5 只山贼', reward: { exp: 200, gold: 80, items: [] } },
    );
  }
  return m.quests;
}

function newPlayer(tag = 'best') {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const acc = accounts.createPlayer(`uid-${t}`, `鉴${t.slice(-6)}`, {}).player;
  playerFor(acc.id, world.getMap(1));
  return acc;
}

function parseList(buf) {
  assert.equal(buf[0], 23);
  assert.equal(buf.readInt16BE(1), 0, 'status');
  const by3 = buf[3];
  const percent = buf[4];
  const start = buf.readInt16BE(5);
  const pages = buf.readInt16BE(7);
  const n = buf[9];
  let p = 10;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const b = buf.readInt16BE(p); p += 2;
    const len = buf.readUInt16BE(p); p += 2;
    const d = buf.subarray(p, p + len).toString('utf8'); p += len;
    const k = buf[p]; p += 1;
    rows.push({ b, d, k });
  }
  assert.equal(p, buf.length, '列表字节完全消费');
  return { by3, percent, start, pages, rows };
}

function parseDetail(buf) {
  assert.equal(buf[0], 24);
  assert.equal(buf.readInt16BE(1), 0, 'status');
  const by3 = buf[3];
  let p = 4;
  const b = buf.readInt16BE(p); p += 2;
  const readUtf = () => { const len = buf.readUInt16BE(p); p += 2; const s = buf.subarray(p, p + len).toString('utf8'); p += len; return s; };
  const d = readUtf();
  const k = buf[p]; p += 1;
  const c = buf[p]; p += 1;
  const e = readUtf();
  const out = { by3, b, d, k, c, e };
  if (by3 === 0) {
    out.f = readUtf(); out.g = readUtf(); out.l = buf[p]; p += 1;
    const imgLen = buf.readInt16BE(p); p += 2;
    assert.equal(imgLen, 0, '无图');
  } else {
    out.h = readUtf(); out.i = readUtf(); out.j = readUtf();
  }
  assert.equal(p, buf.length, '详情字节完全消费');
  return out;
}

test('怪物图鉴 r=23：b 是绝对下标、10 条一页、表头带完成度/页数', () => {
  const p = newPlayer('mon');
  const buf = handleList23({ r: '23', pid: String(p.id), type: '0', page: '0' });
  const l = parseList(buf);
  assert.equal(l.by3, 0, '客户端按 by3=0 走固定 10 槽 + ai.y(id) 查表');
  const monsters = world.getMap(1).monsterDefs.slice().sort((a, b) => Number(a.id) - Number(b.id));
  assert.equal(l.rows.length, Math.min(10, monsters.length));
  assert.equal(l.rows[0].b, 0, '第一页从绝对下标 0 开始');
  assert.deepEqual(l.rows.map(r => r.b), monsters.slice(0, 10).map((_, i) => i));
  assert.equal(l.rows[0].d, monsters[0].name);
  assert.equal(l.pages, Math.ceil(monsters.length / 10));
  assert.equal(l.percent, 0, '没击杀记录 → 0%');
  assert.equal(l.rows[0].k, Number(monsters[0].level ?? 1), '第三列 = 等级（br.java:41）');

  if (monsters.length > 10) {
    const page2 = parseList(handleList23({ r: '23', pid: String(p.id), type: '0', page: '1' }));
    assert.equal(page2.start, 10);
    assert.equal(page2.rows[0].b, 10, '第二页从 10 开始，客户端按 b=start+槽位 查表');
  }
});

test('怪物图鉴 r=24：详情字段 f/g 有掉落与出现地图；击杀后完成度上升', () => {
  const p = newPlayer('mon2');
  const first = world.getMap(1).monsterDefs.slice().sort((a, b) => Number(a.id) - Number(b.id))[0];
  const before = parseList(handleList23({ r: '23', pid: String(p.id), type: '0', page: '0' }));
  assert.equal(before.percent, 0);

  // 客户端详情 bookid = 列表里的 b = 绝对下标（不是怪物 id）
  const detail = parseDetail(handleList23({ r: '24', pid: String(p.id), type: '0', bookid: '0' }));
  assert.equal(detail.by3, 0);
  assert.equal(detail.d, first.name);
  assert.equal(detail.k, Number(first.level ?? 1));
  assert.match(detail.e, /等级/);
  assert.match(detail.f, /掉落/);
  assert.ok(detail.g.length > 0, '相关地图行非空');

  // 击杀记录：组 1 的成员都算已发现
  const group = (world.getMap(1).monsterGroups || []).find(g => (g.members || []).length > 0);
  assert.ok(group, '内容包至少有一个怪物组');
  bestiary.recordKill(p, { groups: world.getMap(1).monsterGroups }, group.id);
  const after = parseList(handleList23({ r: '23', pid: String(p.id), type: '0', page: '0' }));
  assert.ok(after.percent > 0, `击杀后完成度 >0（${after.percent}%）`);
  assert.ok(p.bestiary && Object.keys(p.bestiary).length > 0, 'bestiary 落库字段');
});

test('任务图鉴 r=23/r=24：按任务 id 列条目，详情 h/i/j 有奖励与目标', () => {
  const p = newPlayer('quest');
  ensureQuests();
  const buff = handleList23({ r: '23', pid: String(p.id), type: '1', page: '0' });
  const l = parseList(buff);
  assert.equal(l.by3, 1);
  const quests = ensureQuests();
  assert.ok(quests.length > 0);
  assert.equal(l.rows.length, Math.min(10, quests.length));
  assert.equal(l.rows[0].b, 0, '任务图鉴 b 也是绝对下标（br.java:46 固定 10 槽）');
  assert.equal(l.pages, Math.ceil(quests.length / 10));
  assert.equal(l.percent, 0);

  const q = quests[0];
  const detail = parseDetail(handleList23({ r: '24', pid: String(p.id), type: '1', bookid: '0' }));
  assert.equal(detail.by3, 1);
  assert.equal(detail.d, q.name);
  // br.java:296-330 的详情标签：h=完成条件、i=奖励、j=位置/类型
  assert.ok(detail.h.length > 0, '完成条件非空');
  assert.match(detail.i, /经验/);
  assert.ok(detail.j.length > 0, '类型行非空');
});

test('任务图鉴完成度：done/claimed 计入', () => {
  const p = newPlayer('quest2');
  const q = ensureQuests()[0];
  p.quests = { [String(q.id)]: { state: 'done', progress: 1 } };
  const all = parseList(handleList23({ r: '23', pid: String(p.id), type: '1', page: '0' }));
  assert.equal(all.percent, Math.round(100 / ensureQuests().length), '完成度按已完成任务算');
});
test('图鉴过滤：stype=1 只看已完成、stype=2 只看未完成（b 仍为绝对下标）', () => {
  const p = newPlayer('filter');
  const groups = world.getMap(1).monsterGroups || [];
  const g1 = groups.find(g => (g.members || []).length > 0);
  assert.ok(g1);
  bestiary.recordKill(p, { groups }, g1.id);
  const doneIds = new Set((g1.members || []).map(x => Number(x.id)));

  const all = parseList(handleList23({ r: '23', pid: String(p.id), type: '0', page: '0', stype: '0' }));
  const done = parseList(handleList23({ r: '23', pid: String(p.id), type: '0', page: '0', stype: '1' }));
  const undone = parseList(handleList23({ r: '23', pid: String(p.id), type: '0', page: '0', stype: '2' }));
  assert.ok(done.rows.length < all.rows.length, '已完成应过滤掉未击杀');
  assert.ok(undone.rows.length < all.rows.length, '未完成应过滤掉已击杀');
  assert.equal(done.rows.length + undone.rows.length, all.rows.length, '两种过滤互补');
  // b 仍是原始绝对下标：详情按 b 能查到正确怪物
  for (const row of done.rows) {
    const d = parseDetail(handleList23({ r: '24', pid: String(p.id), type: '0', bookid: String(row.b) }));
    assert.ok(d.d.length > 0);
  }
  const doneNames = new Set(done.rows.map(r => r.d));
  const monsters = world.getMap(1).monsterDefs;
  for (const id of doneIds) {
    const m = monsters.find(x => Number(x.id) === id);
    if (m && doneNames.size) assert.ok(doneNames.has(m.name), `已完成应含 ${m.name}`);
  }
});

test('任务图鉴过滤：stype=1/2 按完成状态过滤，b 保留绝对下标', () => {
  const p = newPlayer('qfilter');
  const quests = ensureQuests();
  // 直接把第一条标记完成（quests.js 状态字段与 isQuestDone 同源）
  if (typeof p.quests !== 'object' || !p.quests) p.quests = {};
  p.quests[String(quests[0].id)] = { state: 'claimed' };
  const done = parseList(handleList23({ r: '23', pid: String(p.id), type: '1', page: '0', stype: '1' }));
  const undone = parseList(handleList23({ r: '23', pid: String(p.id), type: '1', page: '0', stype: '2' }));
  assert.ok(done.rows.every(r => r.b === 0), '已完成只有第一条');
  assert.ok(undone.rows.every(r => r.b !== 0), '未完成不含第一条');
});
