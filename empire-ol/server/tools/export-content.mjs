#!/usr/bin/env node
// 把运行时内容导出成 V2 内容包（catalogs + maps + playerDefaults）。
//
// 用途：给内容人员一个「所有字段都出现」的起点，之后只改 JSON、不改代码。
//   npm run content:export              # 写 server/content/world.v2.json
//   node tools/export-content.mjs out.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { world } from '../src/world.js';
import * as skills from '../src/skills.js';
import * as quests from '../src/quests.js';
import * as activities from '../src/activities.js';
import * as itemCatalog from '../src/items.js';
import { validateContent } from '../src/contentPack.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.resolve(process.argv[2] || path.join(HERE, '..', 'content', 'world.v2.json'));

const maps = world.allMaps() || [];
const byId = (m, id) => m.find(x => Number(x.id) === Number(id));

const tiles = [];
const props = world.propCatalog().map(p => ({ ...p }));
const npcs = [];
const objects = [];
const monsters = [];
const groups = [];
const items = [];
const equipment = [];
const shops = [];
const portals = [];
const tileKeys = new Set();
const seenByList = new WeakMap();

function pushUnique(list, row, key = 'id') {
  const id = Number(row?.[key]);
  if (!id) return;
  if (!seenByList.has(list)) seenByList.set(list, new Set());
  const seen = seenByList.get(list);
  if (seen.has(id)) return;
  seen.add(id);
  list.push(row);
}

const outMaps = maps.map((m, mi) => {
  for (const t of m.tiles || []) {
    const key = `${t.id}:${t.cols}:${t.rows}`;
    if (!tileKeys.has(key)) { tileKeys.add(key); tiles.push({ ...t }); }
  }
  for (const d of m.monsterDefs || []) pushUnique(monsters, d);
  for (const g of m.monsterGroups || []) pushUnique(groups, g);
  for (const n of m.npcs || []) {
    const id = Number(n.id) || 8000 + npcs.length + 1;
    if (!byId(npcs, id)) {
      npcs.push({
        id, name: n.name || `NPC ${id}`, sprite: n.modelId ?? 212,
        kind: 0, type: 1, modelId: n.modelId ?? 0,
        dialogue: { d: n.name || '', e: '对话', f: '', g: '' },
      });
    }
  }
  for (const b of m.bas || []) {
    if (Number(b.kind) === 0) {
      if (!byId(npcs, b.id)) {
        npcs.push({
          id: Number(b.id), name: b.name || `NPC ${b.id}`,
          sprite: Number(b.sprite) || 212, kind: 0, type: Number(b.type ?? 0),
          dialogue: { d: b.d || '', e: b.e || '', f: b.f || '', g: b.g || '' },
          shopId: b.shopId, questIds: b.questIds || [], activityIds: b.activityIds || [],
        });
      }
    } else if (!byId(objects, b.id)) {
      objects.push({
        id: Number(b.id), name: b.name || `物件 ${b.id}`,
        kind: Number(b.kind), b: Number(b.b ?? 0), sprite: Number(b.sprite) || 212,
        type: Number(b.type ?? 0),
        dialogue: { d: b.d || '', e: b.e || '', f: b.f || '', g: b.g || '' },
        options: b.options || [], actions: b.actions || [],
      });
    }
  }
  for (const it of [...(m.inventory || []), ...(m.warehouse || []), ...(m.shopItems || [])]) {
    const id = Number(it.id);
    if (!id || byId(items, id)) continue;
    const { slot, ...rest } = it;
    items.push({ id, ...rest });
  }
  for (const e of m.equipment || []) {
    if (!byId(equipment, e.id)) equipment.push({ ...e });
  }
  if ((m.shopItems || []).length) {
    shops.push({
      id: 1000 + Number(m.id ?? mi + 1),
      name: `${m.name || '地图'} 商店`,
      mapId: Number(m.id ?? mi + 1),
      currency: 'gold',
      sellRate: 0.5,
      items: (m.shopItems || []).map(it => ({
        itemId: Number(it.id), price: Number(it.v1 ?? 0) || 0,
        count: Number(it.n ?? 1) || 1,
      })),
    });
  }
  for (const p of m.portals || []) {
    const id = Number(p.portalId ?? p.id) || portals.length + 1;
    if (!byId(portals, id)) portals.push({ id, name: `传送门 ${id}`, gatePropId: 9004, animation: 'pulse' });
  }
  return {
    id: Number(m.id ?? mi + 1),
    name: m.name || `地图 ${mi + 1}`,
    width: Number(m.width ?? 16), height: Number(m.height ?? 12), layers: Number(m.layers ?? 1),
    tiles: m.tiles || [],
    grid: m.grid || [],
    entry: m.entry || m.spawn || { x: 48, y: 48, dir: 0 },
    spawn: m.spawn || m.entry,
    world: {
      x: Number(m.mapX ?? 0), y: Number(m.mapY ?? 0),
      levelMin: Number(m.levelMin ?? 1), levelMax: Number(m.levelMax ?? 10),
    },
    placements: {
      npcs: (m.npcs || []).map(n => ({ npcId: Number(n.id), x: Number(n.x) || 0, y: Number(n.y) || 0 })),
      objects: (m.bas || []).map(b => ({
        kind: Number(b.kind) === 0 ? 'npc' : 'object',
        refId: Number(b.id), x: Number(b.x) || 0, y: Number(b.y) || 0,
      })),
      mobs: (m.mobs || []).map(mo => ({
        instanceId: Number(mo.id), groupId: Number(mo.groupId),
        x: Number(mo.x) || 0, y: Number(mo.y) || 0, range: Number(mo.range ?? 0),
        model: Number(mo.sprite) || undefined,
        w: mo.w === undefined ? 1 : Number(mo.w),
        level: mo.level === undefined ? undefined : Number(mo.level),
      })),
      props: (m.props || []).map(p => ({
        propId: Number(p.id), gx: Number(p.gx) || 0, gy: Number(p.gy) || 0,
        frame: p.frame === undefined ? 1 : Number(p.frame), anim: !!p.anim,
      })),
      portals: (m.portals || []).map(p => ({
        portalId: Number(p.portalId ?? p.id),
        x: Number(p.x) || 0, y: Number(p.y) || 0,
        targetMapId: Number(p.targetMapId) || Number(m.id),
        targetX: Number(p.targetX) || 48, targetY: Number(p.targetY) || 48,
      })),
    },
    resources: m.resources || [],
    legacy: {},
  };
});

