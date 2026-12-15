// 农场（最小闭环）：状态 + r105 三模式 + xfarm* 命令。
//
// 客户端证据：
//   · 农场菜单 av.M（bi.java:13074）：「进入农场」933、「生产总览」931、
//     「建设管理」932、「创建农场」934、「拆除农场」935。
//   · 创建：窗口 150 选类型 → `xfarmcreate <1..5>`（bi.java:11948）。
//   · 进入：`ce type4 e=10 f=10 m=0x20000000|pid`（bi.java:19201-19209）。
//   · 生产：`xfarmproduce <slot> <workers> <item1> <item2>`（bi.java:8893）。
//   · 收获：`xfarmharvest <slot>`（bi.java:8895）。
//   · r105 请求：`ai.b(type, tid, pos)` → type 1 生产总览 / 2 建设管理 / 3 建筑详情。
//   · 建筑详情 status=3 的 (a,b,c,g,h,i,j...) 布局见 protocol.shopFarmResponse。
import * as items from './items.js';

export const FARM_BIT = 0x20000000;

// 建筑类型（cs.c / cs.a(int)）：1 池塘、2 矿场、3 森林、4 田地。
export const KIND = {
  1: { name: '池塘', product: { defId: 20002, name: '凝神丹' }, seconds: 30 },
  2: { name: '矿场', product: { defId: 20006, name: '矿洞水晶' }, seconds: 90 },
  3: { name: '森林', product: { defId: 20005, name: '沼泽精华' }, seconds: 60 },
  4: { name: '田地', product: { defId: 20001, name: '金创药' }, seconds: 45 },
};

// 农场类型（窗口 150 的 5 个选项，1..5）。
export const FARM_TYPES = {
  1: { name: '综合农场', kinds: [1, 2, 3, 4] },
  2: { name: '矿场', kinds: [2, 2, 2, 2] },
  3: { name: '农田', kinds: [4, 4, 4, 4] },
  4: { name: '林场', kinds: [3, 3, 3, 3] },
  5: { name: '渔场', kinds: [1, 1, 1, 1] },
};

export function farmMapId(pid) {
  return (FARM_BIT | (Number(pid) || 0)) >>> 0;
}

export function farmOwnerOfMap(mapId) {
  const n = Number(mapId) || 0;
  return (n & FARM_BIT) ? (n & 0x1FFFFFFF) : 0;
}

export function farmOf(player = {}) {
  return player && player.farm && Array.isArray(player.farm.buildings) ? player.farm : null;
}

function now() { return Date.now(); }

export function remainingSeconds(b, t = now()) {
  if (!b || b.state !== 'growing') return 0;
  return Math.max(0, Math.ceil((Number(b.endAt) - t) / 1000));
}

/**
 * 客户端 cs.a() 状态（cs.java:51-72 + 字符串 968/971/972）：
 *   0 = Idle；1 = 生产倒计时；2 = Has been harvested（可收获）。
 * 以前只发 0/1，作物成熟后仍显示「生产中」。
 */
export function statusOf(b, t = now()) {
  if (!b || b.state !== 'growing') return 0;
  return remainingSeconds(b, t) > 0 ? 1 : 2;
}

export function create(player, type = 1) {
  if (!player) return { ok: false, reason: 'no_player' };
  const def = FARM_TYPES[Number(type)] || FARM_TYPES[1];
  if (farmOf(player)) return { ok: false, reason: 'already_exists' };
  player.farm = {
    type: Number(type) || 1,
    name: `${player.name || '玩家'}的${def.name}`,
    points: 0,
    createdAt: now(),
    buildings: def.kinds.map((kind, slot) => ({
      slot, kind, level: 1, state: 'idle', endAt: 0, workers: 1,
      product: { ...KIND[kind].product, count: 1 },
    })),
  };
  return { ok: true, farm: player.farm, message: `创建${def.name}成功` };
}

export function remove(player) {
  if (!farmOf(player)) return { ok: false, reason: 'no_farm' };
  delete player.farm;
  return { ok: true, message: '农场已拆除' };
}

export function buildingAt(farm, slot) {
  if (!farm) return null;
  return farm.buildings.find(b => Number(b.slot) === Number(slot)) || null;
}

