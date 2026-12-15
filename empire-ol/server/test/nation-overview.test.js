// r=83 mode=1 国家总览（bf.a>0 才会读后续字段）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleNationText, handleNationInfo, handleProfile, handleNation } from '../src/handlers.js';
import { nationOverviewResponse } from '../src/protocol.js';
import * as social from '../src/social.js';
import * as wedding from '../src/wedding.js';
import { sessions } from '../src/sessions.js';
import { addStats } from '../src/playerStats.js';
import { dispatchXCommand } from '../src/xcommands.js';

class DIS {
  constructor(b) { this.b = b; this.p = 0; }
  u8() { return this.b.readUInt8(this.p++); }
  i16() { const v = this.b.readInt16BE(this.p); this.p += 2; return v; }
  i32() { const v = this.b.readInt32BE(this.p); this.p += 4; return v; }
  i64() { const v = this.b.readBigInt64BE(this.p); this.p += 8; return v; }
  utf() { const n = this.b.readUInt16BE(this.p); this.p += 2; const s = this.b.subarray(this.p, this.p + n).toString('utf8'); this.p += n; return s; }
}

function parseOverview(buf) {
  const d = new DIS(buf);
  const o = { head: d.u8(), mode: d.u8(), status: d.i16(), a: d.i32() };
  if (o.a > 0) {
    o.h = d.u8(); o.b = d.utf(); o.k0 = d.utf();
    o.t = d.i32(); o.u = d.i32(); o.v = d.i32(); o.w = d.i32();
    o.x = d.i32(); o.y = d.i32(); o.z = d.i32(); o.A = d.i32(); o.B = d.i32();
    o.C = d.u8(); o.e = d.i32(); o.f = d.i32(); o.g = d.i32(); o.D = d.u8();
    o.c = d.i16(); o.d = d.i32(); o.N = d.i64();
    o.E = d.utf(); o.F = d.utf(); o.G = d.utf(); o.H = d.utf(); o.I = d.utf(); o.J = d.utf(); o.K = d.utf();
    o.l = d.i32(); o.m = d.u8(); o.n = d.u8(); d.i32();
    o.o = d.utf(); o.p = d.i32(); o.q = d.utf(); o.r = d.i32(); o.s = d.i32();
  }
  o.consumed = d.p; o.total = buf.length;
  return o;
}

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `总${t.slice(-6)}`, {}).player;
}

