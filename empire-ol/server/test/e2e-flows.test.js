// 端到端串联回归：国战宣战→自动结算、农场偷菜、竞技场结算、公会捐献/科技/仓库。
//
// 这些流程此前只有单点测试；这里按客户端真实命令链串起来，防止
// 「单测都过、串起来就断」这类回归。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor, handleBattleStart, handleBattleEnd, handleMove } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as social from '../src/social.js';
import * as items from '../src/items.js';
import * as economy from '../src/economy.js';
import { world } from '../src/world.js';

let seq = 0;
function mk(tag, patch = {}) {
  const t = `${tag}-${Date.now()}-${(seq += 1)}`;
  const made = accounts.createPlayer(`uid-${t}`, `联${t.slice(-8)}`, {});
  assert.equal(made.ok, true, made.error);
  playerFor(made.player.id, world.getMap(1));
  Object.assign(made.player, patch);
  accounts.updatePlayer(made.player.id, patch);
  return accounts.findPlayer(made.player.id);
}
const deps = () => ({ resolvePlayer: id => accounts.findPlayer(String(id)), players: accounts.state.players || [] });

const utf16beHex = (text) => Buffer.from(String(text), 'utf16le').swap16().toString('hex');
function farmEnterHex(pid, ownerPid) {
  const m = (0x20000000 | Number(ownerPid)) >>> 0;
  const b = Buffer.alloc(12);
  b.writeInt32BE(Number(pid), 0);
  b[4] = 4;                       // ce type4
  b.writeUInt32BE(m, 5);
  b[9] = 10; b[10] = 10; b[11] = 0;
  return b.toString('hex');
}


test('国战：宣战 → 时间推进自动结算（国力判胜；未付储备 → 5% 战利品）', () => {
  const a = mk('war-a', { gold: 5000 });
  const b = mk('war-b', { gold: 5000 });
  const na = social.createNation(a, `战争甲${seq}`).nation;
  const nb = social.createNation(b, `战争乙${seq}`).nation;
  assert.equal(social.contribute(a, 'money1', 1000).ok, true);
  assert.equal(social.contribute(b, 'money1', 500).ok, true);

  const now = Date.now();
  const dec = social.declareWar(a, nb.id, 0, { now });
  assert.equal(dec.ok, true, JSON.stringify(dec));
  const id = dec.war.id;

  // 24h 备战 + 1h 战斗后再推进：按国力自动结算
  const after = now + social.WAR_PREP_MS + social.WAR_BATTLE_MS + 1000;
  const wars = social.warList({ now: after });
  const war = wars.find(w => w.id === id);
  assert.equal(war.state, 'settled');
  assert.equal(war.winnerNationId, na.id, '国库 1000 > 500，攻方胜');
  assert.equal(war.report.spoils, 25, '守方未付储备 → 抢 5% 国库（500×5%）');
  assert.equal(war.report.payout, 25);
  assert.equal(war.report.defenderPaid, false);
  assert.ok(war.report.captured, '胜方夺取据点');
  assert.equal(social.nationPower(social.listNations().find(n => n.id === na.id)), 1000 + 25 + 100);
});

test('农场：作物成熟 → 参观他人农场 → 偷菜成功（建筑转 idle，窃贼得产物）', () => {
  const owner = mk('steal-o');
  const thief = mk('steal-t');
  const created = dispatchXCommand(owner, 'xfarmcreate 5', deps());
  assert.equal(created.result.ok, true);
  const prod = dispatchXCommand(owner, 'xfarmproduce 0 1', deps());
  assert.equal(prod.result.ok, true);
  // 快进成熟（真实服按 30s 计时；测试直接把 endAt 提前）
  owner.farm.buildings[0].endAt = Date.now() - 1000;
  const before = Number(items.findInBagByDefId(thief, 20002)?.count || 0);
  // 进农场（ce type4 记录 farmVisitOwner）→ xfarmsteal <slot>
  thief.farmVisitOwner = Number(owner.id);
  const stolen = dispatchXCommand(thief, 'xfarmsteal 0', deps());
  assert.equal(stolen.result.ok, true, JSON.stringify(stolen.result));
  assert.equal(stolen.result.defId, 20002);
  assert.equal(owner.farm.buildings[0].state, 'idle');
  assert.equal(Number(items.findInBagByDefId(thief, 20002)?.count || 0), before + 1);

  // 没进过农场不能偷
  const other = mk('steal-x');
  const denied = dispatchXCommand(other, 'xfarmsteal 0', deps());
  assert.equal(denied.result.ok, false);
  assert.equal(denied.result.reason, 'no_farm_visit');
});

