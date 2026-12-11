// 任务系统：接取 / 进度 / 完成 / 领奖。
//
// 任务定义先内置一组（原服任务表未恢复），字段与 r107/新 API 对齐：
//   { id, name, desc, type:'kill'|'collect', targetDefIds:[], count,
//     reward:{ exp, gold, items:[{defId,count}] } }
// 玩家状态存在 player.quests: { [id]: { state:'active'|'done'|'claimed', progress, acceptedAt } }
import * as items from './items.js';
import { applyExp } from './level.js';
import { grantGold, findLedgerByRef, goldOf } from './economy.js';

const BUILTIN = [
  {
    id: 1001, name: '初次狩猎', type: 'kill', count: 3,
    desc: '击败 3 只荒野狼/山贼', targetDefIds: [5001, 5002, 5101],
    reward: { exp: 100, gold: 50, items: [{ defId: 20001, count: 2 }] },
  },
  {
    id: 1002, name: '山贼清剿', type: 'kill', count: 2,
    desc: '击败 2 只山贼', targetDefIds: [5101],
    reward: { exp: 150, gold: 80, items: [{ defId: 10090, count: 1 }] },
  },
  {
    id: 1003, name: '备药', type: 'collect', count: 5,
    desc: '收集 5 瓶金创药', targetDefIds: [20001],
    reward: { exp: 80, gold: 120, items: [] },
  },
  {
    id: 1004, name: '野猪威胁', type: 'kill', count: 2,
    desc: '击败 2 只野猪', targetDefIds: [5201, 5202],
    reward: { exp: 200, gold: 100, items: [{ defId: 20002, count: 2 }] },
  },
];

let DEFS = new Map(BUILTIN.map(q => [q.id, { ...q }]));

export function setQuestDefs(list = []) {
  DEFS = new Map(BUILTIN.map(q => [q.id, { ...q }]));
  for (const raw of list) {
    const id = Number(raw?.id ?? 0);
    if (!id) continue;
    DEFS.set(id, { ...DEFS.get(id), ...raw, id });
  }
  return DEFS.size;
}

export function questDef(id) {
  return DEFS.get(Number(id)) || null;
}

export function allQuestDefs() {
  return [...DEFS.values()];
}

function states(player = {}) {
  if (!player.quests || typeof player.quests !== 'object') player.quests = {};
  return player.quests;
}

export function stateOf(player, id) {
  return states(player)[String(id)] || null;
}

export function listQuests(player = {}) {
  const s = states(player);
  return allQuestDefs().map(def => {
    const st = s[String(def.id)] || { state: 'available', progress: 0 };
    return {
      ...def,
      state: st.state,
      progress: Number(st.progress) || 0,
      acceptedAt: st.acceptedAt ?? null,
      claimedAt: st.claimedAt ?? null,
    };
  });
}

export function accept(player, id) {
  const def = questDef(id);
  if (!def) return { ok: false, reason: 'unknown_quest' };
  const s = states(player);
  const cur = s[String(def.id)];
  if (cur && cur.state !== 'available') return { ok: false, reason: 'already_taken', state: cur.state };
  s[String(def.id)] = { state: 'active', progress: 0, acceptedAt: Date.now() };
  return { ok: true, quest: { ...def, state: 'active', progress: 0 } };
}

/** 战斗胜利时按怪物定义 id 推进击杀任务。 */
export function onKill(player, defIds = []) {
  // 同组可能有多只同名怪：按出现次数推进，而不是「有命中就 +1」。
  const counts = new Map();
  for (const raw of defIds) {
    const id = Number(raw);
    if (!id) continue;
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  if (!counts.size) return [];
  const s = states(player);
  const changed = [];
  for (const def of allQuestDefs()) {
    if (def.type !== 'kill') continue;
    const st = s[String(def.id)];
    if (!st || st.state !== 'active') continue;
    const hits = (def.targetDefIds || [])
      .reduce((n, id) => n + (counts.get(Number(id)) || 0), 0);
    if (!hits) continue;
    st.progress = Math.min(def.count, (Number(st.progress) || 0) + hits);
    if (st.progress >= def.count) st.state = 'done';
    changed.push({ id: def.id, progress: st.progress, state: st.state });
  }
  return changed;
}

/** 获得物品时推进收集任务。 */
export function onItemGain(player, defId, count = 1) {
  const s = states(player);
  const changed = [];
  for (const def of allQuestDefs()) {
    if (def.type !== 'collect') continue;
    if (!def.targetDefIds.includes(Number(defId))) continue;
    const st = s[String(def.id)];
    if (!st || st.state !== 'active') continue;
    st.progress = Math.min(def.count, (Number(st.progress) || 0) + Math.max(1, Number(count) || 1));
    if (st.progress >= def.count) st.state = 'done';
    changed.push({ id: def.id, progress: st.progress, state: st.state });
  }
  return changed;
}

/**
 * 领奖：必须 state=done；ref 幂等。
 * 返回 { ok, reason?, reward?, level? }
 */
export function claim(player, id) {
  const def = questDef(id);
  if (!def) return { ok: false, reason: 'unknown_quest' };
  const s = states(player);
  const st = s[String(def.id)];
  if (!st) return { ok: false, reason: 'not_taken' };
  if (st.state === 'claimed') return { ok: false, reason: 'already_claimed' };
  if (st.state !== 'done') return { ok: false, reason: 'not_complete', progress: st.progress, count: def.count };

  const ref = `quest:${def.id}`;
  if (findLedgerByRef(player, ref)) {
    st.state = 'claimed';
    st.claimedAt = Date.now();
    return { ok: true, duplicate: true, reward: def.reward };
  }

  const reward = def.reward || {};
  const lv = applyExp(player, Number(reward.exp) || 0);
  player.level = lv.level;
  player.exp = lv.exp;
  player.expMax = lv.expMax;
  if (Number(reward.gold) > 0) {
    grantGold(player, Number(reward.gold), { reason: 'quest_reward', ref });
  }
  for (const it of reward.items || []) {
    items.addItem(player, it.defId, it.count);
  }
  items.syncPlayerRows(player);
  st.state = 'claimed';
  st.claimedAt = Date.now();
  return {
    ok: true,
    reward,
    level: lv.level,
    exp: lv.exp,
    gold: goldOf(player),
  };
}