test('r=83 mode=1 国家总览：字段不再全 0，a=numId/名称/公告/皇帝/税率', () => {
  const king = newPlayer('ov');
  const created = social.createNation(king, `总览国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  social.setNationMessage(king, '总览公告');
  social.setNationEnterFee(king, 500);
  social.setNationTax(king, 0.1);
  const buf = handleNationText({ pid: String(king.id), type: '1' });
  const o = parseOverview(buf);
  assert.equal(o.head, 83);
  assert.equal(o.mode, 1);
  assert.equal(o.consumed, o.total, '字节必须恰好消费完');
  assert.equal(o.a, social.nationNumId(social.nationOf(king)));
  assert.equal(o.b, created.nation.name);
  assert.equal(o.k0, '总览公告');
  assert.equal(o.e, 500, '进入费用');
  assert.equal(o.E, king.name, '皇帝名');
  assert.equal(o.K, king.name, '创建者');
  assert.equal(o.C, 10, 'C = 税率 10%');
  assert.equal(o.D, 1, 'D = 国家等级');
  assert.equal(o.c, Number(social.nationOf(king).treasury) + 100, 'c = 国力 = 国库 + 成员×100');
});

test('r=83 mode=1 无国家：a=0 且只发 8 字节', () => {
  const b = nationOverviewResponse(null);
  assert.equal(b.length, 8);
  assert.equal(b.readInt32BE(4), 0);
});
test('r=83 r/s 与 r=26 j/k = 宣战储备金/银（银已接线）', () => {
  const a = newPlayer('wres-a');
  const b = newPlayer('wres-b');
  const na = social.createNation(a, `储A${Date.now()}`).nation;
  const nb = social.createNation(b, `储B${Date.now()}`).nation;
  na.treasury = 1000;
  na.silver = 100;
  const decl = social.declareWar(a, nb.id, 300, { reserveSilver: 40 });
  assert.equal(decl.ok, true, JSON.stringify(decl));
  assert.equal(na.treasury, 700);
  assert.equal(na.silver, 60);

  const o = parseOverview(handleNationText({ pid: String(a.id), type: '1' }));
  assert.equal(o.l, 1, '有战争');
  assert.equal(o.r, 300, 'r = 储备金币');
  assert.equal(o.s, 40, 's = 储备银币');

  const rows = social.warNationRows(a);
  const mine = rows.find(x => x.a === social.nationNumId(nb));
  assert.ok(mine);
  assert.equal(mine.j, 300, 'r=26 p.j = 储备金币');
  assert.equal(mine.k, 40, 'r=26 p.k = 储备银币');

  const list = social.warListRows();
  const warRow = list.find(x => x.j === 300);
  assert.ok(warRow);
  assert.equal(warRow.k, 40, 'r=25 行 k = 储备银币');

  // 清理：避免未结算战争影响后续 r=27 无战争用例（liveops.json 跨文件共享）
  social.settleWar(decl.war.id, na.id);
});

test('r=83 D/t 数据驱动：后台设置国家等级/声望后直接下发', () => {
  const king = newPlayer('meta');
  const created = social.createNation(king, `等级国${Date.now()}`);
  assert.equal(created.ok, true);
  const n = social.nationOf(king);
  assert.equal(n.level, 1, '新建默认 1 级');
  assert.equal(n.rep, 0, '新建默认 0 声望');

  const set = social.setNationMeta(n.id, { level: 6, rep: 1234 });
  assert.equal(set.ok, true);
  assert.equal(set.level, 6);
  assert.equal(set.rep, 1234);

  const o = parseOverview(handleNationText({ pid: String(king.id), type: '1' }));
  assert.equal(o.D, 6, 'bf.D = National level');
  assert.equal(o.t, 1234, 'bf.t = 声望值');
  // 越界值收敛，不把客户端 byte 打崩
  social.setNationMeta(n.id, { level: 999, rep: -5 });
  assert.equal(social.nationOf(king).level, 255);
  assert.equal(social.nationOf(king).rep, 0);
});

test('r=83 mode=3 国家文本：5 行都有内容（公告/税率/入境费不再空）', () => {
  const king = newPlayer('txt');
  const created = social.createNation(king, `文本国${Date.now()}`);
  assert.equal(created.ok, true);
  social.setNationMessage(king, '文本公告');
  social.setNationEnterFee(king, 321);
  social.setNationTax(king, 0.05);
  const b = handleNationText({ pid: String(king.id), type: '3' });
  assert.equal(b[0], 83);
  assert.equal(b[1], 3);
  // 5 个 UTF 依次读
  let p = 4; const lines = [];
  for (let i = 0; i < 5; i++) {
    const n = b.readUInt16BE(p); p += 2;
    lines.push(b.subarray(p, p + n).toString('utf8')); p += n;
  }
  assert.equal(lines[0], created.nation.name);
  assert.ok(lines[1].includes(king.name));
  assert.ok(lines[2].includes('1'));
  assert.equal(lines[3], '公告：文本公告');
  assert.ok(lines[4].includes('5%') && lines[4].includes('321'));
  assert.equal(p, b.length);
});

test('r=84 是国家列表：a=国家数字 id、i=国力；尾部 B/C=自己国库金/银', () => {
  const king = newPlayer('ntail');
  const created = social.createNation(king, `国库国${Date.now()}`);
  assert.equal(created.ok, true);
  const n = social.nationOf(king);
  n.treasury = 12345;
  n.silver = 678;
  const b = handleNationInfo({ pid: String(king.id) });
  assert.equal(b[0], 84);
  const count = b.readInt16BE(3);
  assert.ok(count >= 1, '至少包含自己国家');
  // 行：i32 a + UTF b + i32 i/e/f/g
  let p = 5;
  const rows = [];
  for (let i = 0; i < count; i += 1) {
    const a = b.readInt32BE(p); p += 4;
    const len = b.readUInt16BE(p); p += 2;
    const name = b.subarray(p, p + len).toString('utf8'); p += len;
    const val = b.readInt32BE(p); p += 4;
    const wins = b.readInt32BE(p); p += 4;
    const members = b.readInt32BE(p); p += 4;
    const treasury = b.readInt32BE(p); p += 4;
    rows.push({ a, name, val, wins, members, treasury });
  }
  const mine = rows.find(r => r.name === n.name);
  assert.ok(mine, '自己的国家在列表里');
  assert.equal(mine.a, social.nationNumId(n), 'a = 国家数字 id（客户端 bG 比较用）');
  assert.equal(mine.val, social.nationPower(n), 'type=1 第二列 = 国力');
  assert.equal(mine.members, 1);
  assert.equal(mine.treasury, 12345);
  assert.equal(b[p], 1, 'n2 = 列表类型 1');
  assert.equal(b[p + 1], 0, 'by2 = 建筑筛选（非 type 2 为 0）');
  p += 2;
  assert.equal(b.readInt32BE(p), 12345, 'B = 自己国库金币');
  assert.equal(b.readInt32BE(p + 4), 678, 'C = 自己国库银币');
  assert.equal(b.readInt32BE(p + 8), 0, 'z = 最低储备金币（无配置）');
  assert.equal(b.readInt32BE(p + 12), 0, 'A = 最低储备银币（无配置）');
});

test('r=84 type=4：第二列 = 战功（wins）；type=2 可按建筑等级筛选', () => {
  const king = newPlayer('nwin');
  const created = social.createNation(king, `战功国${Date.now()}`);
  assert.equal(created.ok, true);
  const n = social.nationOf(king);
  n.wins = 7;
  const b = handleNationInfo({ pid: String(king.id), type: '4' });
  let p = 5;
  const count = b.readInt16BE(3);
  let mine = null;
  for (let i = 0; i < count; i += 1) {
    const a = b.readInt32BE(p); p += 4;
    const len = b.readUInt16BE(p); p += 2;
    const name = b.subarray(p, p + len).toString('utf8'); p += len;
    const val = b.readInt32BE(p); p += 4;
    p += 12;
    if (a === social.nationNumId(n)) mine = { name, val };
    if (a === social.nationNumId(n)) break;
  }
  assert.ok(mine);
  assert.equal(mine.val, 7, 'type=4 第二列 = 战功');

  // type=2 + blg=53（民居）：i = 该建筑等级，by2 回传筛选 id 供客户端显示建筑名
  const nb = handleNationInfo({ pid: String(king.id), type: '2', blg: '53' });
  const tailN2 = nb.readUInt8(nb.length - 18);
  assert.equal(tailN2, 2, 'n2=2 → 客户端用 ck.a(by2)+级 作列名');
});

test('r=85：申请人以 bI=7 出现在成员列表，rank=7 只列申请人', () => {
  const king = newPlayer('appk');
  const applicant = newPlayer('appu');
  const created = social.createNation(king, `申请国${Date.now()}`, { joinMode: 'approval' });
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(social.applyNation(applicant, created.nation.id).ok, true);

  const parse85 = (params) => {
    const b = handleNation({ pid: String(king.id), ...params });
    assert.equal(b[0], 85);
    const count = b.readInt16BE(1);
    let p = 3 + 4;
    const rows = [];
    for (let i = 0; i < count; i += 1) {
      const id = b.readInt32BE(p); p += 4;
      const len = b.readUInt16BE(p); p += 2;
      const name = b.subarray(p, p + len).toString('utf8'); p += len;
      rows.push({ id, name, bI: b[p + 2], bM: b[p + 3] });
      p += 4; // level/klass/bI/bM
    }
    return rows;
  };
  const all = parse85({ rank: '0', level: '0' });
  const app = all.find(r => r.id === Number(applicant.id));
  assert.ok(app, 'All 里包含申请人');
  assert.equal(app.bI, 7, '申请人 bI=7（客户端「批准申请」按钮依据）');
  assert.equal(all.find(r => r.id === Number(king.id)).bI, 4, '国王 bI=4');

  const onlyApp = parse85({ rank: '7', level: '0' });
  assert.deepEqual(onlyApp.map(r => r.id), [Number(applicant.id)], 'rank=7 只列申请人');
});

test('r=83 mode1 战争状态：l>0、敌对国名、攻/守角色 m/n', () => {
  const a = newPlayer('wara');
  const b = newPlayer('warb');
  const na = social.createNation(a, `战A${Date.now()}`);
  const nb = social.createNation(b, `战B${Date.now()}`);
  assert.equal(na.ok && nb.ok, true);
  const w = social.declareWar(a, nb.nation.id, 0);
  assert.equal(w.ok, true, JSON.stringify(w));

  const oa = parseOverview(handleNationText({ pid: String(a.id), type: '1' }));
  assert.equal(oa.l, 1, 'l>0 才有战争状态');
  assert.equal(oa.m, 0, '攻方 m=0 → 宣战');
  assert.equal(oa.o, nb.nation.name, '敌对国名');

  const ob = parseOverview(handleNationText({ pid: String(b.id), type: '1' }));
  assert.equal(ob.l, 1);
  assert.equal(ob.n, 1, '守方 n=1 → 应战');
  assert.equal(ob.o, na.nation.name);
  social.settleWar(w.war.id, nb.nation.id);   // 清理：避免影响其它 r=27 无战争用例
});

test('xcountryaccept：批准后申请人 bI 7→1 且 nationId 回写（r=85 立刻可见）', () => {
  const king = newPlayer('acc-k');
  const applicant = newPlayer('acc-u');
  const created = social.createNation(king, `批准国${Date.now()}`, { joinMode: 'approval' });
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(social.applyNation(applicant, created.nation.id).ok, true);
  assert.equal(applicant.nationId ?? null, null, '申请阶段还没有国家');

  const r = dispatchXCommand(king, `xcountryaccept ${applicant.id}`, {
    resolvePlayer: id => accounts.findPlayer(String(id)),
    players: accounts.state.players || [],
  });
  assert.equal(r.handled, true);
  assert.equal(r.result.ok, true, JSON.stringify(r.result));
  assert.equal(applicant.nationId, created.nation.id, 'nationId 回写到申请人');
  assert.equal(social.nationOf(applicant).id, created.nation.id);

  const parse85 = (pid, rank) => {
    const b = handleNation({ pid: String(pid), rank: String(rank), level: '0' });
    const count = b.readInt16BE(1);
    let p = 3 + 4;
    const rows = [];
    for (let i = 0; i < count; i += 1) {
      const id = b.readInt32BE(p); p += 4;
      const len = b.readUInt16BE(p); p += 2;
      const name = b.subarray(p, p + len).toString('utf8'); p += len;
      rows.push({ id, name, bI: b[p + 2] });
      p += 4;
    }
    return rows;
  };
  const all = parse85(king.id, 0);
  assert.equal(all.find(x => x.id === Number(applicant.id)).bI, 1, '批准后 bI=1');
  assert.deepEqual(parse85(king.id, 7), [], '申请人队列清空');
  assert.equal(parse85(applicant.id, 0).length, 2, '申请人自己也能查看国家成员');
});

test('bit9 实体带真实国家 id/名称/官阶/称号，不再读空字段', async () => {
  const { mapSegmentPayload } = await import('../src/handlers.js');
  const king = newPlayer('bx2');
  king.title = '大侠';
  const created = social.createNation(king, `实体国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  const b = mapSegmentPayload('bx2', 1, king.id);
  const n = b.readUInt16BE(0);
  assert.ok(n >= 1, '至少含自己');
  let p = 2;
  const readUtf = () => { const len = b.readUInt16BE(p); p += 2; const s = b.subarray(p, p + len).toString('utf8'); p += len; return s; };
  assert.equal(b.readInt32BE(p), Number(king.id)); p += 4;
  assert.equal(readUtf(), king.name);
  assert.equal(readUtf(), '大侠', 'bm = 称号');
  assert.equal(b.readUInt8(p), Number(king.level) || 1); p += 1;
  assert.equal(b.readInt32BE(p), social.nationNumId(social.nationOf(king))); p += 4;
  assert.equal(readUtf(), created.nation.name, 'bH = 国家名');
  assert.equal(b.readUInt8(p), 4, 'bI = 国王');
});

test('r=41 角色详情：bm/bG/bH/bI/aH 用玩家真实称号/国家/官阶/配偶', () => {
  const king = newPlayer('prof');
  king.title = '大侠';
  const spouse = newPlayer('profsp');
  const created = social.createNation(king, `档案国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  wedding.setPlayerResolver(id => accounts.findPlayer(id));
  addStats(king, { wins: 4, kills: 7, nationContrib: 1, rep: 2 });
  const wed = wedding.marry({ hostPid: king.id, spousePid: spouse.id });
  assert.equal(wed.ok, true, JSON.stringify(wed));

  const b = handleProfile({ pid: String(king.id) });
  assert.equal(b[0], 41);
  assert.equal(b.readInt16BE(1), 0);
  let p = 3;
  // bxDetailEntity：bk bF gx gy bz bA by look bn bB bC bD _ by4
  p += 4 + 4 + 1 + 1 + 4 + 4 + 4 + 1 + 1 + 4 + 4 + 1 + 1 + 1;
  const u16 = () => { const n = b.readUInt16BE(p); p += 2; return n; };
  const utf = () => { const n = u16(); const s = b.subarray(p, p + n).toString('utf8'); p += n; return s; };
  assert.equal(utf(), king.name);
  assert.equal(utf(), '大侠', 'bm = 称号');
  assert.equal(b.readUInt8(p), Number(king.level) || 1); p += 1;
  assert.equal(b.readInt32BE(p), social.nationNumId(social.nationOf(king))); p += 4;
  assert.equal(utf(), created.nation.name, 'bH = 所属国家');
  assert.equal(b.readUInt8(p), 4, 'bI = 国王'); p += 1;
  assert.ok(b.readUInt8(p) === 0); p += 1; // bo
  assert.equal(b.readInt32BE(p), 2, 'aA = 声望值'); p += 4;
  assert.equal(b.readUInt8(p), 4, '尾部 bI 也是官阶'); p += 1;
  assert.equal(b.readInt32BE(p), 1, 'ar = 国家贡献度'); p += 4;
  assert.equal(utf(), spouse.name, 'aH = 配偶');
  assert.equal(b.readInt32BE(p), 4, 'aE = 胜利次数'); p += 4;
  assert.equal(b.readInt32BE(p), 7, 'aF = 杀敌次数');
});

test('r=85 成员行：bI=真实官阶，bM bit0=在线状态', () => {
  const king = newPlayer('n85k');
  const member = newPlayer('n85m');
  const created = social.createNation(king, `成员国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(social.joinNation(member, created.nation.id).ok, true);
  sessions.touch(member.id, { mapId: 1, x: 8, y: 6 });   // 只有成员在线

  const b = handleNation({ r: '85', pid: String(king.id) });
  assert.equal(b[0], 85);
  const n = b.readInt16BE(1);
  assert.equal(n, 2, '国王 + 成员');
  assert.equal(b.readInt32BE(3), social.nationNumId(social.nationOf(king)));
  let p = 7;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const id = b.readInt32BE(p); p += 4;
    const len = b.readUInt16BE(p); p += 2;
    const name = b.subarray(p, p + len).toString('utf8'); p += len;
    const level = b.readUInt8(p++); const klass = b.readUInt8(p++);
    const bI = b.readUInt8(p++); const bM = b.readUInt8(p++);
    rows.push({ id, name, level, klass, bI, bM });
  }
  assert.equal(p, b.length, 'r=85 字节完全消费');
  const k = rows.find(r => r.id === Number(king.id));
  const m = rows.find(r => r.id === Number(member.id));
  assert.equal(k.bI, 4, '国王 = 4');
  assert.equal(m.bI, 1, '国民 = 1');
  assert.equal(k.bM & 1, 0, '国王未建立会话 → 不在线');
  assert.equal(m.bM & 1, 1, '成员有会话 → 在线');
});




test('国战结算：胜方 wins+1 / 败方 losses+1，r=83 A/B 同步', () => {
  const a = newPlayer('ww-win');
  const b = newPlayer('ww-lose');
  const na = social.createNation(a, `胜国${Date.now() % 100000}`);
  const nb = social.createNation(b, `败国${Date.now() % 100000}`);
  assert.equal(na.ok, true, JSON.stringify(na));
  assert.equal(nb.ok, true, JSON.stringify(nb));
  const decl = social.declareWar(a, nb.nation.id, 0);
  assert.equal(decl.ok, true, JSON.stringify(decl));
  // 国战中：p = 剩余分钟、r/s = 储备金（不是击打/战败）
  const ow = parseOverview(handleNationText({ pid: String(a.id), type: '1' }));
  assert.equal(ow.l, 1, '有战争');
  assert.ok(ow.p > 0, `国战剩余分钟应 >0，实际 ${ow.p}`);
  assert.equal(ow.r, 0, 'r = 储备金，不是 wins');
  assert.equal(ow.s, 0, 's = 储备银');
  assert.equal(social.settleWar(decl.war.id, na.nation.id).ok, true);

  assert.equal(social.nationOf(a).wins, 1, '胜方击打 +1');
  assert.equal(social.nationOf(b).losses, 1, '败方战败 +1');

  const oa = parseOverview(handleNationText({ pid: String(a.id), type: '1' }));
  assert.equal(oa.A, 1, 'r=83 A = 击打次数');
  assert.equal(oa.r, 0, 'r/s 仍是储备金（结算后 wins=1 不能串到 r）');
  assert.equal(oa.B, 0, '胜方战败仍 0');
  const ob = parseOverview(handleNationText({ pid: String(b.id), type: '1' }));
  assert.equal(ob.A, 0);
  assert.equal(ob.B, 1, 'r=83 B = 战败次数');
  assert.equal(ob.consumed, ob.total, '字节仍消费完');
});


test('r=83 资源列顺序：x=木材、y=铁矿、z=石材（ck.q 23/24/25 列）', () => {
  const p = newPlayer('reso');
  const c = social.createNation(p, `资国${Date.now() % 100000}`);
  assert.equal(c.ok, true, JSON.stringify(c));
  const n = social.nationOf(p);
  n.resources = { wood: 11, stone: 22, iron: 33 };
  const o = parseOverview(handleNationText({ pid: String(p.id), type: '1' }));
  assert.equal(o.x, 11, '木材');
  assert.equal(o.y, 33, '铁矿（q[22]=av.d(402)）');
  assert.equal(o.z, 22, '石材（q[23]=av.d(401)）');
  assert.equal(o.consumed, o.total);
});

// r=85 请求的 `level` 是显示模式（av.aQ）：3=国家贡献度、4=最后登录。
// ai.A @ ai.java:5054-5057：模式 3/4 时每行末尾多读一个 i32 `bx.bz`。
function parseMembers(buf, withBz) {
  assert.equal(buf[0], 85);
  const n = buf.readInt16BE(1);
  let p = 3;
  const nationId = buf.readInt32BE(p); p += 4;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const id = buf.readInt32BE(p); p += 4;
    const len = buf.readUInt16BE(p); p += 2;
    const name = buf.subarray(p, p + len).toString('utf8'); p += len;
    const level = buf.readUInt8(p++); const klass = buf.readUInt8(p++);
    const bI = buf.readUInt8(p++); const bM = buf.readUInt8(p++);
    const row = { id, name, level, klass, bI, bM };
    if (withBz) { row.bz = buf.readInt32BE(p); p += 4; }
    rows.push(row);
  }
  return { nationId, rows, consumed: p, total: buf.length };
}

