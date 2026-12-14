// 内容包校验（V2）：把创作台/手写 JSON 的引用错误在启动前就暴露出来。
//
// 设计目标：内容人员只改 JSON，不改代码。所有 id 引用（怪物组→怪物、
// 任务→怪物/物品、商店→物品、掉落→物品、NPC→任务/活动/商店）都必须能解析。
//
// 用法：
//   node src/contentPack.js [file]        # 默认 .data/world.json
//   npm run content:check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// ★ 校验对象必须是**作者填写的内容包**，不是 `.data/world.json`：后者是服务端运行时
//   dump（gitignore、随进程落盘），里面 quests/activities 会被运行期状态覆盖掉，
//   拿它当默认目标会让 `npm run content:check` 报出 stats.quests=0 这种假绿灯。
const DEFAULT_FILE = path.join(HERE, '..', 'content', 'world.v2.json');

function asArray(v) { return Array.isArray(v) ? v : []; }
function idOf(v) { const n = Number(v?.id); return Number.isFinite(n) ? Math.trunc(n) : 0; }
function intOr(v, d = 0) { const n = Number(v); return Number.isFinite(n) ? Math.trunc(n) : d; }
function refOf(v) { return intOr(v?.defId ?? v?.itemId ?? v?.id); }

/**
 * @returns {{ok:boolean, errors:string[], warnings:string[], stats:object}}
 */
