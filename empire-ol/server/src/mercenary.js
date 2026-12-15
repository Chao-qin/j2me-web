// 佣兵 / 士兵（Mercenary）：r=45 我的佣兵、r=46 候选与详情、xrentplayer / xremovesoldier
//
// 客户端证据：
//   av.java:1623      主菜单 av.O 第 10 项 "Mercenary"
//   bi.java:13124     "Mercenary" → ai.C() = r=45&type=1 → 窗口 e（我的佣兵）
//   bi.java:5772/5779 窗口码 40 → ai.D() = r=46&type=1 → 窗口 g（可租用角色列表）
//                     窗口码 41 → ai.B() = r=45&type=4 → 窗口 bg（回收列表）
//   ai.java:2235      r=46 type=1 解析：`[46][i16 status][u8 ?][u8 n]`
//                     每条 `bk(i32) bl(UTF) bu(u8) bw(u8)`
//   ai.java:2194      r=46 type=2 解析：`[46][i16 status][u8 ?][u8 al][u8 am][u8 nSkills]`
//                     + n×bz + `i32 租金×3 i32(丢弃) u8 税率 i16 租期 i32 广告时长`
//   ai.java:2262      r=45 解析：`[45][i16 status][u8 ?][u8 n]` + n×完整 bv
//   bi.java:11515     g 窗口 → ai.t(sid) = r=46&sid=&type=2（拉技能/租金）
//   bi.java:11555     确认框 195 → `xrentplayer <sid> <sk1> <lv1> <sk2> <lv2> <金> <银> <铜> <介绍>`
//   bi.java:11589     我的佣兵窗口 196 → `xremovesoldier <sid>`
//
// 数据：player.mercenaries = [{ sid, eid, name, level, klass, race, gender, face,
//        bz, bA, by, hp/maxHp, mp/maxMp, skills:[id…], rent, expiresAt, intro, at, active }]
//
// 出战（r13 bit8）：客户端 ai.g() @ ai.java:686 用 bx.bF 组装 ai.g.bJ：
//   bF == bk 的实体是队长，其它 bF 指向队长的实体进 bJ；窗口 e 的
//   `e.b(bv)` @ e.java:88 再按 **bk == bv.bk** 判断显示 Play / Not played。
//   所以佣兵实体必须以 r=45 行里的 id (= eid) 下发，且 eid >= 1000
//   （ai.g() 只处理 bk >= 1000 的实体），bF = 主人 pid。

import * as economy from './economy.js';
import * as skills from './skills.js';

export const MAX_MERCENARIES = 3;
// 佣兵实体 id 基址：必须 >=1000（ai.java:692 跳过 bk<1000），
// 且不应和真实角色 pid 撞号。1000000 + owner*10 + n 对现有账号足够。
const EID_BASE = 1_000_000;
const RENT_MINUTES = 180;
const TAX_PERCENT = 10;

function listOf(player) {
  if (!player) return [];
  if (!Array.isArray(player.mercenaries)) player.mercenaries = [];
  const now = Date.now();
  // 过期自动回收（与租期一致，客户端窗口显示剩余时间）
  player.mercenaries = player.mercenaries.filter(m => m && Number(m.expiresAt || 0) > now);
  // 老存档没有 eid：按主人 pid + 槽位补一个稳定 id（客户端 bJ 需要 >=1000）
  const ownerId = Number(player.id) || 0;
  const used = new Set(player.mercenaries.map(m => Number(m.eid)).filter(n => n > 0));
  for (let i = 0; i < player.mercenaries.length; i++) {
    const m = player.mercenaries[i];
    if (Number(m.eid) > 0) continue;
    let id = EID_BASE + ownerId * 10 + i;
    while (used.has(id)) id++;
    m.eid = id;
    used.add(id);
  }
  return player.mercenaries;
}

/** 价格：按目标等级线性，最低 500 金。客户端窗口显示「最低租金」。 */
export function rentPriceOf(target) {
  const lv = Math.max(1, Number(target?.level) || 1);
  return Math.max(500, lv * 50);
}

