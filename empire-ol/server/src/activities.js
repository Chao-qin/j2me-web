// 活动系统 + 客户端动作分发。
//
// 客户端 r=91 → `ai.a(byte[],Vector)` 构造 `cq` 窗口（标题 Activity / Date / Title，
// 证据：game-strings.json 823/840/841，bi.java:8142）。窗口条目来自服务端：
//   - 点「Event Details」→ `r=91&aid=<行.a>&op=1/2`
//     （ai.java:1696；>=10000 走 op=2，其余 op=1）
//   - 点「Enter event map」→ `ce type4`（ce.java:600，o=4），
//     字段 e=行.f、f=行.g、m=行.e（目标 id；cq.java:78 / bi.java:16714）
//
// 所以服务端按 type4 的 m（目标 id）在活动/任务命名空间分发，
// 不再把 e 当动作码；活动/任务的接取/领奖走心跳命令队列，而不是只依赖 /api。
import * as items from './items.js';
import { applyExp } from './level.js';
import { grantGold, goldOf, recordMoney, spendGold } from './economy.js';
import * as quests from './quests.js';
import * as mailbox from './mail.js';
import * as auction from './auction.js';
import * as shop from './shop.js';
import * as push from './push.js';
import * as social from './social.js';
import * as skills from './skills.js';
import * as forge from './forge.js';
import * as stall from './stall.js';
import * as enchant from './enchant.js';
import * as pets from './pets.js';
import * as attr from './attr.js';
import { ID as ATTR_ID } from './powers.js';

/** 兼容上一版自造动作码；真实客户端走 type4 的 m（目标 id），不再依赖这些码。 */
export const ACTION = {
  QUEST_ACCEPT: 1,
  QUEST_CLAIM: 2,
  MAIL_READ: 3,
  MAIL_CLAIM: 4,
  AUCTION_BUY: 5,
  AUCTION_CANCEL: 6,
  GUILD_JOIN: 7,
  NATION_JOIN: 8,
  ACTIVITY_CLAIM: 9,
};

// 内置活动：内容表为空时活动窗口也有可点的东西。
// ★ 活动 id 必须 >= 10000：客户端 ai.n(id) 用这个阈值区分「活动」与普通条目
//   （decompiled/ai.java:1692、cq.java:99）。低于 10000 只会显示 Event Details。
const BUILTIN = [
  {
    id: 10001, name: '荒野试炼', title: '荒野试炼', date: '常驻',
    desc: '在荒村外击败 5 只怪物，领取冒险补给。',
    details: '活动期间击败任意 5 只怪物即可领取：金币 100、金创药 x2。',
    minLevel: 1, repeatable: true,
    action: { command: 4, arg: 10001 },
    reward: { exp: 120, gold: 100, items: [{ defId: 20001, count: 2 }] },
  },
  {
    id: 10002, name: '每日补给', title: '每日补给', date: '每日',
    desc: '每天上线即可领取一份补给。',
    details: '每日补给：金币 50。',
    minLevel: 1, repeatable: true,
    action: { command: 4, arg: 10002 },
    reward: { gold: 50, items: [{ defId: 20002, count: 1 }] },
  },
];

let DEFS = new Map(BUILTIN.map(a => [a.id, { ...a }]));

export function setActivityDefs(list = []) {
  DEFS = new Map(BUILTIN.map(a => [a.id, { ...a }]));
  for (const raw of Array.isArray(list) ? list : []) {
    const id = Number(raw?.id ?? 0);
    if (!id) continue;
    DEFS.set(id, { ...DEFS.get(id), ...raw, id });
  }
  return DEFS.size;
}

export function activityDef(id) {
  return DEFS.get(Number(id)) || null;
}

export function allActivityDefs() {
  return [...DEFS.values()];
}

function box(player = {}) {
  if (!player.activities || typeof player.activities !== 'object') player.activities = {};
  return player.activities;
}

export function stateOf(player, id) {
  return box(player)[String(id)] || null;
}

export function isOpen(def, now = Date.now()) {
  if (!def) return false;
  if (def.startsAt != null && now < Number(def.startsAt)) return false;
  if (def.endsAt != null && now > Number(def.endsAt)) return false;
  return true;
}

export function eligible(player, def) {
  const level = Number(player?.level ?? 1) || 1;
  if (def.minLevel != null && level < Number(def.minLevel)) return false;
  if (def.maxLevel != null && level > Number(def.maxLevel)) return false;
  return isOpen(def);
}

export function listForPlayer(player = {}, now = Date.now()) {
  return allActivityDefs().map(def => {
    const st = stateOf(player, def.id) || { state: 'available' };
    return {
      ...def,
      state: st.state,
      claimedAt: st.claimedAt ?? null,
      startedAt: st.startedAt ?? null,
      open: isOpen(def, now),
      eligible: eligible(player, def),
    };
  });
}

/** 领取活动奖励（幂等 ref=activity:<id>）。 */
export function claim(player, id) {
  const def = activityDef(id);
  if (!def) return { ok: false, reason: 'unknown_activity' };
  if (!eligible(player, def)) return { ok: false, reason: 'not_eligible' };
  const st = box(player)[String(def.id)] || (box(player)[String(def.id)] = { state: 'available' });
  if (st.state === 'claimed' && !def.repeatable) return { ok: false, reason: 'already_claimed' };

  const reward = def.reward || {};
  const lv = applyExp(player, Number(reward.exp) || 0);
  player.level = lv.level; player.exp = lv.exp; player.expMax = lv.expMax;
  if (Number(reward.gold) > 0) {
    grantGold(player, Number(reward.gold), { reason: 'activity_reward', ref: `activity:${def.id}` });
  }
  for (const it of reward.items || []) items.addItem(player, it.defId, it.count);
  for (const skillId of reward.skills || []) {
    if (!skills.knowsSkill(player, skillId)) {
      if (!Array.isArray(player.skills)) player.skills = [];
      player.skills.push({ id: Number(skillId), value: 1 });
    }
  }
  items.syncPlayerRows(player);
  st.state = 'claimed';
  st.claimedAt = Date.now();
  return {
    ok: true, reward, level: lv.level, exp: lv.exp, gold: goldOf(player),
  };
}

