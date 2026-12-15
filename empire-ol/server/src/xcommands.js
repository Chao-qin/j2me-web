// 客户端 `&cmd=` / `&msg=` 命令通道。
//
// 原始 J2ME 端大量按钮不是 r= 请求，而是把一行文本塞进 r=15/r=12 的 `&cmd=`：
//   ai.f(string) → ai.a(false, 8, null, string, ...) → `&cmd=<URLEncoder>`
//   （decompiled/ai.java:6098-6125）
// 命令名来自 t4 字符串表（如 357 xrelationadd friend、364 xcountrycreate、
// 365 xcountrymodify taxRate、747 xnewmail），以及客户端写死的 x* 字面量
// （xachievereward / xapplymatch / xread_mail / xjoinworldwar / xsettitle ...）。
//
// 旧实现只把 cmd 写进 lastMove 日志，服务端等于没有反应。这里建立路由表。
import * as social from './social.js';
import * as mailbox from './mail.js';
import * as arena from './arena.js';
import * as contests from './contests.js';
import * as quests from './quests.js';
import * as activities from './activities.js';
import * as pets from './pets.js';
import * as wedding from './wedding.js';
import * as economy from './economy.js';
import * as team from './team.js';
import * as farm from './farm.js';
import * as items from './items.js';
import * as achievements from './achievements.js';
import * as mercenary from './mercenary.js';
import * as shop from './shop.js';
import { homeOf, SPA_ITEMS, claimSpaItem, putToWarehouse, takeFromWarehouse, registerHome } from './home.js';
import * as push from './push.js';
import { liveops } from './liveopsStore.js';

/** URL 解码：客户端用 URLEncoder，空格会变成 '+'。 */
export function decodeCmdText(raw) {
  const text = String(raw ?? '');
  if (!text) return '';
  const plus = text.replace(/\+/g, ' ');
  try {
    return decodeURIComponent(plus).trim();
  } catch {
    return plus.trim();
  }
}

/** "xcountrymodify taxRate 0.1" → { name:'xcountrymodify', args:['taxRate','0.1'] } */
export function parseXCommand(raw) {
  const text = decodeCmdText(raw);
  if (!text) return null;
  const [name, ...args] = text.split(/\s+/);
  if (!/^x[a-z_]/i.test(name)) return null;
  return { name: name.toLowerCase(), args, text };
}

function num(v) {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : 0;
}

function nationOf(player) {
  return social.nationOf ? social.nationOf(player) : null;
}

function callIf(fn, ...args) {
  if (typeof fn !== 'function') return { ok: false, reason: 'unsupported' };
  try {
    return fn(...args);
  } catch (e) {
    return { ok: false, reason: 'error', error: String(e?.message || e) };
  }
}

/**
 * 执行一条 x* 命令。
 * @param {object} player 已解析的玩家对象（playerFor 的结果）
 * @param {string} raw    r15/r12 的 cmd 原文
 * @param {object} deps   { resolvePlayer(pid), enterMap(pid,mapId), renamePet, bindEmail }
 * @returns {{handled:boolean,name:string,args:string[],result:object}}
 */