/**
 * 技能 id/等级 → r=45 行 bz[]（ai.q @ ai.java:3541）。
 * 客户端窗口 190/bg 的「查看」→ cp(191) 用 c==2 被动 / c==3 主动显示名称+等级
 * （cp.java:843-855）；字段与 r=46 type=2 的 bz 行一致。
 */
function skillRecords(ids = [], levels = []) {
  return (Array.isArray(ids) ? ids : []).slice(0, 6).map((id, i) => {
    const def = skills.skillDef(Number(id)) || {};
    return {
      a: Number(id) || 0,
      b: Number((levels || [])[i]) || 1,
      c: def.kind === 'heal' ? 2 : 3,   // 2=被动/治疗，3=主动（与 detail 同口径）
      d: String(def.name || `技能${id}`),
      e: String(def.desc || ''),
      l: Number(def.attackType) || 1,
      p: Number(def.useMP) || 0,
      n: 11,
    };
  }).filter(r => r.a > 0);
}

/** r=45 type=1：我的佣兵（窗口 e，bv 行）。 */
export function listHired(player) {
  return listOf(player).map(m => ({
    // ★ 行 id 用实体 id（eid），客户端窗口 e 用它和 ai.g.bJ 的 bx.bk 对比；
    //   命令（xsoldierjoin/remove）回传的也是这个 id，服务端两种 id 都认。
    id: Number(m.eid) || Number(m.sid) || 0,
    // ba = 回收列表（type=4）里「取消租用」回传的值（bg 窗口菜单 xrecyclesoldier）。
    ba: Number(m.sid) || Number(m.eid) || 0,
    sid: String(m.sid || ''),
    name: String(m.name || ''),
    level: Number(m.level) || 1,
    klass: Number(m.klass) || 0,
    race: Number(m.race) || 0,
    gender: Number(m.gender) || 0,
    hp: Number(m.hp) || 100,
    maxHp: Number(m.maxHp) || 100,
    mp: Number(m.mp) || 0,
    maxMp: Number(m.maxMp) || 50,
    // 客户端 e.java 用 aa（剩余时间，分钟）显示 "Time left:"
    aa: Math.max(0, Math.floor((Number(m.expiresAt || 0) - Date.now()) / 60000)),
    // bg 窗口第 2 列排序值 + 第 3 列价格（回购价 = 租金的 50%）
    aj: Number(m.level) || 1,
    ag: recycleRefundOf(m),
    ah: 0,
    ai: 0,
    // cp(191) 技能页：c==2 被动 / c==3 主动
    skills: skillRecords(m.skills, m.skillLevels),
  }));
}

/** 回购价：租金的 50%，最低 1 金。 */
export function recycleRefundOf(m) {
  const rent = Number(m?.rent) || rentPriceOf(m || {});
  return Math.max(1, Math.floor(rent * 0.5));
}

// ── 系统佣兵（r=45 type=3「System mercenaries」）────────────────────
// ba 必须 > 0 且不和玩家 pid 冲突；用 900000+ 段。
export const SYSTEM_MERC_BASE = 900000;
export const SYSTEM_MERCS = Object.freeze([
  { ba: 900001, name: '见习剑士', level: 5, klass: 1, race: 1, gender: 1, hp: 320, maxHp: 320, mp: 40, maxMp: 40, gold: 600 },
  { ba: 900002, name: '游侠弓手', level: 8, klass: 2, race: 2, gender: 2, hp: 420, maxHp: 420, mp: 60, maxMp: 60, gold: 900 },
  { ba: 900003, name: '秘法师', level: 12, klass: 3, race: 3, gender: 1, hp: 560, maxHp: 560, mp: 120, maxMp: 120, gold: 1500 },
]);