/** 进入活动（记录 startedAt；真正的玩法由地图/战斗承载）。 */
export function enter(player, id) {
  const def = activityDef(id);
  if (!def) return { ok: false, reason: 'unknown_activity' };
  if (!eligible(player, def)) return { ok: false, reason: 'not_eligible' };
  const st = box(player)[String(def.id)] || (box(player)[String(def.id)] = { state: 'available' });
  st.state = 'started';
  st.startedAt = Date.now();
  return { ok: true, activity: { ...def, state: st.state, startedAt: st.startedAt } };
}

/**
 * 按 id 执行「自然动作」：
 *   - 任务是 available → 接取，done → 领奖；
 *   - 活动是可领 → 领奖，否则进入活动。
 */
export function actById(player, id) {
  const n = Number(id) || 0;
  const q = quests.questDef(n);
  if (q) {
    const st = quests.stateOf(player, n);
    if (!st || st.state === 'available') return { kind: 'quest', ...quests.accept(player, n) };
    if (st.state === 'done') return { kind: 'quest', ...quests.claim(player, n) };
    return { kind: 'quest', ok: false, reason: 'in_progress', state: st.state };
  }
  const a = activityDef(n);
  if (a) {
    const st = stateOf(player, n);
    if (st?.state === 'claimed' && !a.repeatable) return { kind: 'activity', ok: false, reason: 'already_claimed' };
    // 有奖励且当前可参加/可重复领取 → 直接领；否则进入活动。
    const claimable = a.reward && (!st || st.state === 'available'
      || (a.repeatable && st.state === 'claimed'));
    if (st?.state === 'done' || claimable) return { kind: 'activity', ...claim(player, n) };
    return { kind: 'activity', ...enter(player, n) };
  }
  return { ok: false, reason: 'unknown_target', id: n };
}

/** 拍卖行列表序号 → listing（客户端 au.a 是数字）。 */
function listingByIndex(index, sellerPid = null) {
  const open = auction.list({ status: 'open' })
    .filter(a => sellerPid == null || String(a.sellerPid) === String(sellerPid));
  const n = Number(index) || 0;
  return open[n - 1] || open.find(a => String(a.id) === String(index)) || null;
}

/**
 * 处理心跳命令队列里的动作命令。
 *
 * 原客户端真实语义（反编译证据）：
 *   - 活动窗「Enter event map」→ ce type4（ce.java:600，o=4），
 *     字段 e=行.f、f=行.g、m=行.e（目标 id；cq.java:78 / bi.java:16714）。
 *   - 技能学习 → ce type15 e=3（ce.java:1290+），j=技能 id、f=目标等级。
 *   - 商店购买 → ce type15 e=6（ce.java:1395+），j=物品 id、f=数量。
 *   - 背包同步 → ce type14（ce.java:1484+），e=动作、f=数量、g=槽位、m=物品 id。
 *
 * type4 的 e/f 在客户端还会被当作实体参数（ce.java:1137），所以服务端只按
 * m（目标 id）在活动/任务命名空间里分发，不把 e 当动作码。
 */
