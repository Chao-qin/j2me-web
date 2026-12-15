// 世界地图状态（buff / debuff）：对应客户端 bv.Y/Z/aa 与 bv.ac/ad/ae。
//
// 证据链：
//   · 实体下发：ai.n(DataInputStream) @ ai.java:3395-3404
//       Y = readByte(); Z = readInt(); aa = readInt();
//       ab = now + aa*60000（分钟）
//       ac = readByte(); ad = readInt(); ae = readInt();
//       af = now + ae*60000
//   · 实时下发：ce type 18（ce.b(byte[]) @ ce.java:2214-2221 的字段布局，
//     执行体 @ ce.java:1860-1890）：
//       [18][i32 实体 id][e=0 设置 / 1 清除][f=1 buff / 2 debuff]
//       [g=状态 id][h=数值][i16 分钟]
//     设置：Y=g / Z=h / aa=now+i*60000（f==1）
//           ac=g / ad=h / ae=now+i*60000（f==2）
//     清除：f==1 清 Y/Z/aa；f==2 清 ac/ad/ae
//   · 图标：v.java:335-340 `bv.e()`（Y 或 ac ∈ 1..6）画 U[2]；
//     Y==81 或 ac==81 画 U[3]。
//
// ★ 客户端没有任何构造 type 18 的入口（全量 grep：只有 ce.b 解析与 case 18 执行），
//   也没有申请状态的 x 命令。也就是说状态只能由服务端主动下发；原服的具体
//   触发点（活动/GM/怪物）没有留在客户端。本实现把状态做成可持久化数据，
//   由后台 /api/admin/status 下发，并在登录/换图实体与心跳两条路径同步。
export const MIN_STATE = 1;
export const MAX_STATE = 127;      // 客户端按 byte 存，0 表示无状态
export const MAX_MINUTES = 1440;   // i16 上限内取一天，避免误下发超长状态

export function kindCode(kind) {
  return String(kind) === 'debuff' || Number(kind) === 2 ? 2 : 1;
}

function kindKey(kind) {
  return kindCode(kind) === 2 ? 'debuff' : 'buff';
}

export function ensure(player) {
  if (!player) return null;
  if (!player.worldStatus || typeof player.worldStatus !== 'object') {
    player.worldStatus = { buff: null, debuff: null, pending: [] };
  }
  if (!Array.isArray(player.worldStatus.pending)) player.worldStatus.pending = [];
  return player.worldStatus;
}

function clampInt(v, min, max, fallback = 0) {
  const n = Math.trunc(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

/** 设置 buff/debuff；返回可下发的 ce 18 事件。 */
export function apply(player, { kind = 'buff', state = 1, value = 0, minutes = 30 } = {}, now = Date.now()) {
  const s = ensure(player);
  if (!s) return { ok: false, reason: 'no_player' };
  const k = kindKey(kind);
  const st = Math.trunc(Number(state));
  if (!Number.isFinite(st) || st < MIN_STATE || st > MAX_STATE) {
    return { ok: false, reason: 'bad_state' };
  }
  const val = clampInt(value, -32768, 32767, 0);
  const min = clampInt(minutes, 1, MAX_MINUTES, 30);
  s[k] = { state: st, value: val, expiresAt: now + min * 60000 };
  return { ok: true, kind: k, event: { kind: k, state: st, value: val, minutes: min, clear: false } };
}

/** 清除一类状态；返回清除事件（已经为空则 ok:false）。 */
export function clear(player, kind = 'debuff') {
  const s = ensure(player);
  if (!s) return { ok: false, reason: 'no_player' };
  const k = kindKey(kind);
  if (!s[k]) return { ok: false, reason: 'not_active' };
  s[k] = null;
  return { ok: true, kind: k, event: { kind: k, state: 0, value: 0, minutes: 0, clear: true } };
}

/** 清掉所有已过期状态，返回需要广播的清除事件。 */
export function expire(player, now = Date.now()) {
  const s = ensure(player);
  if (!s) return [];
  const out = [];
  for (const k of ['buff', 'debuff']) {
    if (s[k] && Number(s[k].expiresAt) <= now) {
      s[k] = null;
      out.push({ kind: k, state: 0, value: 0, minutes: 0, clear: true });
    }
  }
  return out;
}

/** 写进该玩家的心跳队列（同一状态最多保留最近 20 条，避免刷屏）。 */
export function queue(player, event) {
  const s = ensure(player);
  if (!s || !event) return false;
  s.pending.push({ ...event });
  if (s.pending.length > 20) s.pending.splice(0, s.pending.length - 20);
  return true;
}

/** 心跳取走待下发事件。 */
export function drain(player) {
  const s = ensure(player);
  if (!s || !s.pending.length) return [];
  const out = s.pending;
  s.pending = [];
  return out;
}

/**
 * 实体字段：Y/Z/aa（buff）与 ac/ad/ae（debuff）。
 * aa/ae 是**剩余分钟**（客户端收到后自己加 now），不是绝对时间。
 */
export function entityFields(player, now = Date.now()) {
  const s = ensure(player);
  const empty = { buffState: 0, buffValue: 0, buffMinutes: 0, debuffState: 0, debuffValue: 0, debuffMinutes: 0 };
  if (!s) return empty;
  const one = (row) => {
    if (!row) return { state: 0, value: 0, minutes: 0 };
    if (Number(row.expiresAt) <= now) return { state: 0, value: 0, minutes: 0 };
    return {
      state: clampInt(row.state, 0, MAX_STATE, 0),
      value: clampInt(row.value, -32768, 32767, 0),
      minutes: Math.max(1, Math.ceil((Number(row.expiresAt) - now) / 60000)),
    };
  };
  const b = one(s.buff);
  const d = one(s.debuff);
  return {
    buffState: b.state, buffValue: b.value, buffMinutes: b.minutes,
    debuffState: d.state, debuffValue: d.value, debuffMinutes: d.minutes,
  };
}

/** 当前状态快照（后台/测试用）。 */
export function current(player, now = Date.now()) {
  const f = entityFields(player, now);
  return {
    buff: f.buffState ? { state: f.buffState, value: f.buffValue, minutes: f.buffMinutes } : null,
    debuff: f.debuffState ? { state: f.debuffState, value: f.debuffValue, minutes: f.debuffMinutes } : null,
  };
}