export function validateContent(content) {
  const errors = [];
  const warnings = [];
  const err = (p, msg) => errors.push(`${p}: ${msg}`);
  const warn = (p, msg) => warnings.push(`${p}: ${msg}`);

  if (!content || content.version !== 2 || !content.catalogs || !Array.isArray(content.maps)) {
    return { ok: false, errors: ['根节点不是 V2 内容：需要 {version:2, catalogs, maps}'], warnings, stats: {} };
  }
  const cat = content.catalogs;
  const maps = content.maps;
  const pd = content.playerDefaults || {};

  const uniq = (list, p) => {
    const seen = new Set();
    asArray(list).forEach((v, i) => {
      const id = idOf(v);
      if (!id) err(`${p}[${i}].id`, 'id 必须是正整数');
      else if (seen.has(id)) err(`${p}[${i}].id`, `id ${id} 重复`);
      else seen.add(id);
    });
  };

  for (const key of ['tiles', 'props', 'npcs', 'objects', 'monsters', 'monsterGroups',
    'items', 'equipment', 'skills', 'shops', 'portals', 'quests', 'activities']) {
    uniq(cat[key], `catalogs.${key}`);
  }

  const ids = {
    npc: new Set(asArray(cat.npcs).map(idOf)),
    object: new Set(asArray(cat.objects).map(idOf)),
    monster: new Set(asArray(cat.monsters).map(idOf)),
    group: new Set(asArray(cat.monsterGroups).map(idOf)),
    item: new Set([...asArray(cat.items), ...asArray(cat.equipment)].map(idOf)),
    skill: new Set(asArray(cat.skills).map(idOf)),
    shop: new Set(asArray(cat.shops).map(idOf)),
    quest: new Set(asArray(cat.quests).map(idOf)),
    activity: new Set(asArray(cat.activities).map(idOf)),
    map: new Set(maps.map(idOf)),
    prop: new Set(asArray(cat.props).map(idOf)),
  };

  // 怪物 / 掉落
  asArray(cat.monsters).forEach((m, i) => {
    const p = `catalogs.monsters[${i}]`;
    if (idOf(m) >= 9000 && idOf(m) <= 9999) err(p, '怪物 id 不能落在 9000-9999（客户端按玩家造型加载）');
    const s = asArray(m.shorts);
    if (s.length !== 15) warn(p, `shorts 应为 15 个，当前 ${s.length}`);
    if (intOr(s[0]) > intOr(s[1])) err(p, `伤害下限 ${s[0]} > 上限 ${s[1]}，客户端会除零`);
    for (const [di, d] of asArray(m.drops).entries()) {
      if (!ids.item.has(refOf(d))) err(`${p}.drops[${di}]`, `物品 ${d.defId ?? d.id} 不存在`);
      if (intOr(d.chance) < 0 || intOr(d.chance) > 10000) err(`${p}.drops[${di}]`, 'chance 必须是 0..10000');
      if (intOr(d.min ?? 1) > intOr(d.max ?? d.min ?? 1)) err(`${p}.drops[${di}]`, 'min > max');
    }
  });

  // 怪物组
  asArray(cat.monsterGroups).forEach((g, i) => {
    for (const [mi, m] of asArray(g.members).entries()) {
      if (!ids.monster.has(idOf(m))) err(`catalogs.monsterGroups[${i}].members[${mi}]`, `怪物 ${m.id} 不存在`);
    }
    if (!asArray(g.members).length) warn(`catalogs.monsterGroups[${i}]`, '空组，开战没有敌人');
  });

  // 商店
  asArray(cat.shops).forEach((s, i) => {
    const p = `catalogs.shops[${i}]`;
    if (s.mapId != null && !ids.map.has(intOr(s.mapId))) warn(p, `地图 ${s.mapId} 不存在`);
    if (s.npcId != null && !ids.npc.has(intOr(s.npcId))) err(p, `NPC ${s.npcId} 不存在`);
    if (s.currency === 'item' && !ids.item.has(intOr(s.currencyItemId))) err(p, `货币物品 ${s.currencyItemId} 不存在`);
    for (const [ii, it] of asArray(s.items).entries()) {
      if (!ids.item.has(intOr(it.itemId))) err(`${p}.items[${ii}]`, `物品 ${it.itemId} 不存在`);
      if (intOr(it.price) < 0) err(`${p}.items[${ii}]`, '价格不能为负');
    }
  });

  // 技能
  asArray(cat.skills).forEach((s, i) => {
    const p = `catalogs.skills[${i}]`;
    if (intOr(s.maxLevel ?? 9) < 1) err(p, 'maxLevel 必须 >= 1');
    if (intOr(s.useMP) < 0) err(p, 'useMP 不能为负');
    if (s.power1 == null && intOr(s.value) > 0) warn(p, '只有 value：战斗公式会退回默认伤害');
  });

  // 任务
  asArray(cat.quests).forEach((q, i) => {
    const p = `catalogs.quests[${i}]`;
    const type = q.type || 'kill';
    if (type === 'kill') {
      for (const [ti, id] of asArray(q.targetDefIds).entries()) {
        if (!ids.monster.has(intOr(id))) err(`${p}.targetDefIds[${ti}]`, `怪物 ${id} 不存在`);
      }
    } else if (type === 'collect') {
      for (const [ti, id] of asArray(q.targetDefIds).entries()) {
        if (!ids.item.has(intOr(id))) err(`${p}.targetDefIds[${ti}]`, `物品 ${id} 不存在`);
      }
    }
    if (intOr(q.count) <= 0) warn(p, 'count 应 > 0');
    for (const [ri, it] of asArray(q.reward?.items).entries()) {
      if (!ids.item.has(refOf(it))) err(`${p}.reward.items[${ri}]`, `奖励物品 ${it.defId} 不存在`);
    }
    for (const [si, id] of asArray(q.reward?.skills).entries()) {
      if (!ids.skill.has(intOr(id))) err(`${p}.reward.skills[${si}]`, `技能 ${id} 不存在`);
    }
    for (const [pi, id] of asArray(q.prerequisites).entries()) {
      if (!ids.quest.has(intOr(id))) err(`${p}.prerequisites[${pi}]`, `前置任务 ${id} 不存在`);
      if (intOr(id) === idOf(q)) err(`${p}.prerequisites[${pi}]`, '不能依赖自身');
    }
    if (q.chainNextId != null && !ids.quest.has(intOr(q.chainNextId))) err(`${p}.chainNextId`, `后续任务 ${q.chainNextId} 不存在`);
    if (q.giverNpcId != null && !ids.npc.has(intOr(q.giverNpcId))) warn(p, `发布 NPC ${q.giverNpcId} 不存在`);
    if (q.mapId != null && !ids.map.has(intOr(q.mapId))) warn(p, `地图 ${q.mapId} 不存在`);
  });

  // 活动
  asArray(cat.activities).forEach((a, i) => {
    const p = `catalogs.activities[${i}]`;
    // 客户端 ai.n(id) 用 10000 区分活动/普通条目（decompiled/ai.java:1692）
    if (intOr(a.id) > 0 && intOr(a.id) < 10000) {
      err(p, `活动 id ${a.id} 必须 >= 10000（客户端 ai.n() 阈值）`);
    }
    if (a.mapId != null && !ids.map.has(intOr(a.mapId))) warn(p, `地图 ${a.mapId} 不存在`);
    if (a.startsAt != null && a.endsAt != null && intOr(a.startsAt) >= intOr(a.endsAt)) err(p, 'startsAt 必须早于 endsAt');
    if (a.action?.command != null && (intOr(a.action.command) < 0 || intOr(a.action.command) > 255)) err(p, 'command 必须是 0..255');
    for (const [ri, it] of asArray(a.reward?.items).entries()) {
      if (!ids.item.has(refOf(it))) err(`${p}.reward.items[${ri}]`, `奖励物品 ${it.defId} 不存在`);
    }
    for (const [si, id] of asArray(a.reward?.skills).entries()) {
      if (!ids.skill.has(intOr(id))) err(`${p}.reward.skills[${si}]`, `技能 ${id} 不存在`);
    }
  });

  // NPC 关联
  asArray(cat.npcs).forEach((n, i) => {
    const p = `catalogs.npcs[${i}]`;
    for (const [qi, id] of asArray(n.questIds).entries()) {
      if (!ids.quest.has(intOr(id))) err(`${p}.questIds[${qi}]`, `任务 ${id} 不存在`);
    }
    for (const [ai, id] of asArray(n.activityIds).entries()) {
      if (!ids.activity.has(intOr(id))) err(`${p}.activityIds[${ai}]`, `活动 ${id} 不存在`);
    }
    if (n.shopId != null && !ids.shop.has(intOr(n.shopId))) err(p, `商店 ${n.shopId} 不存在`);
  });

  // 玩家初始配置
  for (const key of ['inventory', 'warehouse']) {
    const slots = new Set();
    asArray(pd[key]).forEach((it, i) => {
      if (!ids.item.has(idOf(it))) warn(`playerDefaults.${key}[${i}]`, `物品 ${it.id} 不在物品/装备目录`);
      const slot = intOr(it.slot, -1);
      if (slots.has(slot)) err(`playerDefaults.${key}[${i}].slot`, `槽位 ${slot} 重复`);
      slots.add(slot);
    });
  }
  for (const [qi, id] of asArray(pd.quests).entries()) {
    if (!ids.quest.has(intOr(id))) err(`playerDefaults.quests[${qi}]`, `任务 ${id} 不存在`);
  }

  // 地图摆放引用
  const mapSeen = new Set();
  maps.forEach((m, mi) => {
    const p = `maps[${mi}]`;
    if (idOf(m) <= 0) err(p, '地图 id 必须是正整数');
    if (mapSeen.has(idOf(m))) err(p, `地图 id ${idOf(m)} 重复`);
    mapSeen.add(idOf(m));
    const w = intOr(m.width, 16), h = intOr(m.height, 12);
    const pl = m.placements || {};
    for (const [i, n] of asArray(pl.npcs).entries()) {
      const npcId = intOr(n.npcId ?? n.id);
      if (!ids.npc.has(npcId)) err(`${p}.placements.npcs[${i}]`, `NPC ${npcId} 不存在`);
    }
    for (const [i, o] of asArray(pl.objects).entries()) {
      const pool = o.kind === 'npc' ? ids.npc : ids.object;
      if (!pool.has(intOr(o.refId))) err(`${p}.placements.objects[${i}]`, `${o.kind} ${o.refId} 不存在`);
      if (intOr(o.x) < 0 || intOr(o.x) >= w || intOr(o.y) < 0 || intOr(o.y) >= h) err(`${p}.placements.objects[${i}]`, '坐标越界');
    }
    for (const [i, mo] of asArray(pl.mobs).entries()) {
      if (!ids.group.has(intOr(mo.groupId))) err(`${p}.placements.mobs[${i}]`, `怪物组 ${mo.groupId} 不存在`);
      if (intOr(mo.x) < 0 || intOr(mo.x) >= w || intOr(mo.y) < 0 || intOr(mo.y) >= h) err(`${p}.placements.mobs[${i}]`, '坐标越界');
    }
    for (const [i, pr] of asArray(pl.props).entries()) {
      if (!ids.prop.has(intOr(pr.propId))) err(`${p}.placements.props[${i}]`, `装饰 ${pr.propId} 不存在`);
    }
    for (const [i, po] of asArray(pl.portals).entries()) {
      if (!ids.map.has(intOr(po.targetMapId))) err(`${p}.placements.portals[${i}]`, `目标地图 ${po.targetMapId} 不存在`);
    }
    // ★ 传送门必须保持可见、可踩：怪物与门同格时客户端会先触发战斗，
    //   而且门的位置看起来像“站了一个战斗 NPC”，玩家根本找不到传送点。
    const portalTiles = new Set(asArray(pl.portals).map(po => `${intOr(po.x)},${intOr(po.y)}`));
    if (portalTiles.size) {
      for (const [i, mo] of asArray(pl.mobs).entries()) {
        if (portalTiles.has(`${intOr(mo.x)},${intOr(mo.y)}`)) {
          err(`${p}.placements.mobs[${i}]`, `坐标 (${mo.x},${mo.y}) 与传送门同格，会挡住传送门`);
        }
      }
      for (const [i, n] of asArray(pl.npcs).entries()) {
        if (portalTiles.has(`${Math.floor(intOr(n.x) / 24)},${Math.floor(intOr(n.y) / 24)}`)) {
          warn(`${p}.placements.npcs[${i}]`, 'NPC 与传送门同格，可能挡住门');
        }
      }
    }
    // sprite<=0 的 NPC 客户端不加载模型（bg=null），但 type>0 仍会画交互图标
    // → 地图上只剩一个悬空图标。占位的空锚点不应摆进地图。
    for (const [i, n] of asArray(pl.npcs).entries()) {
      const npc = asArray(cat.npcs).find(x => idOf(x) === intOr(n.npcId ?? n.id));
      if (!npc) continue;
      const sp = intOr(npc.sprite ?? npc.modelId);
      if (sp <= 0) {
        err(`${p}.placements.npcs[${i}]`, `NPC ${npc.id} 的 sprite<=0，客户端画不出形象（只剩交互图标）`);
      } else if (sp < 200) {
        // 客户端 /ani 的 1..136 是道具/特效模型（火把、卷轴、刀光…），
        // 人形/怪物模型在 200 以上。用错会出现“脚下一堆图标”。
        warn(`${p}.placements.npcs[${i}]`, `NPC ${npc.id} 的 sprite=${sp} 属于道具/特效模型段，通常不是人形`);
      }
    }
    for (const [i, o] of asArray(pl.objects).entries()) {
      if (o.kind !== 'npc') continue;
      const npc = asArray(cat.npcs).find(x => idOf(x) === intOr(o.refId));
      if (!npc) continue;
      if (intOr(npc.sprite ?? npc.modelId) <= 0) {
        err(`${p}.placements.objects[${i}]`, `NPC ${npc.id} 的 sprite<=0，客户端画不出形象`);
      }
    }
  });

  const stats = {
    maps: maps.length,
    monsters: asArray(cat.monsters).length,
    monsterGroups: asArray(cat.monsterGroups).length,
    items: asArray(cat.items).length,
    equipment: asArray(cat.equipment).length,
    skills: asArray(cat.skills).length,
    quests: asArray(cat.quests).length,
    activities: asArray(cat.activities).length,
    shops: asArray(cat.shops).length,
    npcs: asArray(cat.npcs).length,
    objects: asArray(cat.objects).length,
    portals: asArray(cat.portals).length,
  };
  return { ok: errors.length === 0, errors, warnings, stats };
}

export function loadContentPack(file = process.env.EMPIRE_CONTENT_FILE || DEFAULT_FILE) {
  const p = path.resolve(file);
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    return { ok: false, file: p, errors: [`无法读取/解析 ${p}: ${e.message}`], warnings: [], stats: {} };
  }
  return { file: p, ...validateContent(raw) };
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const r = loadContentPack(process.argv[2]);
  console.log(`content: ${r.file}`);
  console.log(`stats: ${JSON.stringify(r.stats)}`);
  for (const w of r.warnings) console.warn(`warn  ${w}`);
  for (const e of r.errors) console.error(`error ${e}`);
  console.log(r.ok ? 'OK' : `FAILED (${r.errors.length} errors)`);
  process.exit(r.ok ? 0 : 1);
}