export function dispatchCommands(player, commands = [], deps = {}) {
  if (!player) return [];
  const results = [];
  for (const cmd of commands || []) {
    const type = Number(cmd?.type);
    const f = cmd?.fields || {};
    let result = null;

    if (type === 4) {
      const target = Number(f.m ?? 0) || 0;
      const gx = Number(f.e ?? 0) || 0;
      const gy = Number(f.f ?? 0) || 0;
      // ★ NPC 原生菜单动作：bp 的 type-9 节点选中 → `ce.b(ba.k, ba.l, pid, ba.j)`
      //   = ce type4 e=ba.k f=ba.l m=ba.j（bp.java case 9）。内容里宠物训练师的
      //   技能条目用 e=99/f=1/m=技能id 表示「学习宠物技能」。
      if (gx === 99 && gy === 1 && target) {
        result = pets.learnSkill(player, target);
        if (result?.ok) {
          try { push.notify(player.id, `宠物学会：${result.name}`, { name: '宠物' }); } catch { /* ignore */ }
          if (deps.persist) deps.persist(player);
        }
        results.push({ type, ...(result || { ok: false }) });
        continue;
      }
      // 「Enter event map」= ce type4：(e,f)=格坐标、m=目标地图 id
      // （cq.java:151 / bi.java:16714；执行时 bx.b(e,f) 设 bp/bq）。
      // 先按地图解析；不是地图时才回落到活动/任务目标 id。
      // ★ 农场：m = 0x20000000|owner（bi.java:19201 `co.d(pid)`），
      //   不是普通地图 id，必须走 enterFarm。
      if ((target & 0x20000000) && typeof deps.enterFarm === 'function') {
        result = deps.enterFarm(player, target & 0x1fffffff);
      } else if (target === 1099 || target === 2099) {
        // 婚礼殿堂：客户端 `w(s,int)` 确认入场发 `ce type4 e=-1 f=slot m=1099/2099`
        // （bi.java:9236-9241 → ce.java:600）。内容里没有这两张图，
        // deps.isMap 会判 false；这里直接走 enterMap（不带格坐标）。
        result = deps.enterMap ? deps.enterMap(player, target) : null;
      } else if (target && typeof deps.isMap === 'function' && deps.isMap(target)) {
        result = deps.enterMap ? deps.enterMap(player, target, gx, gy) : null;
      } else if (target && (quests.questDef(target) || activityDef(target))) {
        // 原版活动入口：m 是行里的目标 id。
        result = actById(player, target);
      } else if (!target) {
        // 兼容上一版自造动作码（仅 m 为空时；真实客户端不会走这里）。
        result = legacyAction(player, Number(f.e), Number(f.f ?? f.j ?? 0), deps);
      }
    } else if (type === 15) {
      const code = Number(f.e);
      // ★ 锻造（e=7）不在静默作用域：客户端只做「材料是否够」的本地判断，
      //   真正的扣材料/扣钱/产出都由服务端做，必须把增量推回客户端。
      //   证据：bi.java:17682 `ce.b((byte)7, 0, ai.u, ai.M, n2, pid)`。
      if (code === 7) {
        result = forge.craft(player, Number(f.j ?? 0));
        if (result?.ok) {
          items.syncPlayerRows(player);
          if (deps.persist) deps.persist(player);
        }
        results.push({ type, ...result });
        continue;
      }
      // ★ 合成：ce type15 e=6，i=窗口码 4000..4499、j=配方下标（bi.java:17700）
      if (code === 6 && Number(f.i) >= 4000 && Number(f.i) < 4500 && Number(f.f) === 0) {
        result = forge.craftSynth(player, Number(f.j ?? 0));
        if (result?.ok) {
          items.syncPlayerRows(player);
          if (deps.persist) deps.persist(player);
        }
        results.push({ type, ...result });
        continue;
      }
      // ★ 玩家摊位：e=1 买入（i=摊主 pid、j=货架下标）、e=2 卖出（i=摊主 pid、j=defId）
      //   同样不走静默作用域：双方都要收到物品/三币增量（cg j=10 客户端不做本地加减）。
      if (code === 1 || code === 2) {
        const sellerPid = Number(f.i ?? 0) || 0;
        const seller = sellerPid && deps.resolvePlayer ? deps.resolvePlayer(sellerPid) : null;
        if (seller && String(seller.id) !== String(player.id) && seller.stall?.items?.length) {
          result = code === 1
            ? stall.buy(player, seller, Number(f.j ?? 0), Number(f.f ?? 1))
            : stall.sellToStall(player, seller, Number(f.j ?? 0), Number(f.f ?? 1));
          if (result?.ok) {
            items.syncPlayerRows(player);
            items.syncPlayerRows(seller);
            stall.notifyBuy(player, seller, result);
            if (deps.persist) { deps.persist(player); deps.persist(seller); }
          }
          results.push({ type, ...result });
          continue;
        }
      }
      // ★ 其余 type15：客户端在发这条之前已经本地扣了三币、本地加了物品
      //   （ce.java:1446-1471），所以放进静默作用域：只落服务端账本，
      //   不回推 xalter_money* / ce type14，否则会双扣 + 双加一件。
      const id = Number(f.j ?? 0) || 0;
      const amount = Math.max(1, Number(f.f) || 1);
      result = push.inSilence(player.id, () => {
        // e=3 学/升级技能：客户端已按 bz 的 V/W/X/Y 成本本地扣费（ce.java:1300-1360）
        if (code === 3) return learnSkill(player, id, amount);
        // e=6 按商店定义买（ai.d(id) 的 as/at/au 三段价，ce.java:1416-1470）
        if (code === 6) {
          // 商城等「不在当前图」的商店：按 defId 反查商品所在图
          const map = (deps.shopMap && deps.shopMap({ defId: id })) || deps.map || null;
          return map ? shop.buy(player, map, { defId: id, count: amount })
            : { ok: false, reason: 'no_map' };
        }
        // e=1 商店货架购买（ce.java:1255-1290）：
        //   `ai.c(this.j)` = 商店商品向量 t 的**下标**，不是 defId；
        //   i = 商店 id（ai.M），f = 数量。真机样本 ce15：
        //   e=1 f=1 g=1 i=1001 j=2 → 买 shop 1001 货架第 3 件（交易卡 46581）。
        //   老样本（j 直接是 defId）保留兜底。
        if (code === 1) {
          const shopId = Number(f.i ?? 0) || 0;
          // 商城分类 1..6 在家园图 121 上；玩家在别的地图时按 shop id 反查
          let map = deps.map || null;
          if (shopId && (!map || !(map.shopItems || []).some(r => Number(r.shopId) === shopId))) {
            map = (deps.shopMap && deps.shopMap({ shopId })) || map;
          }
          if (!map) return { ok: false, reason: 'no_map' };
          // 货架下标 j 只在该商店自己的行里有效；老内容没有 shopId → 不过滤。
          const all = Array.isArray(map.shopItems) ? map.shopItems : [];
          const rows = shopId && all.some(r => Number(r.shopId) === shopId)
            ? all.filter(r => Number(r.shopId) === shopId)
            : all;
          const idx = Number(f.j ?? 0);
          let defId = 0;
          if (shopId && Number.isInteger(idx) && idx >= 0 && idx < rows.length) {
            defId = Number(rows[idx].id ?? rows[idx].defId) || 0;
          }
          if (!defId && rows.some(r => Number(r.id ?? r.defId) === Number(id))) defId = id;
          if (!defId) return null;
          // 农场店（3000..3999）：客户端已按 bu.Y 本地扣农场点（ce.java:1277-1284），
          // 服务端必须扣同一个池子，不能再扣金币。
          return shop.isFarmShopId(shopId)
            ? shop.buyWithFarmPoints(player, map, { defId, count: amount })
            : shop.buy(player, map, { defId, count: amount });
        }
        // e=4 升级/加点（ce.java:1366-1404）：
        //   `bv.e(j)` 取已学技能 bz → 校验 → `bz.c(entity)` 算花费（按等级三角：
        //   (o/b)*(b+1)*b/2）→ 调整 attr 78（技能点）+ 三币。
        //   客户端本地已扣，服务端用 skills.upgradeSkill 镜像一次（技能点模型见
        //   skills.js；两者都是「扣技能点升一级」，具体倍率待真机 e=4 样本再对齐）。
        if (code === 4) {
          const id4 = Number(f.j ?? 0) || 0;
          if (!id4) return null;
          return skills.upgradeSkill(player, id4);
        }
        // e=2 卖背包物品（ce.java:1280-1294：j 是**背包槽位**，不是 defId，
        // 卖出后按 bu.B × 数量加钱；客户端同样先本地记账再上报）
        if (code === 2) {
          const map = deps.map || null;
          const rawSlot = Number(f.j ?? 0) || 0;
          const bagIdx = rawSlot >= 20 ? rawSlot - 20 : rawSlot;
          const row = (player.bag || [])[bagIdx];
          if (!map || !row) return null;
          // 农场店出售：客户端按 bu.B 本地加农场点（ce.java:1291-1294）。
          const sellShopId = Number(f.i ?? 0) || 0;
          if (shop.isFarmShopId(sellShopId)) {
            return shop.sellForFarmPoints(player, map, { defId: Number(row.defId), count: amount });
          }
          return shop.sell(player, map, { defId: Number(row.defId), count: amount });
        }
        return null;
      });
    } else if (type === 12) {
      // ★ 客户端接/交任务：`az.a(mask,id)` 先在本地入 aj，再发
      //   ce type12/e=82（m=mask, i=questId）给服务端。
      //   证据：az.java:351-408（bit1=接、bit3=交）、ce.java:1155-1166。
      //   以前这里不处理 type12 → 客户端提示“已接受”，服务端 quests 仍是空。
      const code = Number(f.e ?? 0) || 0;
      const id = Number(f.i ?? 0) || 0;
      const mask = Number(f.m ?? 0) || 0;
      const entity = Number(f.l ?? 0) || 0;
      if (code === 82 && id > 0 && (!entity || entity === Number(player.id))) {
        if (mask & 2) result = quests.accept(player, id);
        else if (mask & 8) result = quests.claim(player, id);
      } else {
        // ★ 属性点分配（cp 窗口「Distribution of attribute points」，bi.java:16956-16999）：
        //   ce type12，e = 属性 id（4/5/9/8/7/6），m = 本次增量；
        //   客户端确认时把所有增量一次发上来，e=79 是剩余点数（不必单独处理）。
        result = allocateAttribute(player, code, f.m)
          || saveClientSetting(player, code, f.m)
          || applyGoldDelta(player, code, f.m);
        // ★ 活动地图进入（cq 窗口 n2==17，bi.java:16704）：
        //   `ce.b(ah.f, ah.g, pid, ah.e)` = o=12 e=gx、i=gy、m=地图 id。
        if (!result) {
          const mapId = Number(f.m) || 0;
          if (mapId > 0 && deps.isMap && deps.isMap(mapId) && deps.enterMap) {
            result = deps.enterMap(player, mapId, Number(f.e) || 0, Number(f.i) || 0);
          }
        }
      }
    } else if (type === 20) {
      // ★ 附魔（type20）：客户端只发命令，不改本地；服务端改 bag 行并推增量。
      //   e=5 `ce.a((byte)5, 装备槽, 卷轴槽, 装备id, 卷轴id, pid)`
      //   e=6 `ce.a((byte)6, 卷轴槽, 装备槽, 卷轴id, 装备id, pid)`（bi.java:14515/17200）
      const code20 = Number(f.e) || 0;
      if (code20 === 5) {
        result = enchant.apply(player, f.f, f.g, f.i, f.j);
      } else if (code20 === 6) {
        result = enchant.remove(player, f.f, f.g, f.i, f.j);
      } else if (code20 === 0) {
        // 宝石镶嵌（窗口 136 选宝石，bi.java:14505）：
        // f=装备槽、g=宝石槽；items.socketGem 自动放第一个空孔并扣 1 颗。
        const bag = player.bag || [];
        const idx = v => (Number(v) >= 20 ? Number(v) - 20 : Number(v));
        const equipRow = bag[idx(f.f)];
        const gemRow = bag[idx(f.g)];
        result = equipRow && gemRow
          ? items.socketGem(player, equipRow.uid, gemRow.defId)
          : { ok: false, reason: 'not_in_bag' };
      }
      if (result?.ok) {
        items.syncPlayerRows(player);
        if (deps.persist) deps.persist(player);
      }
      results.push({ type, ...(result || { ok: false, reason: 'bad_action' }) });
      continue;
    } else if (type === 39) {
      // ★ 开通仓库 1/2（ce.a(byte,byte,short,short,int) @ ce.java:323 → o=39）：
      //   e=3 → 仓库1（350 金），e=4 → 仓库2（280 金）。
      //   价格来自 av.l/av.m（av.java:1593-1595）+ av.c(int[]) = "350黄金/280黄金"。
      //   客户端窗口 121/122 标题：`仓库N未开放 / 是否开启新仓库? 开启需要: <价格>`
      //   （bi.java:17360-17375）。
      const whE = Number(f.e) || 0;
      result = (whE === 1 || whE === 2) ? warehouseOp(player, whE, f) : openWarehouse(player, whE);
    } else if (type === 13) {
      // 删除任务（av.d(31)「删除任务」，bi.java:17810）：ce.a(byte 2, pid, taskId) → o=13
      const questId = Number(f.m) || 0;
      result = questId > 0 ? quests.remove(player, questId) : null;
    } else if (type === 14) {
      // 同理：type14 是客户端本地背包变更的事后上报
      result = push.inSilence(player.id, () => syncItemCommand(player, f));
    }

    if (result) results.push({ type, ...result });
  }
  return results;
}