export function produce(player, slot, { workers = 1 } = {}) {
  const farm = farmOf(player);
  if (!farm) return { ok: false, reason: 'no_farm' };
  const b = buildingAt(farm, slot);
  if (!b) return { ok: false, reason: 'no_building' };
  if (b.state === 'growing' && remainingSeconds(b) > 0) {
    return { ok: false, reason: 'busy', remaining: remainingSeconds(b) };
  }
  const kind = KIND[b.kind] || KIND[4];
  b.state = 'growing';
  b.workers = Math.max(1, Number(workers) || 1);
  b.endAt = now() + Number(kind.seconds) * 1000;
  b.product = { ...kind.product, count: 1 };
  farm.points = Number(farm.points) || 0;
  return {
    ok: true, message: `开始生产：${kind.product.name}`,
    slot: b.slot, seconds: kind.seconds, endAt: b.endAt,
  };
}

export function harvest(player, slot) {
  const farm = farmOf(player);
  if (!farm) return { ok: false, reason: 'no_farm' };
  const b = buildingAt(farm, slot);
  if (!b) return { ok: false, reason: 'no_building' };
  if (b.state !== 'growing') return { ok: false, reason: 'idle' };
  if (remainingSeconds(b) > 0) {
    return { ok: false, reason: 'not_ready', remaining: remainingSeconds(b) };
  }
  const product = b.product || { ...KIND[b.kind].product, count: 1 };
  const count = Math.max(1, Number(product.count) || 1);
  const row = items.addItem(player, product.defId, count);
  if (row && typeof items.syncPlayerRows === 'function') items.syncPlayerRows(player);
  b.state = 'idle';
  b.endAt = 0;
  farm.points = (Number(farm.points) || 0) + 1;
  return {
    ok: true, message: `收获：${product.name} x${count}`,
    defId: product.defId, name: product.name, count, points: farm.points,
  };
}

// ── r105 三种模式 ────────────────────────────────────────────────────

// 升级需求（cs.b()/c() @ cs.java:80-114 的显示字段）：
//   Mode 1 = 农场点（u 配 av.d(929)），Mode 2 = 矿洞水晶 ×v（w 是物品名）。
//   detailRow 与 listRows 必须一致，否则详情窗会显示 (0黄金,0农场点) / ()。
function upgradeNeeds(building) {
  const level = Math.max(1, Number(building?.level) || 1);
  return {
    gold: 0,                 // t：本实现不收金币
    points: level * 100,     // u：与 farm.upgrade(mode=1) 的 level*100 一致
    itemCount: level,        // v：与 farm.upgrade(mode=2) 的 level 一致
    itemName: '矿洞水晶',     // w：FARM_UPGRADE_ITEM 名称
    secondCount: 0,          // x
    secondName: '',          // y
    reqLevel: 1,             // B：需求等级（本实现无等级门槛）
    seconds: 0,              // z/A：升级即时完成
  };
}

// status=2 建设管理列表（cs.a(dis) 布局，见 protocol.csRecord）。
export function listRows(farm) {
  if (!farm) return [];
  return farm.buildings.map(b => {
    const kind = KIND[b.kind] || KIND[4];
    const sec = remainingSeconds(b);
    const need = upgradeNeeds(b);
    return {
      a: b.slot, c: b.kind, b: b.level, p: sec, s: 0,
      t: need.gold, u: need.points, v: need.itemCount, w: need.itemName,
      x: need.secondCount, y: need.secondName,
      B: need.reqLevel, z: need.seconds, A: need.seconds,
      // 额外字段供 status=3 使用（csRecord 会忽略多余键）
      kind, kindName: kind.name, state: b.state,
    };
  });
}

// status=1 生产总览（t 对象）。
export function timerRows(farm) {
  if (!farm) return [];
  const t = now();
  const rows = farm.buildings.map(b => ({
    a: b.slot, c: b.kind,
    g: statusOf(b, t),
    seconds: remainingSeconds(b, t),
  }));
  rows.push({
    label: farm.name || '农场',
    b: 0,
    totalSeconds: 0,
  });
  return rows;
}

