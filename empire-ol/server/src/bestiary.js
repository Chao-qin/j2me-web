// 图鉴（怪物图鉴 / 任务图鉴）
//
// 客户端入口与协议（decompiled/br.java、ai.java:4080/4109、l.java:31）：
//   主菜单「图鉴」av.d(864) → 子菜单 av.d(865) 任务图鉴 / av.d(866) 怪物图鉴
//   （bi.java:13551-13570）→ r=23&type=<0 怪物 | 1 任务>&page=&psize=10&stype=&value=
//   列表窗口 br：by3=0 → j=25（怪物图鉴，固定 10 个槽位，按绝对 id 查 ai.y(id)）
//                 by3=1 → j=26（任务图鉴，直接列出返回的条目）
//   选中一行 → r=24&type=<by3>&bookid=<l.b>
//   详情：by3=0 读 f/g/l(+可选图片)；by3=1 读 h/i/j（l.java:31-58）
//
// 列表头 [u8 by3][u8 完成百分比][i16 本页起始下标][i16 总页数]
// 行 [i16 b][UTF 名字][u8 k]
//   怪物图鉴（by3=0）：b = 图鉴绝对下标（必须等于 本页起始+槽位，客户端用它查表）
//   任务图鉴（by3=1）：b = 任务 id（直接作为详情 bookid）
//
// 完成度：怪物看 player.bestiary（击杀记录），任务看 player.quests 的 done/claimed。

const PAGE_SIZE = 10;

// 区域编号对应客户端 av.B = {全部, 东方, 北欧, 玛雅, 海神}（av.java:1610）。
// 内容包没有区域字段，按地图段映射；查不到默认东方。
const MAP_REGION = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4 };

function mapCatalog(world) {
  const m = world.getMap(1) || {};
  return {
    monsters: Array.isArray(m.monsterDefs) ? m.monsterDefs : [],
    quests: Array.isArray(m.quests) ? m.quests : [],
    groups: Array.isArray(m.monsterGroups) ? m.monsterGroups : [],
    maps: Array.from({ length: 16 }, (_, i) => world.getMap(i + 1)).filter(Boolean),
  };
}

function regionOfMonster(id, cat) {
  const target = Number(id);
  for (const m of cat.maps) {
    for (const g of m.monsterGroups || []) {
      if ((g.members || []).some(x => Number(x.id) === target)) {
        return MAP_REGION[Number(m.id)] || 1;
      }
    }
  }
  return 1;
}

function playerKills(player) {
  const b = player?.bestiary;
  return b && typeof b === 'object' ? b : {};
}

function questState(player, id) {
  const q = player?.quests;
  if (!q || typeof q !== 'object') return null;
  return q[String(id)] || null;
}

function isQuestDone(player, id) {
  const s = questState(player, id);
  return !!s && (s.state === 'done' || s.state === 'claimed');
}

/** 记录一场战斗击杀（怪物组 → 组内每只怪 +1），供图鉴完成度使用。 */
export function recordKill(player, cat, groupId) {
  if (!player) return 0;
  const group = (cat?.groups || []).find(g => Number(g.id) === Number(groupId));
  if (!group) return 0;
  if (!player.bestiary || typeof player.bestiary !== 'object') player.bestiary = {};
  let n = 0;
  for (const mem of group.members || []) {
    const id = String(mem.id);
    player.bestiary[id] = (Number(player.bestiary[id]) || 0) + 1;
    n += 1;
  }
  return n;
}