/** 上一版 9 个扩展动作码，仅在 type4 没有 m 时兼容。 */
function legacyAction(player, code, arg, deps) {
  switch (code) {
    case ACTION.QUEST_ACCEPT: return quests.accept(player, arg);
    case ACTION.QUEST_CLAIM: return quests.claim(player, arg);
    case ACTION.MAIL_READ: return mailbox.read(player, arg) ? { ok: true } : { ok: false, reason: 'not_found' };
    case ACTION.MAIL_CLAIM: return mailbox.claim(player, mailbox.list(player)[arg - 1]?.id ?? arg);
    case ACTION.AUCTION_BUY: {
      const listing = listingByIndex(arg);
      const seller = listing && deps.resolvePlayer ? deps.resolvePlayer(listing.sellerPid) : null;
      const r = listing && seller ? auction.buy(player, seller, listing.id) : { ok: false, reason: 'not_found' };
      if (r?.ok && seller && deps.persist) deps.persist(seller);
      return r;
    }
    case ACTION.AUCTION_CANCEL: {
      const listing = listingByIndex(arg, player.id);
      return listing ? auction.cancel(player, listing.id) : { ok: false, reason: 'not_found' };
    }
    case ACTION.GUILD_JOIN: {
      const g = social.listGuilds()[arg - 1];
      return g ? social.joinGuild(player, g.id) : { ok: false, reason: 'not_found' };
    }
    case ACTION.NATION_JOIN: {
      const n = social.listNations()[arg - 1];
      return n ? social.joinNation(player, n.id) : { ok: false, reason: 'not_found' };
    }
    case ACTION.ACTIVITY_CLAIM: return claim(player, arg);
    default: return { ok: false, reason: 'unknown_action', code };
  }
}

