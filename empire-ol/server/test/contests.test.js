// 比武大会：r=47 列表 / xapplymatch 报名 / r=48 赛况。
//
// 客户端证据：
//   ai.java:2468  aq 行：[i32 id][u8 mode][UTF 开赛][i16 等级上限][i16 人数上限]
//                [i32 报名费金][i32 银][i32 铜][i32 丢弃]
//                [UTF 冠军奖][i16 数量][i32 丢弃][UTF 亚军奖][i16 数量][i32 丢弃]
//                [UTF 参与奖][i16 数量][u8 在线人数][UTF 报名截止][i32 报名人数]
//   b.java:214-220 奖项：「1st place 40% of the total registration fee」
//                「Second received 20% of the entry fee」
//   bi.java:11681  报名确认 → `xapplymatch <赛事 id>`
//   bi.java:9003   观战 → `r=48&match=<赛事 id>`
//   ai.java:2433   r=48：[48][i16 status][u8 轮次][u8 n] + n×(i32 比赛id, UTF 左, i32 右id, UTF 右)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as contests from '../src/contests.js';
import { liveops } from '../src/liveopsStore.js';
import * as economy from '../src/economy.js';
import { accounts, handleMail, handleRank48 } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';

const SLOT = 60 * 60 * 1000;
const DEADLINE = 45 * 60 * 1000;
const END = 75 * 60 * 1000;

function reset() {
  contests.setPlayerStore(accounts);
  contests.clearAll();
}

let uid = 0;
function makePlayer(prefix, level, gold) {
  const p = accounts.createPlayer(`uid-c-${uid++}`, `${prefix}${Date.now()}${uid}`, {}).player;
  accounts.updatePlayer(p.id, { level, gold });
  p.level = level;
  p.gold = gold;
  return p;
}

function rowsOf(now) {
  return contests.listRows(now);
}

test('r=47：列表按客户端 aq 字段给出赛事、报名费、奖项、人数', () => {
  reset();
  const now = Math.floor(Date.now() / SLOT) * SLOT;
  const rows = rowsOf(now);
  assert.ok(rows.length >= 2, '当前/下一小时至少各 3 个赛事');
  const first = rows[0];
  assert.ok(first.a > 0, '赛事 id');
  assert.ok(first.c.length > 0 && first.d.length > 0, '开赛/截止时间');
  assert.ok(first.e >= 1 && first.f >= 1, '等级/人数上限');
  assert.equal(first.g, 1, '新手场报名费 1 金');
  assert.equal(first.h, 0);
  assert.equal(first.i, 0);
  assert.equal(first.j, '大还丹');
  assert.equal(first.k, 2);
  assert.equal(first.l, '凝神丹');
  assert.equal(first.m, 2);
  assert.equal(first.n, '金创药');
  assert.equal(first.o, 1);
  assert.equal(first.p, 0);
  assert.equal(first.q, 0);

  // 编码回包：head=47，count 与「同一时刻」再取一次的行数一致
  // （不能用上面 rows：测试可能跨整点，第二次 listRows 会切到下一小时）
  const buf = handleMail({ pid: '0', r: '47' });
  assert.equal(buf[0], 47);
  assert.equal(buf.readInt16BE(1), 0);
  assert.equal(buf[3], contests.listRows().length);
});

test('xapplymatch：按赛事 id 报名并扣三币种；重复报名/等级不符被拒', () => {
  reset();
  const slot = Math.floor(Date.now() / SLOT) * SLOT + SLOT;   // 下一个整点场，避免当前场已过报名截止
  const now = slot + 60 * 1000;
  const open = rowsOf(now).find(r => r.b === 0 && r.g === 1);
  const p = makePlayer('新手', 5, 5);

  const r1 = dispatchXCommand(p, `xapplymatch ${open.a}`, {});
  assert.equal(r1.handled, true);
  assert.equal(r1.result.ok, true);
  assert.equal(r1.result.applicants, 1);
  assert.equal(economy.goldOf(p), 4, '报名费 1 金');
  assert.equal(contests.get(open.a, now).applicants.length, 1);
  assert.equal(contests.get(open.a, now).applicants[0].name, p.name);

  const again = contests.apply(p, open.a, { now });
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'already_applied');
  assert.equal(economy.goldOf(p), 4, '重复报名不重复扣费');

  const poor = makePlayer('穷', 5, 0);
  const noMoney = contests.apply(poor, open.a, { now });
  assert.equal(noMoney.ok, false);
  assert.equal(noMoney.reason, 'insufficient_gold');

  // 20 级档（10-20 级）：5 级玩家报不上
  const bracket20 = rowsOf(now).find(r => r.e === 20);
  const badLevel = contests.apply(p, bracket20.a, { now });
  assert.equal(badLevel.ok, false);
  assert.equal(badLevel.reason, 'level_restricted');
});