// 内置物品（药品等）也写进目录，否则任务奖励/掉落会引用不到。
for (const def of itemCatalog.catalogAll()) {
  const id = Number(def.id);
  if (!id || byId(items, id)) continue;
  const { slot, ...rest } = def;
  items.push({ id, ...rest });
}

const base = maps[0] || {};
const worldV2 = {
  version: 2,
  catalogs: {
    tiles, props, npcs, objects, monsters, monsterGroups: groups,
    items, equipment, skills: skills.allSkillDefs(),
    shops, portals,
    quests: quests.allQuestDefs(),
    activities: activities.allActivityDefs(),
  },
  maps: outMaps,
  playerDefaults: {
    profile: base.profile || {},
    inventory: (base.inventory || []).map(it => ({ ...it })),
    equipment: (base.equipment || []).map(it => ({ ...it })),
    warehouse: (base.warehouse || []).map(it => ({ ...it })),
    skills: (base.skills || []).map(s => ({ ...s })),
    quests: quests.allQuestDefs().filter(q => q.autoAccept).map(q => q.id),
  },
};

const check = validateContent(worldV2);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(worldV2, null, 2));
console.log(`wrote ${outFile}`);
console.log(`stats: ${JSON.stringify(check.stats)}`);
for (const w of check.warnings) console.warn(`warn  ${w}`);
for (const e of check.errors) console.error(`error ${e}`);
process.exit(check.ok ? 0 : 1);