const WAREHOUSE_KEYS = ['warehouse', 'warehouse2', 'warehouse3'];

/**
 * ce type39 e=1/e=2：仓库1/2/3 存取（bi.java:17434 / 17624）。
 *   e=1 放入：f=仓库下标(0/1/2)、i=背包槽、j=数量
 *   e=2 取出：f=仓库下标(0/1/2)、i=仓库槽、j=数量
 */
function warehouseOp(player, e, f = {}) {
  const which = Number(f.f) || 0;
  const key = WAREHOUSE_KEYS[which];
  if (!key) return { ok: false, reason: 'bad_warehouse', index: which };
  if (!Array.isArray(player[key])) return { ok: false, reason: 'warehouse_not_open', container: key };
  const wh = player[key];
  const slot = Number(f.i) || 0;
  const count = Math.max(1, Number(f.j) || 1);
  if (e === 1) {
    const bag = player.bag || [];
    const idx = slot >= 20 ? slot - 20 : slot;
    const row = bag[idx] || bag.find(r => Number(r.defId) === Number(f.j));
    if (!row) return { ok: false, reason: 'not_in_bag' };
    const n = Math.min(count, Number(row.count) || 1);
    if (!items.removeItem(player, row.uid, n)) return { ok: false, reason: 'remove_failed' };
    // 客户端仓库槽从 50 起（现有行 slot=50/51）；新行接着往后排。
    const used = wh.map(r => Number(r.slot)).filter(n2 => Number.isFinite(n2) && n2 >= 50);
    const slotOut = used.length ? Math.max(50, ...used) + 1 : 50;
    wh.push({ uid: `${key}_${player.id}_${Date.now().toString(36)}`, defId: Number(row.defId), count: n, slot: slotOut, at: Date.now() });
    return { ok: true, kind: 'warehouse_put', container: key, defId: Number(row.defId), count: n, slot: slotOut, warehouseCount: wh.length };
  }
  // 取出：i 是仓库行 slot（现有行 50/51），兼容 0-based 下标/旧行无 slot。
  const idx = wh.findIndex((r, i) => Number(r.slot) === slot
    || i === slot || (slot >= 50 && i === slot - 50));
  if (idx < 0) return { ok: false, reason: 'not_in_warehouse', slot };
  const row = wh[idx];
  const rowDef = Number(row.defId ?? row.id) || 0;
  if (!rowDef) return { ok: false, reason: 'bad_warehouse_row', slot };
  const have = Math.max(1, Number(row.count) || 1);
  const n = Math.min(count, have);
  items.addItem(player, rowDef, n);
  row.count = have - n;
  if (row.count <= 0) wh.splice(idx, 1);
  return { ok: true, kind: 'warehouse_take', container: key, defId: rowDef, count: n, warehouseCount: wh.length };
}

