// 剩余 x 命令：雇佣兵购买/回收、家园仓库存取、回收商店、幸福窝登记、王位转让。
//
// 客户端证据：
//   xbuysoldier      bi.java:11634（窗口 bg「Hire」）
//   xrecyclesoldier  bi.java:9527（窗口 bg「Rent」）
//   xhomestore_put   bi.java:15467（窗口 219 家园仓库）
//   xhomestore_get   bi.java:15485（uid = bu.af，来自 r=49）
//   xrecycle         bi.java:15594（ai.M==53 回收商店）
//   xhome_register   bi.java:9394（婚礼菜单「Application happy nest」）
//   xthrone          bi.java:2583（窗口 97，密码 123 后转让王位）
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleMercenary, handleHomeWarehouse } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as items from '../src/items.js';
import * as mercenary from '../src/mercenary.js';
import * as social from '../src/social.js';
import { grantGold, goldOf, moneyOf } from '../src/economy.js';
import { homeOf, warehouseRows, takeFromWarehouse } from '../src/home.js';

function newPlayer(tag = 'xrem') {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `余${t.slice(-6)}`, {}).player;
}
const deps = () => ({
  resolvePlayer: id => accounts.findPlayer(String(id)),
  players: accounts.state.players || [],
});

function checkListHead(buf, type) {
  assert.equal(buf[0], 45, `r=45 type=${type}`);
  assert.equal(buf.readInt16BE(1), 0);
  return buf[4];
}

test('r=45 type=3 系统佣兵 → xbuysoldier 扣金币并加入佣兵', () => {
  const p = newPlayer('sys');
  grantGold(p, 5000, { reason: 'test' });
  const head = handleMercenary({ r: '45', type: '3', pid: String(p.id) });
  assert.equal(checkListHead(head, 3), mercenary.SYSTEM_MERCS.length, '系统佣兵列表非空');
  const row = mercenary.listSystem().find(x => x.ba >= mercenary.SYSTEM_MERC_BASE);
  assert.ok(row, 'ba >= 900000');

  const r = dispatchXCommand(p, `xbuysoldier ${row.ba}`, deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.system, true);
  assert.equal(r.cost, 600, '见习剑士 600 金');
  assert.equal(p.mercenaries.length, 1);
  assert.equal(p.mercenaries[0].sid, `sys:${row.ba}`);
});

test('r=45 type=2 市场佣兵 → xbuysoldier 租用其他玩家', () => {
  const me = newPlayer('market-me');
  const target = newPlayer('market-target');
  target.level = 6;
  grantGold(me, 2000, { reason: 'test' });
  checkListHead(handleMercenary({ r: '45', type: '2', pid: String(me.id) }), 2);
  const row = mercenary.listMarket(me, accounts.state.players, 500).find(x => x.ba === Number(target.id));
  assert.ok(row, '市场列表包含目标玩家');
  const r = dispatchXCommand(me, `xbuysoldier ${row.ba}`, deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.sid, String(target.id));
  assert.equal(me.mercenaries[0].sid, String(target.id));
});

test('r=45 type=4 回收列表 → xrecyclesoldier 退 50% 租金', () => {
  const p = newPlayer('recycle');
  p.mercenaries = [{
    sid: '777', eid: 1000777, name: '旧佣兵', level: 4,
    hp: 100, maxHp: 100, mp: 10, maxMp: 10,
    rent: 1000, skills: [], expiresAt: Date.now() + 3600_000,
  }];
  grantGold(p, 100, { reason: 'test' });
  checkListHead(handleMercenary({ r: '45', type: '4', pid: String(p.id) }), 4);
  assert.ok(mercenary.listRecycle(p).some(x => x.ba === 777), '回收列表回传 ba=777');
  const r = dispatchXCommand(p, 'xrecyclesoldier 777', deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.refund, 500);
  assert.equal(goldOf(p), 600);
  assert.equal(p.mercenaries.length, 0);
});