test('r=85 level=3（国家贡献度）：每行尾部 i32 bz = nationContrib', () => {
  const king = newPlayer('n85c-k');
  const member = newPlayer('n85c-m');
  const created = social.createNation(king, `贡献国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(social.joinNation(member, created.nation.id).ok, true);
  addStats(member, { nationContrib: 7 });
  const parsed = parseMembers(handleNation({ r: '85', pid: String(king.id), level: '3' }), true);
  assert.equal(parsed.consumed, parsed.total, '模式 3 每行含 bz，字节恰好消费完');
  const m = parsed.rows.find(r => r.id === Number(member.id));
  assert.equal(m.bz, 7, 'bz = 国家贡献度');
  const k = parsed.rows.find(r => r.id === Number(king.id));
  assert.equal(k.bz, 0, '国王未贡献 → 0');
});

test('r=85 level=4（最后登录）：离线成员 bz = 距上次登录秒数，在线为 0', () => {
  const king = newPlayer('n85l-k');
  const member = newPlayer('n85l-m');
  const created = social.createNation(king, `登录国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(social.joinNation(member, created.nation.id).ok, true);
  const before = Math.floor(Date.now() / 1000);
  accounts.updatePlayer(member.id, { lastLoginAt: (before - 125) * 1000 });
  sessions.touch(king.id, { mapId: 1, x: 8, y: 6 }); // 国王在线
  const parsed = parseMembers(handleNation({ r: '85', pid: String(king.id), level: '4' }), true);
  assert.equal(parsed.consumed, parsed.total, '模式 4 每行含 bz，字节恰好消费完');
  const m = parsed.rows.find(r => r.id === Number(member.id));
  assert.ok(m.bz >= 124 && m.bz <= 127, `离线成员 bz≈125，实际 ${m.bz}`);
  const k = parsed.rows.find(r => r.id === Number(king.id));
  assert.equal(k.bz, 0, '在线成员 bz=0（客户端显示 --）');
});

test('r=85 无 level（默认模式）：不发 bz，旧布局不变', () => {
  const king = newPlayer('n85d');
  const created = social.createNation(king, `默认国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  const parsed = parseMembers(handleNation({ r: '85', pid: String(king.id) }), false);
  assert.equal(parsed.consumed, parsed.total, '默认模式不含 bz');
});

// r=85 请求的 `rank` = 官阶筛选 av.aP（窗口 141 标题「官阶 <av.t[av.aP]>」）。
// av.t @ av.java:1602 = All/Apply/National/General/King/Soldier/Mercenary/For new national。
// 客户端自身不筛行，筛选只能由服务端做。
test('r=85 rank 官阶筛选：2=国民 / 3=将军 / 4=国王 / 5..7 无成员', () => {
  const king = newPlayer('n85r-k');
  const national = newPlayer('n85r-n');
  const general = newPlayer('n85r-g');
  const created = social.createNation(king, `官阶国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(social.joinNation(national, created.nation.id).ok, true);
  assert.equal(social.joinNation(general, created.nation.id).ok, true);
  const ap = social.appointOfficer(king, general.id, 'general');
  assert.equal(ap.ok, true, JSON.stringify(ap));

  const idsOf = (rank) => parseMembers(handleNation({
    r: '85', pid: String(king.id), ...(rank ? { rank: String(rank) } : {}),
  }), false).rows.map(x => x.id);

  assert.deepEqual(new Set(idsOf(4)), new Set([Number(king.id)]), '4 King → 国王');
  assert.deepEqual(new Set(idsOf(3)), new Set([Number(general.id)]), '3 General → 将军');
  assert.deepEqual(new Set(idsOf(2)), new Set([Number(national.id)]), '2 National → 国民');
  assert.deepEqual(idsOf(5), [], '5 Soldier → 本实现无军队行');
  assert.deepEqual(idsOf(6), [], '6 Mercenary → 无雇佣兵行');
  assert.deepEqual(idsOf(7), [], '7 For new national → 申请走 r=84 type=2');
  assert.equal(idsOf(0).length, 3, '0 All → 全部成员');
});

// 窗口 141 p(int) @ bi.java:8845-8858 的 4 个排序方向 → av.aQ：
//   1 贡献降序(aQ=3) / 2 等级(aQ=1) / 3 最后登录(aQ=4) / 4 入国时间(aQ=5)。
// 客户端不本地排序，顺序由服务端给。
test('r=85 排序方向 level=1/3/4/5', () => {
  const king = newPlayer('n85s-k');
  const m1 = newPlayer('n85s-1');
  const m2 = newPlayer('n85s-2');
  const m3 = newPlayer('n85s-3');
  const created = social.createNation(king, `排序国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  for (const p of [m1, m2, m3]) assert.equal(social.joinNation(p, created.nation.id).ok, true);

  accounts.updatePlayer(king.id, { level: 1, createdAt: 1000, lastLoginAt: 1000 });
  accounts.updatePlayer(m1.id, { level: 5, createdAt: 2000, lastLoginAt: 2000 });
  accounts.updatePlayer(m2.id, { level: 20, createdAt: 3000, lastLoginAt: 4000 });
  accounts.updatePlayer(m3.id, { level: 10, createdAt: 4000, lastLoginAt: 3000 });
  addStats(m1, { nationContrib: 1 });
  addStats(m2, { nationContrib: 9 });
  addStats(m3, { nationContrib: 5 });

  const order = (mode) => parseMembers(handleNation({
    r: '85', pid: String(king.id), level: String(mode),
  }), mode === 3 || mode === 4).rows.map(x => x.id);

  const K = Number(king.id), A = Number(m1.id), B = Number(m2.id), C = Number(m3.id);
  assert.deepEqual(order(1), [K, A, C, B], 'aQ=1 等级从低到高');
  assert.deepEqual(order(3), [B, C, A, K], 'aQ=3 贡献从高到低');
  assert.deepEqual(order(4), [B, C, A, K], 'aQ=4 最后登录由近到远');
  assert.deepEqual(order(5), [C, B, A, K], 'aQ=5 入国时间由新到旧');

  // 模式 3/4 行尾 bz 仍与排序口径一致
  const c3 = parseMembers(handleNation({ r: '85', pid: String(king.id), level: '3' }), true)
    .rows.find(x => x.id === B);
  assert.equal(c3.bz, 9, '贡献行 bz=9');
});