function mercRowOf(row, ba, price) {
  const learned = skills.learnedOf(row);   // 玩家角色才有技能；系统模板为空
  return {
    // bg 窗口只读 bk（丢弃）+ ba + bl + aj/ag/ah/ai（比价与排序）
    id: Number(ba) || 0,
    ba: Number(ba) || 0,
    name: String(row.name || ''),
    level: Number(row.level) || 1,
    klass: Number(row.klass) || 0,
    race: Number(row.race) || 0,
    gender: Number(row.gender) || 0,
    hp: Number(row.hp) || 100,
    maxHp: Number(row.maxHp) || Number(row.hp) || 100,
    mp: Number(row.mp) || 0,
    maxMp: Number(row.maxMp) || 50,
    aj: Number(row.level) || 1,
    ag: Math.max(0, Math.trunc(Number(price) || 0)),
    ah: 0,
    ai: 0,
    skills: skillRecords(learned.map(s => s.id), learned.map(s => s.level)),
  };
}

/** r=45 type=2「Market Mercenary」：其他玩家挂牌出租。 */
export function listMarket(player, players = [], limit = 20) {
  const me = String(player?.id ?? '');
  return (players || [])
    .filter(p => p && String(p.id) !== me && Number(p.id) > 0)
    .sort((a, b) => (Number(b.level) || 1) - (Number(a.level) || 1))
    .slice(0, limit)
    .map(p => mercRowOf(p, Number(p.id) || 0, rentPriceOf(p)));
}

/** r=45 type=3「System mercenaries」：系统 NPC 佣兵。 */
export function listSystem() {
  return SYSTEM_MERCS.map(m => mercRowOf(m, m.ba, m.gold));
}

/** r=45 type=4：可供回收的已租佣兵（bg 菜单「Rent」→ xrecyclesoldier）。 */
export function listRecycle(player) {
  return listHired(player);
}

/** 生成一个新佣兵行（统一处理 eid / 过期时间）。 */
function newMercenaryRow(player, base, { sid, rent, intro = '' }) {
  const hired = listOf(player);
  const ownerId = Number(player.id) || 0;
  const used = new Set(hired.map(m => Number(m.eid)).filter(n => n > 0));
  let eid = EID_BASE + ownerId * 10 + hired.length;
  while (used.has(eid)) eid++;
  const row = {
    sid: String(sid),
    eid,
    name: String(base.name || ''),
    level: Number(base.level) || 1,
    klass: Number(base.klass) || 0,
    race: Number(base.race) || 0,
    gender: Number(base.gender) || 0,
    face: Number(base.face) || 0,
    bz: Number(base.bz) || 0,
    bA: Number(base.bA) || 0,
    by: Number(base.by) || 0,
    hp: Number(base.hp) || 100,
    maxHp: Math.max(Number(base.hp) || 100, Number(base.maxHp) || 100),
    mp: Number(base.mp) || 0,
    maxMp: Math.max(Number(base.mp) || 0, Number(base.maxMp) || 50),
    skills: Array.isArray(base.skills) ? [...base.skills] : [],
    skillLevels: Array.isArray(base.skillLevels) ? [...base.skillLevels] : [],
    rent: Number(rent) || 0,
    intro: String(intro || '').slice(0, 40),
    at: Date.now(),
    expiresAt: Date.now() + RENT_MINUTES * 60_000,
  };
  hired.push(row);
  return row;
}

/**
 * xbuysoldier <ba>（bg 窗口「Hire」，bi.java:11634）：
 *   ba >= SYSTEM_MERC_BASE → 系统佣兵，直接扣金币雇佣；
 *   否则 ba = 玩家 pid，等价于 xrentplayer（默认技能/介绍，租金按等级）。
 */
