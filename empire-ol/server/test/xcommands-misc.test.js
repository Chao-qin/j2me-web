// 外围 x 命令：背包整理、雇佣兵恢复、兑换码。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import { liveops } from '../src/liveopsStore.js';
import { grantGold } from '../src/economy.js';
import * as items from '../src/items.js';
import * as push from '../src/push.js';

function newPlayer(tag = 'xcmd') {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `令${t.slice(-6)}`, {}).player;
}
const deps = () => ({ resolvePlayer: id => accounts.findPlayer(String(id)), players: accounts.state.players || [] });

test('xpackup：背包按类型/物品 id 排序并持久化', () => {
  const p = newPlayer('pack');
  p.bag = [
    { uid: 'a', defId: 20003, type: 27, count: 1 },
    { uid: 'b', defId: 10093, type: 12, count: 1 },
    { uid: 'c', defId: 513, type: 0, count: 2 },
  ];
  const r = dispatchXCommand(p, 'xpackup 0', deps()).result;
  assert.equal(r.ok, true);
  assert.deepEqual(p.bag.map(x => x.defId), [513, 10093, 20003], '按 type 再按 defId');
  assert.equal(accounts.findPlayer(p.id).bag[0].defId, 513, '同一对象已标记持久化');
});

test('xrecoversoldier：扣金币并拉满 HP/MP', () => {
  const p = newPlayer('recover');
  p.mercenaries = [{
    sid: '9101', eid: 1900001, name: '佣兵', level: 4,
    hp: 10, maxHp: 200, mp: 1, maxMp: 60,
    skills: [], active: true, expiresAt: Date.now() + 3600_000,
  }];
  grantGold(p, 1000, { reason: 'test' });
  const r = dispatchXCommand(p, 'xrecoversoldier 9101', deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.cost, 200, '4 级 ×50');
  assert.equal(r.hp, 200);
  assert.equal(r.mp, 60);
  assert.equal(r.gold, 800);
  // 客户端窗口行只认 xalter_recover_soldier <eid> <percent>（bi.java:19426）
  const rows = push.drain(String(p.id), 10);
  assert.ok(rows.some(x => x.text === 'xalter_recover_soldier 1900001 100'),
    `应推恢复指令：${rows.map(x => x.text).join(' | ')}`);
});

test('xcoupon：兑换金币+物品，一次性/已用尽/过期', () => {
  const p = newPlayer('coupon');
  if (!liveops.state.coupons) liveops.state.coupons = {};
  liveops.state.coupons.TESTX = { code: 'TESTX', gold: 100, items: [{ defId: 20001, count: 2 }], maxUses: 1, uses: 0, expiresAt: 0 };
  const before = p.gold ?? 0;
  const r = dispatchXCommand(p, 'xcoupon testx', deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.gold, 100);
  assert.equal(r.items[0].defId, 20001);
  assert.equal(items.findInBagByDefId(p, 20001).count >= 2, true);
  assert.ok(['already_used', 'used_up'].includes(dispatchXCommand(p, 'xcoupon TESTX', deps()).result.reason));
  assert.equal(dispatchXCommand(p, 'xcoupon NOPE', deps()).result.reason, 'invalid_code');

  // 用尽：另一个玩家也不能再用
  const q = newPlayer('coupon2');
  assert.equal(dispatchXCommand(q, 'xcoupon TESTX', deps()).result.reason, 'used_up');
  assert.equal(q.gold ?? 0, 0);
  // 过期
  liveops.state.coupons.OLD = { code: 'OLD', gold: 1, items: [], maxUses: 0, uses: 0, expiresAt: Date.now() - 1000 };
  assert.equal(dispatchXCommand(q, 'xcoupon OLD', deps()).result.reason, 'expired');
});