// status=3 建筑详情（ai.p case 3 布局）。
export function detailRow(farm, slot) {
  if (!farm) return null;
  const b = buildingAt(farm, slot);
  if (!b) return null;
  const kind = KIND[b.kind] || KIND[4];
  const product = b.product || { ...kind.product, count: 1 };
  const guard = guardInfo(farm);
  return {
    c: b.kind, b: b.level, a: b.slot,
    g: statusOf(b),
    h: Math.max(1, Number(b.workers) || 1),
    // bn.java:222-227：a.i>0 时显示 a.k（产物名），a.j>0 时显示 a.l（第二产物）。
    i: Number(product.defId) || 0, j: 0,
    k: product.name || '', l: '',
    o: farm.points || 0,
    seconds: remainingSeconds(b),
    f: kind.seconds,
    // d = Harvest protection（字符串 1304）：守卫剩余保护秒数；
    // 字符串 1295「雇佣守卫后 24 小时内农场受保护」。
    d: guard ? Math.max(0, Math.ceil((Number(guard.expiresAt) - now()) / 1000)) : 0,
    biE: 0, biHSeconds: 0,
  };
}

// 四个建筑槽位对应的场景 r 对象（实测自客户端 ai.D.n：ap.e=层内 x、ap.f=层）。
// 位置同时给 bit25 段（挂 ap）和 bit13 段（点击用 ba）复用，保证点到的
// 就是看到的建筑。
// 农场场景里 4 栋建筑的格坐标（y=5 一行，玩家从 y=6 面朝上交互）。
// 注意：客户端 co.a(objId, layer) 的「layer」实际是场景对象所在 **y**，
// objId 是对象的 **x**（co.java:280 `r.g.e == n`，r.g.e 是格 x）。
export const SLOT_POS = [
  { x: 4,  y: 5, dir: 3 },
  { x: 7,  y: 5, dir: 3 },
  { x: 10, y: 5, dir: 3 },
  { x: 13, y: 5, dir: 3 },
];

// 农场场景的 ap 装饰对象：id = 9700+kind（ap 构造器算出的 ap.b），
// 位置与 SLOT_POS 一致，bit25 段再把建筑 ap 挂到这些对象上。
export function buildingProps(farm) {
  if (!farm) return [];
  return farm.buildings.map(b => ({
    id: 9700 + Number(b.kind),
    frame: 1,
    gx: SLOT_POS[Number(b.slot) % SLOT_POS.length].x,
    gy: SLOT_POS[Number(b.slot) % SLOT_POS.length].y,
  }));
}

// r13 bit25（0x2000000）农场信息段：ai.g(dis) @ ai.java:3046。
//   u8 count>0 / i32 owner / UTF name / i16 points / u8 aY / u8 aZ / u8 ba /
//   u8 nBuildings / 每栋 u8 kind,u8 level,u8 x,u8 slot,u8 layer,u8 flag
// 农场建筑的点击载体：客户端把农场建筑画成场景 ap，但**交互**走 ba：
// bi.java:18918 `a(ba)` → `co.e(bk)`（bk-1 就是 ap.i）→ 窗口 156。
// 所以农场图必须在 bit13 发 4 个「隐形」ba（sprite=0 → ba.d() 不改状态，
// 客户端 co.c() 才返回真实 ba；有 sprite 时 h()!=0 会返回占位 ba.a）。
export function buildingBas(farm) {
  if (!farm) return [];
  return farm.buildings.map(b => {
    const kind = KIND[b.kind] || KIND[4];
    const pos = SLOT_POS[Number(b.slot) % SLOT_POS.length];
    return {
      id: Number(b.slot) + 1,             // bk：co.e(bk) 用 bk-1 匹配 ap.i
      name: `${kind.name} Lv${b.level}`,
      kind: 0,                            // bj=0：NPC 类，不触发战斗
      x: pos.x, y: pos.y, dir: pos.dir,
      sprite: 0,                          // bz=0：不画精灵，只做点击目标
      b: -1,                              // 不自动触发（3 = 靠近自动）
      J: true,
    };
  });
}