export function buy(player, ba, players = []) {
  if (!player) return { ok: false, reason: 'no_player' };
  const id = Number(ba) || 0;
  if (!id) return { ok: false, reason: 'bad_target' };
  const hired = listOf(player);
  if (hired.some(m => String(m.sid) === String(id))) return { ok: false, reason: 'already_hired' };
  if (hired.length >= MAX_MERCENARIES) return { ok: false, reason: 'mercenary_full' };

  if (id >= SYSTEM_MERC_BASE) {
    const tpl = SYSTEM_MERCS.find(m => Number(m.ba) === id);
    if (!tpl) return { ok: false, reason: 'unknown_merc', ba: id };
    const cost = Math.max(1, Math.trunc(Number(tpl.gold) || 0));
    const paid = economy.spendGold(player, cost, { reason: 'buy_mercenary', ref: `merc:sys:${id}:${Date.now()}` });
    if (!paid.ok) return { ok: false, reason: paid.reason || 'insufficient_gold', cost };
    const row = newMercenaryRow(player, tpl, {
      sid: `sys:${id}`, rent: cost, intro: '系统佣兵',
      skills: [],
    });
    return {
      ok: true, system: true, ba: id, sid: row.sid, eid: row.eid,
      cost, gold: economy.goldOf(player), hire: 'hire',
      mercenaries: listHired(player),
    };
  }

  const target = (players || []).find(p => Number(p.id) === id) || null;
  if (!target) return { ok: false, reason: 'target_missing', ba: id };
  return rent(player, target, []);
}

/** xrecyclesoldier <ba>（bg 菜单「Rent」，bi.java:9527）：退还 50% 租金并解雇。 */
export function recycle(player, ba) {
  if (!player) return { ok: false, reason: 'no_player' };
  const key = String(ba ?? '');
  const hired = listOf(player);
  const row = hired.find(m => String(m.sid) === key || String(m.eid) === key) || null;
  if (!row) return { ok: false, reason: 'not_hired', ba: key };
  const refund = recycleRefundOf(row);
  player.mercenaries = hired.filter(m => m !== row);
  economy.grantGold(player, refund, { reason: 'recycle_mercenary', ref: `merc:recycle:${key}:${Date.now()}` });
  return {
    ok: true, ba: key, sid: String(row.sid), refund,
    gold: economy.goldOf(player), mercenaries: listHired(player),
  };
}

/** r=46 type=1：候选角色（窗口 g 的角色选择子菜单）。 */
export function listCandidates(player, players = [], limit = 20) {
  const me = String(player?.id ?? '');
  return (players || [])
    .filter(p => p && String(p.id) !== me && Number(p.id) > 0)
    .sort((a, b) => (Number(b.level) || 1) - (Number(a.level) || 1))
    .slice(0, limit)
    .map(p => ({
      id: Number(p.id) || 0,
      name: String(p.name || ''),
      klass: Number(p.klass) || 0,
      level: Number(p.level) || 1,
    }));
}

/** r=46 type=2：选中角色的技能与租金（窗口 g 详情）。 */
export function detail(player, target) {
  if (!target) return null;
  const learned = skills.learnedOf(target).slice(0, 6);
  const rows = learned.map((s, i) => {
    const def = skills.skillDef(s.id) || {};
    return {
      a: Number(s.id) || i + 1,
      b: Number(s.level) || 1,
      c: Number(def.kind === 'heal' ? 2 : 3) || 3,   // 3 = 主动（宠物 AI 同一套）
      d: String(def.name || `技能${s.id}`),
      e: String(def.desc || ''),
      l: Number(def.attackType) || 1,
      p: Number(def.useMP) || 0,
      n: 11,
    };
  });
  const price = rentPriceOf(target);
  return {
    skills: rows,
    rents: [price, 0, 0],
    tax: TAX_PERCENT,
    minutes: RENT_MINUTES,
    adMinutes: 60,
    al: 0,
    am: 0,
  };
}

/**
 * xrentplayer：客户端 9 个参数（sid, sk1, lv1, sk2, lv2, 金, 银, 铜, 介绍）。
 * 简化：只扣金币（银/铜视为 0），租期固定 3 小时，最多 3 个佣兵。
 */