export function dispatchXCommand(player, raw, deps = {}) {
  const parsed = parseXCommand(raw);
  if (!parsed) return { handled: false, name: '', args: [], result: { ok: false, reason: 'not_x_command' } };
  const { name, args, text } = parsed;
  if (!player) return { handled: true, name, args, result: { ok: false, reason: 'player_missing' } };

  let result = { ok: false, reason: 'unknown_command' };

  switch (name) {
    // ── 队伍：客户端聊天/菜单命令（xteam invite|accept|leave|list）──
    // 原客户端邀请走 ce type37、接受走 ce type4（见 team.js）；
    // 这里额外提供一条聊天可见通道，便于客户端里直接操作/排查。
    case 'xteam': {
      const sub = String(args[0] ?? '').toLowerCase();
      const players = Array.isArray(deps.players) ? deps.players : [];
      const findTarget = (v) => {
        if (!v) return null;
        const n = num(v);
        if (n) return (deps.resolvePlayer && deps.resolvePlayer(n)) || players.find(p => Number(p.id) === n) || null;
        return players.find(p => String(p.name ?? '') === String(v)) || null;
      };
      if (sub === 'invite') {
        const target = findTarget(args[1]);
        if (!target) { result = { ok: false, reason: 'target_missing' }; break; }
        result = team.invite(player, target.id, { players });
        if (result.ok) {
          result.target = { id: Number(target.id), name: target.name ?? '' };
          try { push.notify(target.id, `${player.name ?? '玩家'} 邀请你组队，聊天输入 xteam accept 接受`, { name: '队伍' }); } catch { /* ignore */ }
        }
      } else if (sub === 'accept') {
        const explicit = num(args[1]);
        const pending = team.pendingFor(player.id);
        const inviter = explicit || (pending[0]?.fromPid ?? 0);
        result = team.accept(player, inviter, { players });
        if (result.ok) {
          for (const p of result.changed) deps.persistTeam?.(p);
          try { push.notify(player.id, '你已加入队伍', { name: '队伍' }); } catch { /* ignore */ }
          const leader = deps.resolvePlayer?.(result.leader);
          if (leader) { try { push.notify(leader.id, `${player.name ?? '玩家'} 已加入队伍`, { name: '队伍' }); } catch { /* ignore */ } }
        }
        result.inviter = inviter;
      } else if (sub === 'leave') {
        result = team.leave(player, { players });
        if (result.ok) for (const p of result.changed) deps.persistTeam?.(p);
      } else if (sub === 'list') {
        const leader = team.leaderOf(player);
        result = {
          ok: true,
          leader,
          members: leader ? team.membersOf(players, leader).map(p => ({ id: Number(p.id), name: p.name ?? '' })) : [],
          pending: team.pendingFor(player.id).map(v => ({ fromPid: v.fromPid })),
        };
      } else {
        result = { ok: false, reason: 'usage', usage: 'xteam invite <pid|name> | accept [pid] | leave | list' };
      }
      break;
    }

    // ── 三币种兑换：360/361/362（bi.java:18908-18912，窗口 66/67/68）
    //    客户端只发金额，汇率由服务端决定（见 economy.EXCHANGE_RATES），
    //    结果通过 xalter_money1/2/3 增量回推（bi.java:19506-19525）。
    case 'xexchangemoney1to2':
    case 'xexchangemoney1to3':
    case 'xexchangemoney2to3': {
      const kind = name.slice('xexchangemoney'.length);
      result = economy.exchange(player, kind, num(args[0]));
      break;
    }
    // ── 好友/关系：357 xrelationadd friend <pid> / 358 enemy / 359 xrelationdel <pid>
    case 'xrelationadd': {
      // ★ 客户端唯一构造是 `xrelationadd friendID <pid>`（bi.java:2930），
      //   不是 `friend`。手工命令仍可能写 friend/enemy，统一去掉末尾 "ID" 再比较。
      const rawKind = String(args[0] || 'friend').toLowerCase();
      const kind = rawKind.endsWith('id') ? rawKind.slice(0, -2) : rawKind;
      const target = deps.resolvePlayer ? deps.resolvePlayer(num(args[1] ?? args[0])) : null;
      if (!target) { result = { ok: false, reason: 'target_missing' }; break; }
      result = kind === 'friend'
        ? social.requestFriend(player, target)
        : kind === 'enemy'
          ? social.addEnemy(player, target.id)
          : { ok: false, reason: 'unsupported_relation', kind };
      break;
    }
    case 'xrelationdel': {
      const targetPid = num(args[0] ?? args[1]);
      result = social.removeRelation(player, targetPid);
      break;
    }

    // ── 国家：364/365/367/368/369/370/355/356/353/354
    case 'xcountrycreate':
      result = social.createNation(player, args.join(' ') || `国家${Date.now()}`);
      break;
    case 'xcountryjoin':
      result = social.joinNation(player, num(args[0]));
      break;
    case 'xcountryleave':
      result = social.leaveNation(player);
      break;
    case 'xcountryaccept': {
      const n = nationOf(player);
      if (!n) { result = { ok: false, reason: 'not_in_nation' }; break; }
      const targetId = num(args[0]);
      const target = deps.resolvePlayer ? deps.resolvePlayer(targetId) : null;
      result = social.approveNation(player, n.id, targetId, { targetPlayer: target });
      break;
    }
    case 'xcountrykick':
    case 'xk': {
      // `xk <pid>` 是 xcountrykick 的短别名（客户端菜单 av.d(356) 发的是长名）。
      const targetId = num(args[0]);
      const target = deps.resolvePlayer ? deps.resolvePlayer(targetId) : null;
      result = social.kickNationMember(player, targetId, { targetPlayer: target });
      break;
    }
    case 'xcountryacceptinvite':
    case 'xi': {
      // bi.java:5401：参数是邀请者 pid。
      // ★ 客户端「请求列表」窗口是死代码，玩家实际要在聊天框里手打命令，
      //   所以给一个短别名 `xi <邀请者pid>`（手机键盘输入长命令太痛苦）。
      result = social.acceptNationInvite(player, num(args[0]));
      break;
    }
    case 'xcountryinvite': {
      // 服务端主动邀请（客户端 UI 走 ce type41，见 handlers）
      result = social.inviteNation(player, num(args[0]));
      break;
    }
    case 'xcountrydismiss':
      result = callIf(social.dismissNation, player, deps.players || []);
      break;
    case 'xcountrymodify': {
      const what = String(args[0] || '').toLowerCase();
      if (what === 'taxrate') result = social.setNationTax(player, Number(args[1]) || 0);
      else if (what === 'msg') result = social.setNationMessage(player, args.slice(1).join(' '));
      else if (what === 'enterfee') result = social.setNationEnterFee(player, num(args[1]));
      else result = { ok: false, reason: 'unsupported_modify', what };
      break;
    }
    case 'xcountryupgraderank':
      result = callIf(social.appointOfficer, player, num(args[0]), args[1] || 'officer');
      break;
    case 'xcountrydegraderank':
      result = callIf(social.removeOfficer, player, num(args[0]));
      break;
    case 'xcountrybuild': {
      // 客户端：xcountrybuild <槽位> <建筑类型> [true]（bi.java:12681/18223）
      const slot = num(args[0]);
      const type = num(args[1]);
      result = social.buildNationBuilding(player, type, 1, { slot });
      break;
    }
    case 'xcountryupgrade':
      // 客户端：xcountryupgrade <槽位> [true]（bi.java:12709/18327）
      result = social.upgradeNationBuilding(player, num(args[0]), { slot: num(args[0]) });
      break;
    case 'xcountrybuilingremove':
      // 客户端：xcountrybuilingremove <槽位>（bi.java:1382）
      result = social.removeNationBuilding(player, num(args[0]), { slot: num(args[0]) });
      break;
    case 'xopencountry':
      result = { ok: true, nation: nationOf(player) ? social.listNations().find(x => x.id === nationOf(player).id) : null };
      break;

    // ── 公会/捐献
    case 'xcontribute': {
      // 客户端国家菜单：`xcontribute <money1|money2|money3|wood|rock|iron> <数量>`
      // （bi.java:13357，av.Z @ av.java:1635）→ 国家贡献 + 国库资源。
      // 旧实现把 args[0] 当金额转给公会捐献，资源名 → 0 → 永远 bad_amount。
      const kind = String(args[0] || '');
      if (/^money[123]$|^(wood|rock|iron)$/.test(kind)) {
        result = social.contribute(player, kind, num(args[1]));
      } else {
        // 兼容旧脚本：`xcontribute <金币数>` 仍是公会捐献。
        const amount = num(args[0]);
        result = callIf(social.donate, player, amount) || { ok: false, reason: 'unsupported' };
      }
      break;
    }
    case 'xguildcreate':
      result = social.createGuild(player, args.join(' ') || `公会${Date.now()}`);
      break;
    case 'xguildjoin':
      result = social.joinGuild(player, num(args[0]));
      break;
    case 'xguildleave':
      result = social.leaveGuild(player);
      break;

    // ── 货币兑换（360/361/362）：三币种尚未落地，明确回失败
    case 'xexchangemoney1to2':
    case 'xexchangemoney1to3':
    case 'xexchangemoney2to3':
      result = callIf(economy.exchange, player, name, num(args[0]));
      if (!result.ok && result.reason === 'unsupported') result = { ok: false, reason: 'unsupported_currency', name };
      break;

    // ── 邮件
    case 'xread_mail': {
      // bi.java:9957：邮件窗 s==0 时发 `xread_mail <id>`，原服在读取时一并发附件。
      // 客户端拿到的是协议里的 i32 id（toProtocolRow 的稳定数字），不是内部
      // `mail_xxx` 字符串 id，所以这里两种都要能解析。
      const raw = String(args[0] ?? '');
      let mail = mailbox.read(player, raw);
      if (!mail) {
        const n = Number.parseInt(raw, 10) || 0;
        mail = mailbox.list(player).find(m => {
          const row = mailbox.toProtocolRow(m);
          return Number(row.a) === n;
        }) || null;
      }
      const claim = mail ? mailbox.claim(player, mail.id) : { ok: false, reason: 'not_found' };
      result = { ok: !!mail, claimed: !!claim.ok, gold: claim.gold ?? 0, items: claim.items ?? [] };
      break;
    }
    case 'xnewmail':
      result = { ok: true, unread: mailbox.list(player).filter(m => !m.claimedAt && !m.readAt).length };
      break;

    // ── 结婚/婚礼/祝福（PROTOCOL §32）────────────────────────────
    case 'xhome_bless':
      result = wedding.bless(player.id, num(args[0]));
      break;
    case 'xwedding_apply':
      result = wedding.apply(player, { style: num(args[0]), slot: num(args[1]) });
      break;
    case 'xwedding_invite':
      result = wedding.invite(player.id, num(args[0]));
      break;
    case 'xwedding_ready':
      result = wedding.ready(player.id);
      break;
    case 'xwedding_start':
      result = wedding.start(player.id);
      break;
    case 'xwedding_vows':
      result = wedding.vows(player.id);
      break;
    case 'xwedding_candy':
      result = wedding.candy(player.id);
      break;
    case 'xwedding_restart':
      result = wedding.restart(player.id);
      break;

    // ── 宠物融合（r=44 预览 + xcombinepet 提交 + xdeletecombinepet 拆解）──
    case 'xcombinepet':
      // 参数是「槽位/宠物 id + bu.v() 融合值」，id 可能是数字串，不能先 parseInt。
      result = pets.combine(player, String(args[0] ?? ''), String(args[2] ?? ''), 1, {
        alt1: String(args[1] ?? ''), alt2: String(args[3] ?? ''),
      });
      break;
    case 'xdeletecombinepet':
      result = pets.removeFusion(player, String(args[0] ?? ''), num(args[1]));
      break;

    // ── 佣兵：租用/解雇（bi.java:11589/11572）──
    case 'xrentplayer': {
      const target = deps.resolvePlayer ? deps.resolvePlayer(num(args[0])) : null;
      result = mercenary.rent(player, target, args);
      break;
    }
    case 'xsoldierjoin': {
      result = mercenary.setActive(player, args[0], true);
      break;
    }
    case 'xsoldierkick': {
      result = mercenary.setActive(player, args[0], false);
      break;
    }
    case 'xremovesoldier': {
      result = mercenary.remove(player, args[0]);
      // 解雇后客户端要把 ai.h/实体表里的佣兵删掉（bi.java:19450）。
      if (result?.ok && result.eid) {
        try { push.setSoldierRemove(player.id, result.eid); } catch { /* ignore */ }
      }
      break;
    }

    // ── 成就/任务领奖：11829 `xachievereward <id> <level>`
    // ★ 成就 id 与任务 id 可能重叠，先按成就定义匹配（有 <level> 参数时更明确）。
    case 'xachievereward': {
      const id = num(args[0]);
      const level = args.length > 1 ? num(args[1]) : null;
      const ach = achievements.claim(player, id, level, { addItem: items.addItem });
      if (!ach.ok && ach.reason === 'unknown_achievement') {
        const q = quests.questDef(id);
        if (q) result = quests.claim(player, id);
        else if (activities.activityDef(id)) result = activities.claim(player, id);
        else result = { ok: false, reason: 'unknown_reward', id };
      } else {
        result = ach;
      }
      break;
    }

    // ── 背包/仓库整理（窗口「Finishing backpack」/「Organize the warehouse」）
    case 'xpackup': {
      const mode = num(args[0]) || 0;
      const key = mode === 1 ? 'warehouse'
        : (mode === 2 && Array.isArray(player.warehouse2) ? 'warehouse2' : 'bag');
      const list = Array.isArray(player[key]) ? player[key] : null;
      if (!list) { result = { ok: false, reason: 'no_container', container: key }; break; }
      const defIdOf = it => Number(it?.defId ?? it?.id ?? it?.l ?? 0) || 0;
      const typeOf = it => Number(it?.type ?? it?.i ?? 0) || 0;
      list.sort((a, b) => (typeOf(a) - typeOf(b)) || (defIdOf(a) - defIdOf(b)));
      result = { ok: true, container: key, count: list.length, message: '整理完成' };
      break;
    }

    // ── 雇佣兵恢复 HP/MP（窗口「Recover HP / MP」）
    case 'xrecoversoldier': {
      result = mercenary.recover(player, num(args[0]));
      // 窗口 e 的行与实体 bv 只认 xalter_recover_soldier（bi.java:11378 →
      // 19426）：不推的话回满的 HP/MP 要重开窗口才看得到。
      if (result?.ok && result.eid) {
        try { push.setSoldierRecover(player.id, result.eid, 100); } catch { /* ignore */ }
      }
      break;
    }

    // ── 兑换码（输入框菜单 9）
    case 'xcoupon': {
      const code = String(args.join(' ') || '').trim().toUpperCase();
      const table = liveops.state.coupons;
      const c = code && table && typeof table === 'object' ? table[code] : null;
      if (!c) { result = { ok: false, reason: 'invalid_code' }; break; }
      const now = Date.now();
      if (Number(c.expiresAt) > 0 && now > Number(c.expiresAt)) {
        result = { ok: false, reason: 'expired' };
        break;
      }
      const used = Number(c.uses) || 0;
      const maxUses = Number(c.maxUses) || 0;
      if (maxUses > 0 && used >= maxUses) { result = { ok: false, reason: 'used_up' }; break; }
      if (!player.redeemedCoupons || typeof player.redeemedCoupons !== 'object') player.redeemedCoupons = {};
      if (player.redeemedCoupons[code]) { result = { ok: false, reason: 'already_used' }; break; }
      player.redeemedCoupons[code] = now;
      c.uses = used + 1;
      const gold = Math.max(0, Math.trunc(Number(c.gold) || 0));
      if (gold) economy.grantGold(player, gold, { reason: 'coupon', ref: `coupon:${code}:${player.id}` });
      const got = [];
      for (const it of Array.isArray(c.items) ? c.items : []) {
        const defId = Number(it?.defId ?? it?.id) || 0;
        const count = Math.max(1, Math.trunc(Number(it?.count) || 1));
        if (!defId) continue;
        items.addItem(player, defId, count);
        got.push({ defId, count });
      }
      liveops.save();
      result = { ok: true, code, gold, items: got, message: '兑换成功' };
      break;
    }

    // ── 农场（最小闭环）：创建/拆除/生产/收获
    case 'xfarmcreate': {
      result = farm.create(player, num(args[0]) || 1);
      break;
    }
    case 'xfarmdelete': {
      result = farm.remove(player);
      break;
    }
    case 'xfarmproduce': {
      result = farm.produce(player, num(args[0]), { workers: num(args[1]) || 1 });
      break;
    }
    case 'xfarmharvest': {
      result = farm.harvest(player, num(args[0]));
      break;
    }
    case 'xfarmupgrade': {
      result = farm.upgrade(player, num(args[0]), num(args[1]) || 1);
      break;
    }
    case 'xfarmguarder': {
      result = farm.hireGuard(player, num(args[0]) || 1);
      break;
    }
    case 'xfarmsteal': {
      const ownerId = Number(player.farmVisitOwner || 0);
      const owner = ownerId ? deps.resolvePlayer?.(String(ownerId)) : null;
      result = owner
        ? farm.steal(player, owner, num(args[0]))
        : { ok: false, reason: 'no_farm_visit' };
      break;
    }

    // ── 家园/温泉（bi.java:9111/9082）
    case 'xhome_upgrade1':
    case 'xhome_upgrade2': {
      const h = homeOf(player);
      if (!h) { result = { ok: false, reason: 'no_player' }; break; }
      // 窗口 222 显示的「Development costs: Gold N」来自 r=51 的 f 字段，
      // 服务端必须同样扣费，否则客户端显示扣钱、实际白升一级。
      const level = name === 'xhome_upgrade1'
        ? Number(h.warehouseLevel || 1) : Number(h.spaLevel || 1);
      const cost = 1000 * Math.max(1, level);
      const paid = economy.spendGold(player, cost, { reason: name === 'xhome_upgrade1' ? 'home_warehouse' : 'home_spa' });
      if (!paid.ok) {
        result = { ok: false, reason: paid.reason || 'insufficient_gold', cost };
        break;
      }
      if (name === 'xhome_upgrade1') h.warehouseLevel = level + 1;
      else h.spaLevel = level + 1;
      result = {
        ok: true, cost, gold: paid.balance,
        warehouseLevel: h.warehouseLevel, spaLevel: h.spaLevel,
      };
      break;
    }
    case 'xhome_get_item': {
      result = claimSpaItem(player, num(args[0]), items.addItem);
      break;
    }
    // ── 家园仓库（窗口 219，bi.java:15467/15485）──
    //   xhomestore_put <slot> <defId> → 背包整叠入家园仓库
    //   xhomestore_get <uid>          → 从家园仓库取回背包
    case 'xhomestore_put': {
      result = putToWarehouse(player, num(args[0]), num(args[1]));
      break;
    }
    case 'xhomestore_get': {
      result = takeFromWarehouse(player, num(args[0]));
      break;
    }
    // ── 申请/登记幸福窝（婚礼菜单窗口 44，bi.java:9394）──
    case 'xhome_register': {
      result = registerHome(player);
      break;
    }
    // ── 回收商店（ai.M==53，bi.java:15594）──
    //   xrecycle <defId> <count>：按 50% 回收价卖给回收商店（不需要当前 map）
    case 'xrecycle': {
      const defId = num(args[0]);
      const count = Math.max(1, num(args[1]) || 1);
      result = shop.sell(player, null, { defId, count });
      break;
    }
    // ── 雇佣兵购买/回收（bg 窗口，bi.java:9521/9527）──
    case 'xbuysoldier': {
      result = mercenary.buy(player, num(args[0]), Array.isArray(deps.players) ? deps.players : []);
      break;
    }
    case 'xrecyclesoldier': {
      result = mercenary.recycle(player, num(args[0]));
      break;
    }
    // ── 王位转让（窗口 97，密码 123 后的 xthrone <bk>）──
    case 'xthrone': {
      const target = deps.resolvePlayer ? deps.resolvePlayer(num(args[0])) : null;
      result = social.transferThrone(player, target);
      break;
    }

    // ── 比武大会报名（窗口 200 → bi.java:11681 `xapplymatch <aq.a>`）
    // ★ 参数是**赛事 id**，不是玩家 id；旧实现当竞技场排队处理，导致
    //   报名费/奖项/截止时间全部丢失。只有在参数不是有效赛事时才回退旧排队。
    case 'xapplymatch': {
      const contestId = num(args[0]);
      const contest = contestId ? contests.get(contestId) : null;
      if (contest) {
        result = contests.apply(player, contestId);
        break;
      }
      arena.enqueue(player.id, Number(player.level ?? 1) || 1, Number(player.arenaPoints ?? 0) || 0);
      const match = arena.tryMatch(player.id);
      if (match && deps.onArenaMatch) deps.onArenaMatch(player, match);
      result = match
        ? { ok: true, matched: true, opponent: match.opponent }
        : { ok: true, matched: false, queued: arena.queued(player.id) };
      break;
    }
    case 'xjoinworldwar': {
      // 客户端 ad(127)「参战」确认框 → `xjoinworldwar <国家数字id> <争夺日期>`
      // （bi.java:1086 `p.a` + `p.a()`）。第二个参数是日期字符串，不是储备金。
      // 旧调用（/api 或测试）传金额时仍按储备金处理。
      const numId = num(args[0]);
      const arg2 = String(args[1] ?? '').trim();
      const reserve = /^\d+$/.test(arg2) && arg2.length <= 8 ? Number(arg2) : 0;
      const target = social.nationByNumId(numId);
      if (!target) {
        result = { ok: false, reason: 'target_not_found', nationNumId: numId };
        break;
      }
      result = social.declareWar(player, target.id, reserve);
      break;
    }

    // ── 其它按钮
    case 'xsettitle': {
      if (/^\d+$/.test(String(args[0] ?? ''))) {
        // 客户端称号窗：`xsettitle <称号id> <level>` / `xsettitle 0 0` 清空
        result = achievements.setTitle(player, num(args[0]));
      } else {
        player.title = args.join(' ').slice(0, 20);
        result = { ok: true, title: player.title };
      }
      // 称号只存在实体表 bx.bm 里：必须推 `xalter_title <pid> <称号|'x'>`
      // （bi.java:19456-19470），否则其他玩家要等重新同步实体才看到新称号。
      if (result?.ok) {
        try { deps.onTitleChange?.(player); } catch { /* 推送失败不影响设置 */ }
      }
      break;
    }
    case 'xenter':
      result = deps.enterMap ? deps.enterMap(player, num(args[0])) : { ok: false, reason: 'unsupported' };
      break;
    case 'xpetadopt': {
      // 调试/新手入口：`xpetadopt 9001` 领养并设为出战（客户端宠物窗 r=43 可见）
      const r = pets.adopt(player, num(args[0]) || 9001, args.slice(1).join(' '));
      if (r.ok && !player.activePetId) pets.setActive(player, r.pet.id);
      result = r.ok ? { ...r, activePetId: player.activePetId } : r;
      break;
    }
    case 'xpetlearn': {
      // 聊天框学习宠物技能：`xpetlearn <skillId>`（窗口 58 菜单数据未接，先用聊天入口）
      result = pets.learnSkill(player, num(args[0]));
      break;
    }
    case 'xpetforget': {
      const pet = pets.activeOf(player);
      const id = num(args[0]);
      if (!pet) { result = { ok: false, reason: 'no_active_pet' }; break; }
      const list = pets.skillsOf(pet).filter(x => Number(x.id) !== id);
      pet.skills = list;
      result = { ok: true, petId: pet.id, removed: id, skills: list };
      break;
    }
    case 'xpetname': {
      const pet = pets.activeOf(player);
      const petName = args.join(' ').slice(0, 16);
      if (!pet) { result = { ok: false, reason: 'no_active_pet' }; break; }
      pet.name = petName;
      result = { ok: true, petId: pet.id, name: petName };
      break;
    }
    case 'xbind_email':
      result = deps.bindEmail ? deps.bindEmail(player, args.join(' ')) : { ok: false, reason: 'unsupported' };
      break;
    case 'xinfo':
    case 'xfullupdate':
      result = { ok: true, player: player.id };
      break;
    case 'xreset':
    case 'xreset_country':
      result = { ok: false, reason: 'admin_only', name };
      break;
    default:
      result = { ok: false, reason: 'unknown_command', name };
  }

  return { handled: true, name, args, text, result };
}