/** type12 e=15：金币增减（av.r={15,2}，融合天赋确认时扣 2 金/剩余点）。只接受扣款。 */
function applyGoldDelta(player, code, value) {
  if (Number(code) !== 15) return null;
  const delta = Math.trunc(Number(value) || 0);
  if (delta >= 0) return null;
  const cost = -delta;
  const paid = spendGold(player, cost, { reason: 'fusion_talent_gold', ref: `fusion:${player.id}:${Date.now()}` });
  if (!paid.ok) return { ok: false, reason: paid.reason || 'insufficient_gold', cost };
  return { ok: true, kind: 'gold_change', delta, gold: goldOf(player) };
}

/** type12 e=30/32/113：保存客户端设置（bB/bC/窗口参数），按原 e 存。 */
function saveClientSetting(player, code, value) {
  if (![30, 32, 113].includes(Number(code))) return null;
  player.settings ||= {};
  player.settings[String(code)] = Number(value) || 0;
  return { ok: true, kind: 'client_setting', code: Number(code), value: player.settings[String(code)] };
}

/** ce type39 e=3/4：开通仓库1/2。价格与客户端 av.l/av.m 一致（350/280 金）。 */
function openWarehouse(player, which) {
  const key = which === 3 ? 'warehouse' : which === 4 ? 'warehouse2' : '';
  if (!key) return null;
  const cost = which === 3 ? 350 : 280;
  if (Array.isArray(player[key])) return { ok: true, already: true, container: key, cost: 0 };
  const paid = spendGold(player, cost, { reason: 'open_warehouse', ref: `warehouse:${which}` });
  if (!paid.ok) return { ok: false, reason: paid.reason || 'insufficient_gold', cost, container: key };
  player[key] = [];
  return { ok: true, container: key, cost, gold: goldOf(player) };
}

/** type12 e=4..9：属性点分配（4=力量 5=体质 9=灵巧 8=敏捷 7=意志 6=智力）。 */
const ATTR_FIELDS = Object.freeze({ 4: 'str', 5: 'vit', 6: 'intel', 7: 'wis', 8: 'agi', 9: 'dex' });

function allocateAttribute(player, code, delta) {
  const field = ATTR_FIELDS[Number(code)];
  if (!field) return null;
  const d = Math.trunc(Number(delta) || 0);
  const points = Math.max(0, Math.trunc(Number(player.attrPoints) || 0));
  if (!d) return { ok: true, field, delta: 0, value: Number(player[field]) || 10, attrPoints: points };
  if (d > 0 && d > points) {
    return { ok: false, reason: 'insufficient_attr_points', needed: d, attrPoints: points };
  }
  player[field] = Math.max(1, (Number(player[field]) || 10) + d);
  player.attrPoints = Math.max(0, points - d);
  return { ok: true, field, delta: d, value: player[field], attrPoints: player.attrPoints };
}

/** type15 e=3：客户端本地扣费后回传的学习/升级动作，服务端补齐技能表。 */
function learnSkill(player, skillId, level = 1) {
  if (!skillId) return { ok: false, reason: 'bad_skill' };
  if (typeof skills.learnSkill === 'function') return skills.learnSkill(player, skillId, level);
  if (!skills.knowsSkill(player, skillId)) {
    if (!Array.isArray(player.skills)) player.skills = [];
    player.skills.push({ id: Number(skillId), value: Math.max(1, Number(level) || 1) });
    return { ok: true, skillId: Number(skillId), level: Math.max(1, Number(level) || 1) };
  }
  return { ok: false, reason: 'already_known' };
}

/**
 * type14：客户端本地已经改了背包，这里把结果镜像到服务端。
 * 只处理语义明确的三个动作，其它返回 null（不臆断，等真机抓包）。
 */