export function segment(farm, ownerPid) {
  if (!farm) {
    return Buffer.from([0]);
  }
  const parts = [];
  const u8 = (v) => Buffer.from([v & 0xff]);
  const i16 = (v) => { const b = Buffer.alloc(2); b.writeInt16BE(v | 0, 0); return b; };
  const i32 = (v) => { const b = Buffer.alloc(4); b.writeInt32BE(v | 0, 0); return b; };
  const utf = (s) => {
    const body = Buffer.from(String(s ?? ''), 'utf8');
    const b = Buffer.alloc(2 + body.length);
    b.writeUInt16BE(body.length, 0);
    body.copy(b, 2);
    return b;
  };
  const name = farm.name || '农场';
  parts.push(u8(4));            // aV：农场类型/等级（>0 才会解析）
  parts.push(i32(Number(ownerPid) || 0));
  parts.push(utf(name));
  parts.push(i16(Number(farm.points) || 0));
  parts.push(u8(1));            // aY
  parts.push(u8(0));            // aZ：守卫成功率扣减
  parts.push(u8(0));            // ba：守卫等级
  parts.push(u8(farm.buildings.length));
  // 农场地图是客户端自带的场景，r 对象/层在这里是实测值（ap.e / ap.f）：
  //   layer 1: ap.e=13, layer 2: ap.e=14, layer 8: ap.e=9, layer 9: ap.e=7
  // 客户端 `co.a(n2, by5)` 按「层 + ap.e」把建筑挂上去；用 9000+ 的自造 id
  // 会找不到 r 对象 → 农场上看不到建筑。
  const SLOT_OBJ = SLOT_POS.map(p => ({ n2: p.x, layer: p.y }));
  for (const b of farm.buildings) {
    const obj = SLOT_OBJ[Number(b.slot) % SLOT_OBJ.length];
    // ★ 每栋固定 6 字节（ai.g @ ai.java:3060）。ap.i（slot）由客户端
    //   循环下标 n3 自动写入，不要把 slot 当字段发（多发一个字节会把
    //   后面 3 栋整体错位，实机踩过）。
    parts.push(u8(b.kind));       // by2 → ap.a：建筑类型（ap.b = 9700+kind）
    // ★ by3 → ap.c 同时参与 /building/ 资源名的打包：ar.a(ap.b, ap.c)
    //   会把帧号打进 id 高位（9701 | 帧<<16），写 1 会去找 /building/75237.spr。
    //   场景贴图统一用帧 0 → /building/9701.spr（JAR 注入的那份）。
    parts.push(u8(0));
    parts.push(u8(0));            // by4 → ap.b 系列（0 = 9700+kind）
    parts.push(u8(obj.n2));       // n2  → ap.e：对象格 x
    parts.push(u8(obj.layer));    // by5 → ap.f：对象格 y
    parts.push(u8(b.state === 'growing' ? 1 : 0)); // by6
  }
  return Buffer.concat(parts);
}
// ── 农场玩法：升级 / 守卫 / 偷菜 ─────────────────────────────────────
//
// 客户端证据：
//   · 守卫：窗口 158（bi.java:15904 C()）列出 t.b(1..4) + t.a(1..4) 农场点，
//     确认后 `xfarmguarder <type>`（bi.java:11854）。
//     t.a = 1000/3000/5000/10000（t.java:64），t.b = 初级/中级/高级/超级守卫。
//   · 偷菜：访问他人农场，窗口 157 确认后 `xfarmsteal <slot>`（bi.java:11880；
//     slot 来自 cs.a，即建筑槽位）。守卫保护 24 小时（t5 295）。
//   · 升级：窗口 155 两个选项 av.d(1305)=用积分升级 / av.d(1306)=使用道具升级，
//     确认后 `xfarmupgrade <slot> <1|2>`（bi.java:11928/11934）。
export const GUARD_TYPES = {
  1: { name: '初级守卫', points: 1000, hp: 40 },
  2: { name: '中级守卫', points: 3000, hp: 80 },
  3: { name: '高级守卫', points: 5000, hp: 140 },
  4: { name: '超级守卫', points: 10000, hp: 220 },
};

export const FARM_MAX_LEVEL = 10;
export const FARM_UPGRADE_ITEM = 20006;   // 矿洞水晶（升级道具）

/**
 * 受控发放农场点（管理员/补偿用）：
 * 客户端没有充值/购买农场点的入口，运营只能通过后台发放；这里是唯一写入口。
 * 上限 1,000,000，避免一次误操作把排行榜/守卫经济打穿。
 */
export function grantPoints(player, points, { max = 1_000_000 } = {}) {
  const farm = farmOf(player);
  if (!farm) return { ok: false, reason: 'no_farm' };
  const n = Math.trunc(Number(points) || 0);
  if (!n) return { ok: false, reason: 'bad_amount' };
  if (n < 0) return { ok: false, reason: 'bad_amount' };
  const cur = Math.max(0, Number(farm.points) || 0);
  farm.points = Math.min(Math.max(0, Math.trunc(Number(max) || 1_000_000)), cur + n);
  return { ok: true, points: farm.points, granted: farm.points - cur };
}

