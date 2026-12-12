import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor, handleMove, handleHeartbeat, handleInventory, handleSkillInfo } from '../src/handlers.js';
import { world } from '../src/world.js';
import { decodeCommandQueue } from '../src/commands.js';
import * as activities from '../src/activities.js';
import * as mailbox from '../src/mail.js';
import * as quests from '../src/quests.js';
import * as xcommands from '../src/xcommands.js';
import { parseXCommand } from '../src/xcommands.js';

const map = world.getMap(1);

function newPlayer(prefix) {
  const un = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 4)}`).player;
  accounts.updatePlayer(p.id, { gold: 100 });
  return { pid: String(p.id), player: playerFor(p.id, map) };
}

function queueHex(pid, type, bytes = []) {
  const head = Buffer.alloc(4);
  head.writeInt32BE(pid, 0);
  const rec = Buffer.alloc(8);
  rec[0] = type;
  for (let i = 0; i < 7; i++) rec[1 + i] = bytes[i] ?? 0;
  return Buffer.concat([head, rec]).toString('hex');
}

test('x 命令：URL 解码与参数拆分', () => {
  assert.deepEqual(parseXCommand('xcountrymodify+taxRate+0.1%0A'), {
    name: 'xcountrymodify', args: ['taxRate', '0.1'], text: 'xcountrymodify taxRate 0.1',
  });
  assert.equal(parseXCommand('hello world'), null);
});

test('x 命令：xread_mail 读取并领取附件', () => {
  const { player } = newPlayer('xmail');
  const m = mailbox.send(player, { title: '补偿', gold: 30, attachments: [{ defId: 20001, count: 2 }] });
  const before = Number(player.gold) || 0;
  const r = xcommands.dispatchXCommand(player, `xread_mail ${m.id}`, {});
  assert.equal(r.handled, true);
  assert.equal(r.result.ok, true);
  assert.equal(r.result.claimed, true);
  assert.equal(Number(player.gold), before + 30);
});

test('x 命令：xachievereward 领取活动奖励', () => {
  activities.setActivityDefs([]);
  const { player } = newPlayer('xact');
  const before = Number(player.gold) || 0;
  const r = xcommands.dispatchXCommand(player, 'xachievereward 10001 0', {});
  assert.equal(r.result.ok, true);
  assert.equal(activities.stateOf(player, 10001)?.state, 'claimed');
  assert.ok(Number(player.gold) > before);
});

test('x 命令：xsettitle / 未知命令明确失败', () => {
  const { player } = newPlayer('xtitle');
  const ok = xcommands.dispatchXCommand(player, 'xsettitle 勇者', {});
  assert.equal(player.title, '勇者');
  assert.equal(ok.result.ok, true);
  const bad = xcommands.dispatchXCommand(player, 'xdoesnotexist', {});
  assert.equal(bad.handled, true);
  assert.equal(bad.result.ok, false);
  assert.equal(bad.result.reason, 'unknown_command');
});

test('handleMove：cmd 生效、队列 pid 与请求 pid 不一致时丢弃', () => {
  const { pid, player } = newPlayer('xmove');
  const d = queueHex(Number(pid), 1, [1]);   // type1 向东走
  const b = handleMove({ pid, map: String(map.id), d, cmd: 'xsettitle 守卫' });
  assert.equal(b[0], 15);
  assert.equal(player.title, '守卫');

  // 队列里写另一个 pid → 不移动、也不执行 cmd
  const before = player.title;
  const spoof = queueHex(Number(pid) + 1, 1, [1]);
  handleMove({ pid, map: String(map.id), d: spoof, cmd: 'xsettitle 冒充' });
  assert.equal(player.title, before);
});

test('ce type14：背包镜像（加/扣/移除）', () => {
  const { player } = newPlayer('xbag');
  const defId = 20001;
  const before = Number(player.bag.find(x => x.defId === defId)?.count ?? 0);
  const add = activities.dispatchCommands(player, [{ type: 14, fields: { e: 1, m: defId, f: 2 } }]);
  assert.equal(add[0].ok, true);
  assert.equal(player.bag.find(x => x.defId === defId).count, before + 2);

  const drop = activities.dispatchCommands(player, [{ type: 14, fields: { e: 2, g: 0 } }]);
  assert.equal(drop[0].ok, true);
});

test('ce type15 e=3 学技能', () => {
  const { player } = newPlayer('xskill');
  const r = activities.dispatchCommands(player, [{ type: 15, fields: { e: 3, j: 1, f: 1 } }]);
  assert.equal(r[0].ok, true);
  assert.ok(Array.isArray(player.skills) && player.skills.some(s => Number(s.id) === 1));
});

test('r91：op=2 返回活动详情（不是列表）', () => {
  activities.setActivityDefs([]);
  const { pid } = newPlayer('r91op');
  const b = handleSkillInfo({ pid, aid: '10001', op: '2', map: '1' });
  assert.equal(b[0], 91);
  assert.equal(b.readInt16BE(1), 2);
  assert.equal(b.readInt16BE(3), 10001);
});

test('r20 type=100 下发角色邮件而不是地图模板', () => {
  const { pid, player } = newPlayer('rmail');
  mailbox.send(player, { title: '运营补发', gold: 5 });
  const b = handleInventory({ pid, type: '100', map: '1' });
  assert.equal(b[0], 20);
  assert.ok(b[3] >= 1);
});