test('农场守卫：xfarmguarder 雇守卫 → ce type4 进农场 → 偷菜先被击退、击败后偷到', () => {
  const owner = mk('guard-o');
  const thief = mk('guard-t', { level: 2 });
  assert.equal(dispatchXCommand(owner, 'xfarmcreate 5', deps()).result.ok, true);
  owner.farm.points = 1200;
  const hired = dispatchXCommand(owner, 'xfarmguarder 1', deps()).result;
  assert.equal(hired.ok, true, JSON.stringify(hired));
  assert.equal(owner.farm.points, 200, '扣 1000 农场点');
  assert.equal(owner.farm.guard.hp, 40);

  const prod = dispatchXCommand(owner, 'xfarmproduce 0 1', deps()).result;
  assert.equal(prod.ok, true);
  owner.farm.buildings[0].endAt = Date.now() - 1000;      // 快进成熟

  // 客户端真实入口：ce type4 进农场（记录 farmVisitOwner）
  handleMove({ pid: String(thief.id), map: '1', d: farmEnterHex(thief.id, owner.id) });
  assert.equal(thief.farmVisitOwner, Number(owner.id));

  // 2 级小偷 20 伤害 < 守卫 40 HP → 被击退，作物还在
  handleMove({ pid: String(thief.id), map: '1', msg: utf16beHex('xfarmsteal 0') });
  assert.equal(owner.farm.guard.hp, 20, '守卫留残血');
  assert.equal(owner.farm.buildings[0].state, 'growing');

  // 4 级小偷 40 伤害 → 击败守卫并偷到
  thief.level = 4;
  handleMove({ pid: String(thief.id), map: '1', msg: utf16beHex('xfarmsteal 0') });
  assert.equal(owner.farm.guard, null, '守卫被击败');
  assert.equal(owner.farm.buildings[0].state, 'idle');
  assert.ok(items.findInBagByDefId(thief, 20002), '偷到凝神丹');
});

test('竞技场：双方报名配对 → r=35 开战 → r=33 结算，双方积分落库', () => {
  const a = mk('arena-a', { level: 12, arenaPoints: 0 });
  const b = mk('arena-b', { level: 12, arenaPoints: 0 });
  const q1 = dispatchXCommand(a, 'xapplymatch 1', deps());
  assert.equal(q1.result.matched, false, '第一人排队');
  const q2 = dispatchXCommand(b, 'xapplymatch 1', deps());
  assert.equal(q2.result.matched, true, '第二人配对成功');
  assert.equal(String(q2.result.opponent.pid), String(a.id));

  const opened = handleBattleStart({ pid: String(a.id), map: '1', tid: String(b.id) });
  assert.equal(opened[0], 35);
  const bid = opened.readInt32BE(3);
  assert.ok(bid > 0);
  const ended = handleBattleEnd({ pid: String(a.id), map: '1', bs: '2', bid: String(bid) });
  assert.equal(ended[0], 33);
  assert.equal(ended.readInt16BE(1), 1);

  const pa = Number(accounts.findPlayer(a.id).arenaPoints) || 0;
  const pb = Number(accounts.findPlayer(b.id).arenaPoints) || 0;
  assert.equal(pa + pb, 12, `胜 +10 / 负 +2（实际 ${pa}/${pb}）`);
  assert.ok(pa > 0 && pb > 0);
});

test('公会：创建 → 加入 → 捐献 → 科技 → 仓库存取', () => {
  const leader = mk('guild-l', { gold: 5000 });
  const member = mk('guild-m');
  const g = social.createGuild(leader, `端到端公会${seq}`).guild;
  assert.equal(social.joinGuild(member, g.id).ok, true);
  assert.deepEqual(social.guildOf(member).members.map(String).sort(), [String(leader.id), String(member.id)].sort());

  const d = social.donate(leader, 600);
  assert.equal(d.ok, true, JSON.stringify(d));
  const r = social.researchTech(leader, 'attack', 1);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(social.guildOf(leader).tech.attack, 1);
  assert.ok(social.guildTechBonus(social.guildOf(leader), 'attack') > 0);

  items.addItem(leader, 20001, 2);
  const dep = social.warehouseDeposit(leader, 20001, 1);
  assert.equal(dep.ok, true, JSON.stringify(dep));
  assert.equal(social.guildOf(leader).warehouse[20001], 1);
  const wd = social.warehouseWithdraw(leader, 20001, 1);
  assert.equal(wd.ok, true, JSON.stringify(wd));
  assert.equal(Number(items.findInBagByDefId(leader, 20001)?.count || 0) >= 2, true);
});