export function guardInfo(farm) {
  if (!farm || !farm.guard) return null;
  if (Number(farm.guard.expiresAt || 0) <= Date.now()) {
    farm.guard = null;
    return null;
  }
  return farm.guard;
}

/** 雇佣守卫：扣农场点，24 小时有效。 */
export function hireGuard(player, type = 1) {
  const farm = farmOf(player);
  if (!farm) return { ok: false, reason: 'no_farm' };
  const def = GUARD_TYPES[Number(type)];
  if (!def) return { ok: false, reason: 'unknown_guard' };
  farm.points = Math.max(0, Number(farm.points) || 0);
  if (farm.points < def.points) {
    return { ok: false, reason: 'insufficient_points', need: def.points, points: farm.points };
  }
  farm.points -= def.points;
  farm.guard = {
    type: Number(type), name: def.name, hp: def.hp, maxHp: def.hp,
    points: def.points, hiredAt: Date.now(), expiresAt: Date.now() + 24 * 3600_000,
  };
  return {
    ok: true, guard: farm.guard, points: farm.points,
    message: `雇佣${def.name}，24 小时内保护农场`,
  };
}

/** 升级建筑：mode 1 = 农场点，mode 2 = 矿洞水晶。 */
export function upgrade(player, slot, mode = 1) {
  const farm = farmOf(player);
  if (!farm) return { ok: false, reason: 'no_farm' };
  const b = buildingAt(farm, slot);
  if (!b) return { ok: false, reason: 'no_building' };
  const level = Math.max(1, Number(b.level) || 1);
  if (level >= FARM_MAX_LEVEL) return { ok: false, reason: 'max_level', level };
  if (Number(mode) === 2) {
    const need = level;
    const row = items.findInBagByDefId(player, FARM_UPGRADE_ITEM);
    if (!row || Number(row.count) < need) {
      return { ok: false, reason: 'insufficient_item', need, defId: FARM_UPGRADE_ITEM };
    }
    items.removeItem(player, row.uid, need);
    if (typeof items.syncPlayerRows === 'function') items.syncPlayerRows(player);
  } else {
    const need = level * 100;
    farm.points = Math.max(0, Number(farm.points) || 0);
    if (farm.points < need) {
      return { ok: false, reason: 'insufficient_points', need, points: farm.points };
    }
    farm.points -= need;
  }
  b.level = level + 1;
  return { ok: true, slot: b.slot, level: b.level, mode: Number(mode) === 2 ? 2 : 1, points: farm.points };
}

/** 偷菜：必须正在该玩家农场（enterFarm 记录 farmVisitOwner），守卫需先击败。 */
export function steal(thief, owner, slot) {
  const farm = farmOf(owner);
  if (!farm) return { ok: false, reason: 'no_farm' };
  if (String(thief?.id) === String(owner?.id)) return { ok: false, reason: 'own_farm' };
  const b = buildingAt(farm, slot);
  if (!b) return { ok: false, reason: 'no_building' };
  if (b.state !== 'growing' || remainingSeconds(b) > 0) {
    return { ok: false, reason: 'not_ready', remaining: remainingSeconds(b) };
  }
  const guard = guardInfo(farm);
  if (guard) {
    // 简单确定性战斗：等级×10 伤害，打空守卫 HP 才能偷；否则失败并留残血。
    const dmg = Math.max(1, (Number(thief.level) || 1) * 10);
    guard.hp = Math.max(0, Number(guard.hp) || 0);
    if (dmg < guard.hp) {
      guard.hp -= dmg;
      return { ok: false, reason: 'guard', guard: { ...guard }, damage: dmg };
    }
    farm.guard = null;
  }
  const product = b.product || { ...KIND[b.kind].product, count: 1 };
  const count = Math.max(1, Number(product.count) || 1);
  const row = items.addItem(thief, product.defId, count);
  if (row && typeof items.syncPlayerRows === 'function') items.syncPlayerRows(thief);
  b.state = 'idle';
  b.endAt = 0;
  return { ok: true, message: `偷到 ${product.name} x${count}`, defId: product.defId, name: product.name, count, slot: b.slot };
}