function percent(done, total) {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

/** r=23 列表。 */
export function list({ type = 0, page = 0, stype = 0, value = 0, player, world }) {
  const cat = mapCatalog(world);
  const t = Number(type) === 1 ? 1 : 0;
  const pg = Math.max(0, Number(page) || 0);
  const filter = Number(stype) || 0;
  if (t === 1) {
    // ★ 两种图鉴的列表窗口都用「固定 10 槽 + ai.y(绝对下标)」渲染
    //   （bi.java:7023-7049 把 parse 结果置 false 后传给 br，br.java:46 走
    //   `n3 + n4` 分支），所以 b 必须是全表绝对下标，不能是任务 id。
    //   过滤（stype=1 已完成 / 2 未完成）保留 b=原始下标，只跳过不匹配条目；
    //   客户端空槽显示 ???，不影响详情按 bookid=b 查询。
    const all = cat.quests.slice().sort((a, b) => Number(a.id) - Number(b.id));
    const done = all.filter(q => isQuestDone(player, q.id)).length;
    const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
    const start = pg * PAGE_SIZE;
    const rows = all.slice(start, start + PAGE_SIZE).map((q, i) => ({
      b: start + i,
      d: String(q.name || `任务${q.id}`),
      // 任务图鉴第三列表头是 av.d(867)=区域，渲染成 av.B[k]；没有任务类型表，
      // 用 0 = "全部"，至少不显示错误标签。
      k: 0,
      done: isQuestDone(player, q.id),
    })).filter(r => (filter === 1 ? r.done : filter === 2 ? !r.done : true))
      .map(({ done: _done, ...r }) => r);
    return {
      by3: 1,
      head: [percent(done, all.length), start, pages],
      rows,
      progress: { done, total: all.length },
      filterIgnored: filter === 1,
    };
  }
  // 怪物图鉴：固定 10 槽，b 必须是全表的绝对下标（客户端 ai.y(b) 查表）。
  const all = cat.monsters.slice().sort((a, b) => Number(a.id) - Number(b.id));
  const kills = playerKills(player);
  const done = all.filter(m => Number(kills[String(m.id)]) > 0).length;
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const start = pg * PAGE_SIZE;
  // 第三列：窗口 25 的表头是 av.d(586)=等级（br.java:41），客户端按数字渲染，
  // 所以 k 必须是等级；区域只用于详情文本与筛选。
  const pageRows = all.slice(start, start + PAGE_SIZE).map((m, i) => ({
    b: start + i,
    d: String(m.name || `怪物${m.id}`),
    k: Number(m.level ?? 1) || 1,
    done: Number(kills[String(m.id)]) > 0,
  })).filter(r => (filter === 1 ? r.done : filter === 2 ? !r.done : true))
    .map(({ done: _done, ...r }) => r);
  return {
    by3: 0,
    head: [percent(done, all.length), start, pages],
    rows: pageRows,
    progress: { done, total: all.length },
    filterIgnored: false,
  };
}

/** r=24 详情。 */
export function detail({ type = 0, bookid = 0, player, world }) {
  const cat = mapCatalog(world);
  const t = Number(type) === 1 ? 1 : 0;
  const id = Number(bookid) || 0;
  if (t === 1) {
    // 任务图鉴详情 bookid = 列表绝对下标（同怪物图鉴），先按下标取、再退回 id。
    const ordered = cat.quests.slice().sort((a, b) => Number(a.id) - Number(b.id));
    const q = (id >= 0 && id < ordered.length ? ordered[id] : null)
      || ordered.find(x => Number(x.id) === id);
    if (!q) return { found: false, by3: 1, row: { b: id } };
    const reward = q.reward || {};
    const items = (reward.items || []).map(it => `${it.defId}×${it.count ?? 1}`).join('、');
    const goals = [];
    if (q.count) goals.push(`数量 ${q.count}`);
    if (q.targetDefIds?.length) goals.push(`目标 ${q.targetDefIds.join(',')}`);
    const TYPE_ZH = { kill: '讨伐', collect: '收集', talk: '对话', deliver: '交付', visit: '探索' };
    // 客户端详情标签顺序（br.java:296-330）：h=完成条件、i=奖励、j=位置/类型。
    return {
      found: true,
      by3: 1,
      row: {
        b: id,
        d: String(q.name || `任务${q.id}`),
        k: 0,
        c: 2,                        // l.n[2] = 日常
        e: String(q.desc || ''),
        h: goals.join('  ') || '—',
        i: `经验 ${reward.exp ?? 0}  金币 ${reward.gold ?? 0}${items ? `  物品 ${items}` : ''}`,
        j: TYPE_ZH[q.type] || String(q.type || '任务'),
      },
    };
  }
  // 怪物图鉴列表里 b 是**绝对下标**（br.java:51 `ai.y(下标)`），详情 bookid 也
  // 就是这个下标，不是怪物 id；先按下标取，再退回按 id 匹配（兼容旧请求）。
  const ordered = cat.monsters.slice().sort((a, b) => Number(a.id) - Number(b.id));
  const m = (id >= 0 && id < ordered.length ? ordered[id] : null)
    || ordered.find(x => Number(x.id) === id);
  if (!m) return { found: false, by3: 0, row: { b: id } };
  const drops = (m.drops || [])
    .map(d => `${d.defId}×${d.min ?? 1}-${d.max ?? d.min ?? 1}`)
    .join('、');
  const region = regionOfMonster(m.id, cat);
  // 同一张图可能有多个组都含这只怪，地图名去重后再拼接（旧实现会刷屏）。
  const appears = [...new Set(cat.maps
    .filter(mm => (mm.monsterGroups || []).some(g => (g.members || []).some(x => Number(x.id) === Number(m.id))))
    .map(mm => mm.name || `地图${mm.id}`))].join('、');
  const name = String(m.name || '');
  const kind = /首领|头目|BOSS|魔王|王$/.test(name) ? 2 : 0;   // l.o: 0=普通 1=精英 2=BOSS
  return {
    found: true,
    by3: 0,
    row: {
      b: id,
      d: String(m.name || `怪物${id}`),
      k: Number(m.level ?? 1) || 1,
      c: kind,                       // l.o: 0=普通 / 2=BOSS（客户端 av.d(875) 类型）
      e: `等级 ${m.level ?? 1}  HP ${m.hp ?? '?'}  区域 ${region}`,
      f: `掉落：${drops || '无'}`,
      g: appears || '未知',   // 客户端会自己加「相关地图:」标签
      // l 走 av.C 下标（-1/229..233 = 近战/远程/魔法/诅咒/辅助）；
      // 传 0 会命中 av.C[0] = -1 → 客户端 av.d(-1) 画出乱码。
      l: Math.min(5, Math.max(1, (Number(m.bt) || 0) + 1)),
    },
  };
}

export const BESTIARY_PAGE_SIZE = PAGE_SIZE;