export function rent(player, target, args = []) {
  if (!player) return { ok: false, reason: 'no_player' };
  if (!target) return { ok: false, reason: 'target_missing' };
  const sid = String(target.id);
  if (sid === String(player.id)) return { ok: false, reason: 'cannot_rent_self' };
  const hired = listOf(player);
  if (hired.some(m => String(m.sid) === sid)) return { ok: false, reason: 'already_hired' };
  if (hired.length >= MAX_MERCENARIES) return { ok: false, reason: 'mercenary_full' };

  const price = rentPriceOf(target);
  const offered = Math.max(0, Math.trunc(Number(args[5]) || 0));
  const cost = Math.max(price, offered);
  const paid = economy.spendGold(player, cost, { reason: 'rent_mercenary', ref: `merc:${sid}:${Date.now()}` });
  if (!paid.ok) return { ok: false, reason: paid.reason || 'insufficient_gold', cost };

  const sk1 = Number(args[1]) || 0;
  const sk2 = Number(args[3]) || 0;
  // ★ 客户端 `xrentplayer <sid> <sk1> <lv1> <sk2> <lv2> <金>...`（bi.java:11555），
  //   旧实现只存 id、丢掉 lv，cp(191) 技能页只能显示 1 级。
  const picked = [];
  if (sk1 > 0) picked.push({ id: sk1, level: Math.max(1, Number(args[2]) || 1) });
  if (sk2 > 0) picked.push({ id: sk2, level: Math.max(1, Number(args[4]) || 1) });
  const learned = skills.learnedOf(target);
  const ownerId = Number(player.id) || 0;
  const used = new Set(hired.map(m => Number(m.eid)).filter(n => n > 0));
  let eid = EID_BASE + ownerId * 10 + hired.length;
  while (used.has(eid)) eid++;
  const row = {
    sid,
    eid,
    name: String(target.name || ''),
    level: Number(target.level) || 1,
    klass: Number(target.klass) || 0,
    race: Number(target.race) || 0,
    gender: Number(target.gender) || 0,
    // 外观快照：r13 bit8 用 bz/bA/face 画同一个角色模型
    face: Number(target.face) || 0,
    bz: Number(target.bz) || 0,
    bA: Number(target.bA) || 0,
    by: Number(target.by) || 0,
    hp: Number(target.hp) || 100,
    maxHp: Math.max(Number(target.hp) || 100, Number(target.maxHp) || 100),
    mp: Number(target.mp) || 0,
    maxMp: Math.max(Number(target.mp) || 0, Number(target.maxMp) || 50),
    skills: (picked.length ? picked : learned.slice(0, 2)).map(s => Number(s.id) || 0),
    skillLevels: (picked.length ? picked : learned.slice(0, 2)).map(s => Number(s.level) || 1),
    rent: cost,
    intro: String(args[8] || '').slice(0, 40),
    at: Date.now(),
    expiresAt: Date.now() + RENT_MINUTES * 60_000,
  };
  hired.push(row);
  return { ok: true, sid, cost, mercenaries: listHired(player), expiresAt: row.expiresAt };
}

function findHired(player, id) {
  const key = String(id ?? '');
  return listOf(player).find(m => String(m.sid) === key || String(m.eid) === key) || null;
}

/** xsoldierjoin / xsoldierkick：佣兵出战/离队（窗口 e，bi.java:11360/11366）。 */
export function setActive(player, sid, active) {
  if (!player) return { ok: false, reason: 'no_player' };
  const row = findHired(player, sid);
  if (!row) return { ok: false, reason: 'not_hired', sid: String(sid ?? '') };
  row.active = !!active;
  return { ok: true, sid: String(row.sid), eid: row.eid, active: row.active, name: row.name };
}

/**
 * xrecoversoldier <id>：雇佣兵恢复 HP/MP（窗口「Recover HP / MP」）。
 * 费用按等级：level×50 金币；恢复后 hp/mp 拉满。
 */