test('结算：两人报名 → 1v1 对阵 → 40%/20% 奖金 + 参与奖', () => {
  reset();
  const slot = Math.floor(Date.now() / SLOT) * SLOT + SLOT;
  const now = slot + 60 * 1000;
  const elite = contests.listRows(now).find(r => r.e === 30);
  const a = makePlayer('冠军', 28, 10);
  const b = makePlayer('亚军', 25, 10);

  assert.equal(contests.apply(a, elite.a, { now }).ok, true);
  assert.equal(contests.apply(b, elite.a, { now }).ok, true);
  assert.equal(economy.goldOf(a), 7, '30 级档报名费 3 金（10→7）');

  const runningAt = slot + DEADLINE + 60 * 1000;
  const cov = contests.coverage(elite.a, runningAt);
  assert.equal(cov.status, 'running');
  assert.equal(cov.pairs.length, 1, '两人一场比赛');
  assert.equal(cov.pairs[0].b, a.name);
  assert.equal(cov.pairs[0].d, b.name);
  assert.ok(cov.pairs[0].a >= 1_000_000_000, '比赛 id 在 i32 内唯一');

  const doneAt = slot + END + 60 * 1000;
  contests.refresh(doneAt);
  const rec = contests.get(elite.a, doneAt);
  assert.equal(rec.status, 'done');
  // 报名池 = 3×2 = 6 金 → 冠军 2、亚军 1（客户端：40% / 20%）
  assert.equal(economy.goldOf(a), 7 + 2);
  assert.equal(economy.goldOf(b), 7 + 1);
  const bagOf = p => (p.bag || []).reduce((s, x) => s + Number(x.count || 0), 0);
  assert.ok(bagOf(a) >= 5, '冠军：大还丹 ×4 + 参与奖 金创药 ×1');
  assert.ok(bagOf(b) >= 5, '亚军：凝神丹 ×4 + 参与奖 金创药 ×1');

  const payout = rec.payouts.find(x => String(x.pid) === String(a.id));
  assert.equal(payout.gold, 2);
  assert.equal(payout.place, 1);
});

test('人数不足 2 人：到截止时间全额退报名费', () => {
  reset();
  const slot = Math.floor(Date.now() / SLOT) * SLOT + SLOT;
  const now = slot + 60 * 1000;
  const open = contests.listRows(now).find(r => r.g === 1);
  const p = makePlayer('孤单', 5, 3);
  assert.equal(contests.apply(p, open.a, { now }).ok, true);
  assert.equal(economy.goldOf(p), 2);

  const after = slot + DEADLINE + 60 * 1000;
  contests.refresh(after);
  const rec = contests.get(open.a, after);
  assert.equal(rec.status, 'done');
  assert.equal(rec.matches.length, 0);
  assert.equal(economy.goldOf(p), 3, '报名费退回');
  assert.equal(rec.payouts[0].refund, true);
});

test('r=48：按赛事 id 返回轮次与对阵（左/右方名与比赛 id）', () => {
  reset();
  const slot = Math.floor(Date.now() / SLOT) * SLOT + SLOT;
  const now = slot + 60 * 1000;
  const elite = contests.listRows(now).find(r => r.e === 30);
  const a = makePlayer('左方', 28, 10);
  const b = makePlayer('右方', 25, 10);
  contests.apply(a, elite.a, { now });
  contests.apply(b, elite.a, { now });
  const runningAt = slot + DEADLINE + 60 * 1000;
  contests.refresh(runningAt);

  const buf = handleRank48({ match: String(elite.a) });
  assert.equal(buf[0], 48);
  assert.equal(buf.readInt16BE(1), 0);
  assert.equal(buf[3], 1, '轮次 1');
  assert.equal(buf[4], 1, '一场对阵');
  const matchId = buf.readInt32BE(5);
  assert.ok(matchId >= 1_000_000_000);
  const n = buf.readUInt16BE(9);
  assert.equal(buf.toString('utf8', 11, 11 + n), a.name);
});

test('r=35 观战：比赛 id 能反查到赛事与双方', () => {
  reset();
  const slot = Math.floor(Date.now() / SLOT) * SLOT + SLOT;
  const now = slot + 60 * 1000;
  const elite = contests.listRows(now).find(r => r.e === 30);
  const a = makePlayer('观a', 28, 10);
  const b = makePlayer('观b', 25, 10);
  contests.apply(a, elite.a, { now });
  contests.apply(b, elite.a, { now });
  const runningAt = slot + DEADLINE + 60 * 1000;
  contests.refresh(runningAt);
  const cov = contests.coverage(elite.a, runningAt);
  const hit = contests.matchById(cov.pairs[0].a, runningAt);
  assert.equal(hit.contest.id, elite.a);
  assert.equal(hit.match.a.name, a.name);
  assert.equal(hit.match.b.name, b.name);
  assert.ok(hit.match.winner);
});

test('旧版本落盘赛事（不同档位结构）无人报名时原地升级', () => {
  reset();
  const slot = Math.floor(Date.now() / SLOT) * SLOT + SLOT;
  const now = slot + 60 * 1000;
  // 12-15 上一版：key=1 是 30 级档、报名费 5、schema 缺失
  const id = Math.floor(slot / 60000) * 10 + 1;
  liveops.state.contests = {};
  liveops.state.contests[id] = {
    id, key: 1, name: '精英团队比武', mode: 1, levelMax: 30, maxApplicants: 64,
    fee: { gold: 5, silver: 0, copper: 0 },
    awards: { first: { name: '大还丹', count: 5 }, second: { name: '凝神丹', count: 3 }, join: { name: '金创药', count: 2 } },
    slotStart: slot, applyDeadline: slot + DEADLINE, startAt: slot + DEADLINE,
    endsAt: slot + END, status: 'open', applicants: [], matches: [], settledAt: 0, payouts: [],
  };
  const row = contests.listRows(now).find(r => r.a === id);
  assert.ok(row, '同一赛事 id 仍在列表');
  assert.equal(row.e, 20, '升级为当前 key=1 的 20 级档');
  assert.equal(row.g, 2, '报名费随档位重算');
});