test('家园仓库：r=49 空表 → xhomestore_put → r=49 有行 → xhomestore_get', () => {
  const p = newPlayer('wh');
  items.addItem(p, 20001, 2);
  homeOf(p);
  const cap = 20 + (p.home.warehouseLevel - 1) * 10;
  const empty = handleHomeWarehouse({ r: '49', pid: String(p.id) });
  assert.equal(empty[0], 49);
  assert.equal(empty.readInt16BE(1), 0, 'status 位置是条数');
  assert.equal(empty.readInt32BE(7), cap, '容量');

  const put = dispatchXCommand(p, 'xhomestore_put 20 20001', deps()).result;
  assert.equal(put.ok, true, JSON.stringify(put));
  assert.equal(put.count, 2);
  assert.equal(items.findInBagByDefId(p, 20001), null, '背包已清空');

  const list = handleHomeWarehouse({ r: '49', pid: String(p.id) });
  assert.equal(list.readInt16BE(1), 1, '仓库 1 条');
  const uidNum = list.readInt32BE(11);
  assert.equal(uidNum, 1, '家园仓库 uid 从 1 开始');

  const got = dispatchXCommand(p, `xhomestore_get ${uidNum}`, deps()).result;
  assert.equal(got.ok, true, JSON.stringify(got));
  assert.equal(items.findInBagByDefId(p, 20001).count, 2);
  assert.equal(handleHomeWarehouse({ r: '49', pid: String(p.id) }).readInt16BE(1), 0);
});

test('xrecycle：回收商店按 50% 价格卖物品', () => {
  const p = newPlayer('recycle-item');
  grantGold(p, 0, { reason: 'test' });
  items.addItem(p, 20001, 1);
  const beforeGold = goldOf(p);
  const beforeCopper = moneyOf(p).copper;
  const r = dispatchXCommand(p, 'xrecycle 20001 1', deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.ok(r.total >= 1, '有回收价');
  // 客户端回收同样按 bu.B 加铜币（bi.java:15642）
  assert.equal(moneyOf(p).copper, beforeCopper + r.total);
  assert.equal(goldOf(p), beforeGold, '金币不变');
  assert.equal(items.findInBagByDefId(p, 20001), null);
});

test('xhome_register：登记幸福窝；重复登记返回 already_registered', () => {
  const p = newPlayer('home-reg');
  const r1 = dispatchXCommand(p, `xhome_register ${p.id}`, deps()).result;
  assert.equal(r1.ok, true, JSON.stringify(r1));
  assert.equal(p.home.registered, true);
  const r2 = dispatchXCommand(p, `xhome_register ${p.id}`, deps()).result;
  assert.equal(r2.reason, 'already_registered');
});

test('xthrone：国王把王位转让给同国成员', () => {
  const king = newPlayer('king');
  const heir = newPlayer('heir');
  const created = social.createNation(king, `王位${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(social.joinNation(heir, created.nation.id).ok, true);

  const r = dispatchXCommand(king, `xthrone ${heir.id}`, deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.leaderPid, String(heir.id));
  assert.equal(String(created.nation.leaderPid), String(heir.id));
  assert.equal(social.nationRankCode(heir), 4, '新国王官阶 4');
  const denied = dispatchXCommand(king, `xthrone ${king.id}`, deps()).result;
  assert.equal(denied.reason, 'not_leader');
});
test('r=49 老存档仓库行没有 uidNum：backfill 成唯一正整数并可取回第二条', () => {
  const p = newPlayer('whold');
  homeOf(p);
  p.home.warehouse = [
    { uid: 'wh_old_1', defId: 20001, count: 1 },
    { uid: 'wh_old_2', defId: 20002, count: 1 },
  ];
  p.home.warehouseSeq = 0;
  const rows = warehouseRows(p);
  assert.deepEqual(rows.map(r => r.uidNum), [1, 2], '重复的 uid=0 被 backfill');
  const got = takeFromWarehouse(p, 2);
  assert.equal(got.ok, true, JSON.stringify(got));
  assert.equal(got.defId, 20002, '取回的是第二条而不是第一条');
  assert.equal(p.home.warehouse.length, 1);
});
