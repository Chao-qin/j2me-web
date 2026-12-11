// 宝石：最小库存/合成模型。
// player.gems = [{ id, type, level, count }]
let seq = 0;
function nextId() {
  seq = (seq + 1) % 1_000_000;
  return `gem_${Date.now().toString(36)}_${seq.toString(36)}`;
}

function box(player) {
  if (!Array.isArray(player.gems)) player.gems = [];
  return player.gems;
}

export function list(player) {
  return box(player).map(g => ({ ...g }));
}

export function add(player, type = 1, level = 1, count = 1) {
  const list0 = box(player);
  const t = Number(type) || 1;
  const lv = Math.max(1, Math.min(9, Number(level) || 1));
  const n = Math.max(1, Number(count) || 1);
  const row = list0.find(g => Number(g.type) === t && Number(g.level) === lv);
  if (row) row.count += n;
  else list0.push({ id: nextId(), type: t, level: lv, count: n });
  return list0.find(g => Number(g.type) === t && Number(g.level) === lv);
}

/** 3 颗同类型同等级 → 1 颗高一级。 */
export function combine(player, { type = 1, level = 1 } = {}) {
  const list0 = box(player);
  const t = Number(type) || 1;
  const lv = Math.max(1, Math.min(8, Number(level) || 1));
  const row = list0.find(g => Number(g.type) === t && Number(g.level) === lv);
  if (!row || Number(row.count) < 3) return { ok: false, reason: 'not_enough' };
  row.count -= 3;
  if (row.count <= 0) list0.splice(list0.indexOf(row), 1);
  const next = add(player, t, lv + 1, 1);
  return { ok: true, consumed: { type: t, level: lv, count: 3 }, gem: next };
}