function syncItemCommand(player, f = {}) {
  const code = Number(f.e) || 0;
  const amount = Number(f.f) || 0;
  const slot = Number(f.g) || 0;
  const defId = Number(f.m) || 0;
  const bagIndex = s => (s >= 20 ? s - 20 : s);
  const rowAt = (s, d) => (player.bag || [])[bagIndex(s)]
    || (d > 0 ? items.findInBagByDefId(player, d) : null);

  // ★ e=4：背包格子「移动」（av.d(980)，bi.java:17048/17564）。
  //   ce.b(byte,byte,byte,int,int) → o=14，字段 f=源槽 g=目标槽 m=defId。
  //   客户端已把本地背包换位；服务端 bag 数组下标 = 槽位-20，同样移动一次。
  if (code === 4) {
    const from = bagIndex(Number(f.f) || 0);
    const to = bagIndex(slot);
    const bag = player.bag || [];
    if (from < 0 || from >= bag.length) return { ok: false, reason: 'not_in_bag', slot: f.f };
    const [row] = bag.splice(from, 1);
    const at = Math.max(0, Math.min(to, bag.length));
    bag.splice(at, 0, row);
    items.syncPlayerRows(player);
    return { ok: true, kind: 'item_move', defId: Number(row.defId), from: f.f, to: slot };
  }

  // ★ e=5：使用背包物品（av.d(51)，bi.java:6331/6454）。
  //   - 药品：服务端权威扣 1 个并回 HP/MP（items.useItem）；
  //   - 复活道具（attr 92）：由服务端 revive；
  //   - g=0/m=0 的回城复活由 r=18 处理，这里返回 null 不干扰。
  if (code === 5) {
    if (!slot && !defId) return null;
    const row = rowAt(slot, defId);
    if (!row) return null;
    const def = items.catalogDef(row.defId) || {};
    const hit = [[def.attr1Id, def.attr1Val], [def.attr2Id, def.attr2Val]]
      .find(([id]) => Number(id) === ATTR_ID.REVIVE_AFTER_BATTLE);
    if (hit) {
      const pct = Math.max(1, Number(hit[1]) || 1);
      if (!attr.revive(player, pct)) return { ok: false, reason: 'not_dead' };
      if (!items.removeItem(player, row.uid, 1)) return { ok: false, reason: 'remove_failed' };
      items.syncPlayerRows(player);
      return { ok: true, kind: 'item_revive', defId: Number(row.defId), hp: Number(player.hp) || 0 };
    }
    const used = items.useItem(player, row.uid, {
      maxHp: Number(player.maxHp) || 100,
      maxMp: Number(player.maxMp) || 50,
    });
    if (!used.ok) return null;
    items.syncPlayerRows(player);
    return { ok: true, kind: 'item_use', defId: Number(used.defId), hp: used.hp, mp: used.mp };
  }

  // ★ e=6：丢弃（av.d(52)/152/153，bi.java:17234）。
  //   字段 f=数量（1 或全部）、g=槽位、m=defId；客户端已本地移除。
  if (code === 6) {
    const row = rowAt(slot, defId);
    if (!row) return { ok: false, reason: 'not_found' };
    const n = Math.max(1, amount || Number(row.count) || 1);
    const removed = items.removeItem(player, row.uid, Math.min(n, Number(row.count) || n));
    items.syncPlayerRows(player);
    return removed
      ? { ok: true, kind: 'item_drop', defId: Number(row.defId), count: n }
      : { ok: false, reason: 'remove_failed' };
  }

  // ★ e=7：修理装备（av.d(1011)/1012，bi.java:17131/14470）。
  //   g=槽位、m=defId；g/m 都为 -1 表示「修理全部已穿装备」。
  //   客户端按 bu.t() 扣铜币，服务端镜像耐久并扣同样的铜币（不足时只修不扣，避免回滚）。
  if (code === 7) {
    const targets = [];
    if (slot < 0 || defId < 0) {
      for (const uid of Object.values(player.worn || {})) {
        const row = items.findInBag(player, uid);
        if (row) targets.push(row);
      }
    } else {
      const row = rowAt(slot, defId);
      if (row) targets.push(row);
    }
    if (!targets.length) return { ok: false, reason: 'not_in_bag' };
    let fee = 0;
    const repaired = [];
    for (const row of targets) {
      const def = items.catalogDef(row.defId) || {};
      items.initItemRuntime(row, def);
      const maxDur = Number(row.maxDurability) || 0;
      const cur = Math.max(0, Number(row.durability) || 0);
      if (maxDur <= 0 || cur >= maxDur) continue;
      const lv = Math.max(1, Number(def.level) || 1);
      fee += (maxDur - cur) * (Math.floor(lv / 10) + 1);
      row.durability = maxDur;
      repaired.push(Number(row.defId));
    }
    if (!repaired.length) return { ok: true, kind: 'item_repair', repaired: [], cost: 0 };
    let paid = 0;
    if (fee > 0) {
      const cur = Number(player.copper) || 0;
      paid = Math.min(fee, Math.max(0, cur));
      if (paid > 0) recordMoney(player, { copper: -paid }, { reason: 'equip_repair', ref: `repair:${player.id}:${Date.now()}` });
    }
    items.syncPlayerRows(player);
    return { ok: true, kind: 'item_repair', repaired, cost: paid, fee };
  }

  // ★ e=8：绑定物品（av.d(114)，bi.java:14490）。
  if (code === 8) {
    const row = rowAt(slot, defId);
    if (!row) return { ok: false, reason: 'not_in_bag' };
    row.bound = true;
    items.syncPlayerRows(player);
    return { ok: true, kind: 'item_bind', defId: Number(row.defId) };
  }

  // ★ e=14：分解装备（av.d(884)，bi.java:17675）
  if (code === 14) {
    const res = enchant.decompose(player, slot, defId);
    if (res.ok) items.syncPlayerRows(player);
    return res;
  }
  // ★ e=16：鉴定物品（窗口 170「Select the items you want to identify」）
  if (code === 16) {
    const row = rowAt(slot, defId);
    if (!row) return { ok: false, reason: 'not_in_bag' };
    if (row.identified !== false) return { ok: true, kind: 'item_identify', already: true, defId: Number(row.defId) };
    row.identified = true;
    items.syncPlayerRows(player);
    return { ok: true, kind: 'item_identify', defId: Number(row.defId) };
  }

  if (code === 1 || code === 12) {
    if (defId > 0 && amount > 0) {
      items.addItem(player, defId, amount);
      items.syncPlayerRows(player);
      return { ok: true, kind: 'item_add', defId, count: amount };
    }
    if (defId > 0 && amount < 0) {
      const row = items.findInBagByDefId(player, defId);
      if (row && items.removeItem(player, row.uid, -amount)) {
        items.syncPlayerRows(player);
        return { ok: true, kind: 'item_remove', defId, count: -amount };
      }
      return { ok: false, reason: 'not_enough_items' };
    }
  }
  // ★ e=2 带 m（物品 defId）是**装备**，不是丢弃：
  //   w.java:17049 `ce.b((byte)2,(byte)0,(byte)slot,pid,itemId)` 走
  //   ce.b(byte,byte,byte,int,int) → o=14（ce.java:570），字段 e=2/g=槽/m=defId。
  //   以前一律当 drop，客户端一穿装备服务端就把物品删了（12-14 真机：时装消失）。
  if (code === 2 && defId > 0) {
    const row = (player.bag || []).find(r => Number(r.defId) === defId)
      || (player.bag || [])[slot >= 20 ? slot - 20 : slot];
    if (!row) return { ok: false, reason: 'not_in_bag' };
    const r = items.equip(player, row.uid);
    items.syncPlayerRows(player);
    return r.ok
      ? { ok: true, kind: 'item_equip', defId: Number(row.defId), slot: r.slot }
      : { ok: false, reason: r.reason };
  }
  // e=3 带 m：卸下（ce.b((byte)3,...) 同一构造，bi.java:17084）
  if (code === 3 && defId > 0) {
    const row = (player.bag || []).find(r => Number(r.defId) === defId)
      || (player.bag || [])[slot >= 20 ? slot - 20 : slot];
    if (!row) return { ok: false, reason: 'not_in_bag' };
    const r = items.unequip(player, { uid: row.uid });
    items.syncPlayerRows(player);
    return r.ok
      ? { ok: true, kind: 'item_unequip', defId: Number(row.defId), slot: r.slot }
      : { ok: false, reason: r.reason };
  }
  // 老语义（m=0）：按槽位移除/丢弃，保留给旧客户端/测试
  if (code === 2) {
    const row = (player.bag || [])[slot];
    if (row && items.removeItem(player, row.uid, Number(row.count) || 1)) {
      items.syncPlayerRows(player);
      return { ok: true, kind: 'item_drop', defId: row.defId };
    }
    return { ok: false, reason: 'not_found' };
  }
  if (code === 9) {
    const row = rowAt(slot, defId);
    if (!row) return { ok: false, reason: 'not_found' };
    if (amount > 0) items.addItem(player, row.defId, amount);
    else if (amount < 0 && !items.removeItem(player, row.uid, -amount)) return { ok: false, reason: 'not_enough_items' };
    items.syncPlayerRows(player);
    return { ok: true, kind: 'item_count', defId: row.defId, count: Number(row.count) || 0 };
  }
  return null;
}