export function recover(player, id) {
  const row = findHired(player, id);
  if (!row) return { ok: false, reason: 'not_hired', id: String(id ?? '') };
  const level = Math.max(1, Number(row.level) || 1);
  const cost = level * 50;
  const paid = economy.spendGold(player, cost, {
    reason: 'mercenary_recover', ref: `merc:${row.sid}:${Date.now()}`,
  });
  if (!paid.ok) return { ok: false, reason: paid.reason || 'insufficient_gold', cost };
  row.hp = Math.max(Number(row.hp) || 0, Number(row.maxHp) || Number(row.hp) || 100);
  row.mp = Math.max(Number(row.mp) || 0, Number(row.maxMp) || Number(row.mp) || 50);
  return {
    ok: true, sid: String(row.sid), eid: row.eid, cost,
    hp: row.hp, maxHp: row.maxHp, mp: row.mp, maxMp: row.maxMp,
    gold: economy.goldOf(player),
  };
}

/**
 * 战斗结算用的佣兵单位（出战中的才参战）。
 * 数值按等级给确定性值，技能取租用时记录；战斗中由 battle.js 作为额外出手方。
 */
export function battleAllies(player) {
  return listOf(player).filter(m => m.active).map(m => {
    const level = Math.max(1, Number(m.level) || 1);
    return {
      name: String(m.name || ''),
      level,
      atk: 8 + level * 2,
      def: level,
      hp: Math.max(1, Number(m.maxHp) || level * 30),
      maxHp: Math.max(1, Number(m.maxHp) || level * 30),
      mp: Number(m.mp) || 0,
      maxMp: Math.max(1, Number(m.maxMp) || 50),
      skills: (m.skills || []).map((id, i) => ({
        id: Number(id) || 0, level: Math.max(1, Number((m.skillLevels || [])[i]) || 1),
      })).filter(x => x.id),
      slot: 15,
    };
  });
}

/**
 * r13 bit8 的佣兵实体（只给主人自己看）。
 * @param {object} player 主人
 * @param {{x:number,y:number,width:number,height:number}} pos 主人格坐标
 * @param {(sid:string)=>object|null} resolve 目标角色（补外观/名字）
 */
export function entityRows(player, pos = {}, resolve = () => null) {
  if (!player) return [];
  const rows = [];
  listOf(player).forEach((m, i) => {
    if (!m.active) return;
    const t = resolve(String(m.sid)) || {};
    const x = Math.max(0, Math.min(Number(pos.x) || 0, (Number(pos.width) || 16) - 1));
    // 站在主人右边一格（越界则站主人格），心跳每次重发，跟随主人移动
    const ex = Math.max(0, Math.min(x + 1, (Number(pos.width) || 16) - 1));
    rows.push({
      id: Number(m.eid) || (EID_BASE + (Number(player.id) || 0) * 10 + i),
      bF: Number(player.id) || 0,     // ★ 队长 pid → 客户端把佣兵放进 ai.g.bJ
      name: String(m.name || t.name || ''),
      level: Number(m.level) || Number(t.level) || 1,
      klass: Number(m.klass ?? t.klass) || 0,
      race: Number(m.race ?? t.race) || 0,
      gender: Number(m.gender ?? t.gender) || 0,
      face: Number(m.face ?? t.face) || 0,
      bz: Number(m.bz ?? t.bz) || 0,
      bA: Number(m.bA ?? t.bA) || 0,
      by: Number(m.by ?? t.by) || 0,
      x: ex,
      y: Math.max(0, Math.min(Number(pos.y) || 0, (Number(pos.height) || 12) - 1)),
    });
  });
  return rows;
}

/** xremovesoldier <sid>：解雇（窗口 196）。 */
export function remove(player, sid) {
  if (!player) return { ok: false, reason: 'no_player' };
  const key = String(sid ?? '');
  const hired = listOf(player);
  const before = hired.length;
  const gone = hired.find(m => String(m.sid) === key || String(m.eid) === key) || null;
  player.mercenaries = hired.filter(m => String(m.sid) !== key && String(m.eid) !== key);
  if (player.mercenaries.length === before) return { ok: false, reason: 'not_hired', sid: key };
  // eid 交给调用方推 `xalter_remove_soldier <eid>`（bi.java:19450-19454 按实体 id 移除）。
  return { ok: true, sid: key, eid: gone?.eid ?? 0, mercenaries: listHired(player) };
}