/**
 * r=91 模式 0 的条目（ah：a/c/b/e/f/g/h）。
 * 只放活动：客户端 cq 窗口标题就是 Activity（game-strings 823/840/841），
 * 任务走 NPC/r107，混进来会把 e（进度数）误当成进入目标 id。
 */
export function r91Rows(player = {}, now = Date.now()) {
  return listForPlayer(player, now)
    .filter(a => a.open)
    .map(a => {
      // 「Enter event map」(cq.java:151) 把 (f,g) 当成 ce type4 的 e/f、e 当成 m
      // 发给服务端（bi.java:16714）→ 服务端按「地图 + 格坐标」处理。
      // 所以 e 必须是**目标地图 id**，f/g 是进入点格坐标；内容没配就发 0，
      // 客户端 `ah.e > 0` 为假时不会显示「进入活动地图」。
      const enterMap = Number(a.enterMap ?? a.mapId ?? a.targetMap ?? a.activityMap ?? 0) || 0;
      const gx = Math.max(0, Math.min(255, Number(a.enterX ?? a.entryX ?? 0) || 0));
      const gy = Math.max(0, Math.min(255, Number(a.enterY ?? a.entryY ?? 0) || 0));
      return {
        a: Number(a.id) & 0x7fff,
        c: a.title || a.name || '',
        b: a.date || (a.state === 'claimed' ? '已完成' : a.state === 'started' ? '进行中' : '可参加'),
        e: enterMap,
        f: gx,
        g: gy,
        h: Number(a.minLevel ?? 1),
        d: a.details || a.desc || '',
        k: a.details || a.desc || '',
      };
    });
}

export function detailOf(id) {
  const q = quests.questDef(id);
  if (q) {
    return {
      a: Number(q.id) & 0x7fff,
      d: q.desc || q.name || '',
      k: q.reward ? `经验${q.reward.exp ?? 0} 金币${q.reward.gold ?? 0}` : '',
      entries: (q.targetDefIds || []).map((defId, i) => ({ i: i + 1, j: String(defId) })),
    };
  }
  const a = activityDef(id);
  if (!a) return null;
  // op=2 的 (i,j) 选项列表：客户端 cq 窗口 164 的「投票/报名」按钮
  // （bi.java:6774 `a(ah)`：stringArray[0]=av.d(961) 取消(-1)，其余=选项标签）。
  const options = Array.isArray(a.options) ? a.options : [];
  return {
    a: Number(a.id) & 0x7fff,
    d: a.desc || a.name || '',
    k: a.details || '',
    entries: options.map((o, i) => ({ i: Number(o.id ?? i + 1) || 0, j: String(o.label ?? o.name ?? '') })),
  };
}

/**
 * r=91 op=3：提交活动选项（客户端「Vote」按钮，bi.java:1335-1345 / f(s,int)）。
 * 请求带 `&arg=<选项 id>`；arg<=0 来自列表第一项 av.d(961)（取消）。
 * 服务端只记录选择（st.vote），并回一条消息由客户端弹框显示。
 */
export function submitOption(player, id, arg) {
  const n = Number(id) || 0;
  const def = activityDef(n);
  if (!def) return { ok: false, reason: 'unknown_activity' };
  const pick = Number(arg) || 0;
  const st = box(player)[String(def.id)] || (box(player)[String(def.id)] = { state: 'available' });
  if (pick <= 0) {
    delete st.vote;
    delete st.votedAt;
    return { ok: true, cancelled: true, message: '已取消选择' };
  }
  const options = Array.isArray(def.options) ? def.options : [];
  const opt = options.find((o, i) => Number(o.id ?? i + 1) === pick);
  if (options.length && !opt) return { ok: false, reason: 'unknown_option' };
  st.vote = pick;
  st.votedAt = Date.now();
  return { ok: true, vote: pick, message: `已选择：${opt ? (opt.label ?? opt.name ?? pick) : pick}` };
}
