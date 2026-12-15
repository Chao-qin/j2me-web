// 队伍链路（12-14）：邀请 ce type50 → r12 下发 ce type37 → 接受 ce type1 f=6
// → bit8 的 bx.bF 表示队长 → 离队 ce type36。
import test from 'node:test';
import assert from 'node:assert/strict';
import * as team from '../src/team.js';
import * as arena from '../src/arena.js';
import { accounts, handleHeartbeat } from '../src/handlers.js';
import { sessions } from '../src/sessions.js';
import { dispatchXCommand } from '../src/xcommands.js';
import { decodeCommandQueue } from '../src/commands.js';

let seq = 0;
function newPlayer(prefix) {
  seq += 1;
  const acc = accounts.findOrCreate(`${prefix}-${Date.now()}-${seq}`, 'pw');
  const p = accounts.createPlayer(acc.uid, `${prefix}${Date.now()}${seq}`).player;
  sessions.touch(p.id, { mapId: 1, x: 2, y: 2, dir: 0 });
  return p;
}

const i32 = n => Buffer.from([(n >> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]);

/** ce type37 邀请：压缩流 = 4B 共享 l + type + m(4)。 */
function inviteHex(selfPid, targetPid) {
  const b = Buffer.alloc(12);
  i32(selfPid).copy(b, 0);     // 共享 l = 邀请者
  b[4] = 37;                   // type 37
  i32(targetPid).copy(b, 5);   // m = 目标 pid
  return b.toString('hex');
}

/** ce type4 接受邀请：l=m=邀请者, e=0, f=m 的低 8 位。 */
function acceptHex(selfPid) {
  const b = Buffer.alloc(12);
  i32(selfPid).copy(b, 0);     // 共享 l = 邀请者
  b[4] = 4;                    // type 4
  i32(selfPid).copy(b, 5);     // m = 邀请者
  b[9] = 0;                    // e = 0
  b[10] = selfPid & 0xff;      // f = m 的低 8 位
  b[11] = 0;
  return b.toString('hex');
}

/** ce type36 离队：l=self，m=leader。 */
function leaveHex(selfPid, leaderPid) {
  const b = Buffer.alloc(12);
  i32(selfPid).copy(b, 0);
  b[4] = 36;
  i32(leaderPid).copy(b, 5);
  b[9] = 0; b[10] = 0;
  return b.toString('hex');
}

test('队伍：邀请 → r12 下发 ce37 → 接受 → bF 队长归属 → 离队', () => {
  team.resetTeamState();
  const a = newPlayer('teamA');
  const b = newPlayer('teamB');

  const hb = handleHeartbeat({ r: '12', pid: String(a.id), map: '1', d: inviteHex(a.id, b.id) });
  assert.equal(hb[0], 12);
  const pending = team.pendingFor(b.id);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].fromPid, Number(a.id));

  // b 的心跳响应里必须带 ce37（4B l=邀请者 + type + m=被邀请者）
  const resp = handleHeartbeat({ r: '12', pid: String(b.id), map: '1' });
  assert.equal(resp[0], 12);
  const total = resp.readUInt16BE(7);
  const blob = resp.subarray(9, 9 + total);
  assert.ok(blob.length >= 13, '命令块至少一条');
  const chunk = blob.subarray(1, 13);
  assert.equal(chunk[4], 37, 'type37 = 对方邀请入队');
  assert.equal(chunk.readInt32BE(0), Number(a.id), 'l = 邀请者');
  assert.equal(chunk.readInt32BE(5), Number(b.id), 'm = 被邀请者');

  // b 接受：ce type1 f=6，共享 l=邀请者
  handleHeartbeat({ r: '12', pid: String(b.id), map: '1', d: acceptHex(Number(a.id)) });
  const a2 = accounts.findPlayer(a.id);
  const b2 = accounts.findPlayer(b.id);
  assert.equal(team.leaderOf(b2), Number(a.id));
  assert.equal(team.leaderOf(a2), Number(a.id), '邀请者成为队长');
  assert.equal(team.bFOf(b2), Number(a.id), '队员 bx.bF = 队长');
  assert.equal(team.bFOf(a2), Number(a.id), '队长 bx.bF = 自己');
  assert.equal(team.pendingFor(b.id).length, 0, '接受后请求清空');

  // 队员离队
  handleHeartbeat({ r: '12', pid: String(b.id), map: '1', d: leaveHex(Number(b.id), Number(a.id)) });
  assert.equal(team.leaderOf(accounts.findPlayer(b.id)), 0);
  assert.equal(team.leaderOf(accounts.findPlayer(a.id)), Number(a.id), '队长仍在队里');

  // 队长解散
  const c = newPlayer('teamC');
  team.invite(accounts.findPlayer(a.id), c.id, { players: accounts.state.players });
  handleHeartbeat({ r: '12', pid: String(c.id), map: '1', d: acceptHex(Number(a.id)) });
  assert.equal(team.leaderOf(accounts.findPlayer(c.id)), Number(a.id));
  handleHeartbeat({ r: '12', pid: String(a.id), map: '1', d: leaveHex(Number(a.id), Number(a.id)) });
  assert.equal(team.leaderOf(accounts.findPlayer(a.id)), 0);
  assert.equal(team.leaderOf(accounts.findPlayer(c.id)), 0, '队长离队 = 解散');
});

test('队伍：邀请不会触发战斗握手（type50 与怪物组 id 的判别）', () => {
  team.resetTeamState();
  const a = newPlayer('teamD');
  const b = newPlayer('teamE');
  const resp = handleHeartbeat({ r: '12', pid: String(a.id), map: '1', d: inviteHex(a.id, b.id) });
  // 响应头仍是 12，且不包含 ce50 战斗应答（e=2/group）
  assert.equal(resp[0], 12);
  const total = resp.readUInt16BE(7);
  const blob = resp.subarray(9, 9 + total);
  for (let i = 0; i + 12 <= blob.length; i += 1 + blob[i]) {
    if (blob[i] === 0) break;
    const chunk = blob.subarray(i + 1, i + 13);
    assert.notEqual(chunk[4], 50, '邀请不应回 ce50 开战');
  }
  assert.equal(team.pendingFor(b.id).length, 1);
});

test('xteam 聊天命令：invite / accept / list / leave（客户端可见通道）', () => {
  team.resetTeamState();
  const a = newPlayer('teamX1');
  const b = newPlayer('teamX2');
  const players = accounts.state.players;
  const persistTeam = (p) => accounts.updatePlayer(p.id, { teamLeader: p.teamLeader ?? null });
  const deps = { players, persistTeam, resolvePlayer: id => accounts.findPlayer(id) };

  let r = dispatchXCommand(a, `xteam invite ${b.id}`, deps);
  assert.equal(r.handled, true);
  assert.equal(r.result.ok, true);
  assert.equal(team.pendingFor(b.id).length, 1);

  r = dispatchXCommand(b, 'xteam accept', deps);
  assert.equal(r.result.ok, true);
  assert.equal(team.leaderOf(accounts.findPlayer(b.id)), Number(a.id));
  assert.equal(team.bFOf(accounts.findPlayer(a.id)), Number(a.id));

  r = dispatchXCommand(b, 'xteam list', deps);
  assert.equal(r.result.ok, true);
  assert.equal(r.result.leader, Number(a.id));
  assert.deepEqual(r.result.members.map(m => m.id).sort(), [Number(a.id), Number(b.id)].sort());

  r = dispatchXCommand(b, 'xteam leave', deps);
  assert.equal(r.result.ok, true);
  assert.equal(team.leaderOf(accounts.findPlayer(b.id)), 0);
  assert.equal(team.leaderOf(accounts.findPlayer(a.id)), Number(a.id), '队员离队不影响队长');
});

/** ce type38 加入队伍 / type35 踢人 / type34 接受邀请。 */
function socialHex(type, selfPid, targetPid, extra = [0, 0, 0]) {
  const b = Buffer.alloc(12);
  i32(selfPid).copy(b, 0);
  b[4] = type;
  i32(targetPid).copy(b, 5);
  b[9] = extra[0]; b[10] = extra[1]; b[11] = extra[2];
  return b.toString('hex');
}

test('队伍：ce38 加入 / ce35 踢人 / ce34 接受邀请', () => {
  team.resetTeamState();
  const a = newPlayer('teamJ1');
  const b = newPlayer('teamJ2');
  const c = newPlayer('teamJ3');

  // a 先建队（邀请 b 并接受）
  handleHeartbeat({ r: '12', pid: String(a.id), map: '1', d: inviteHex(a.id, b.id) });
  handleHeartbeat({ r: '12', pid: String(b.id), map: '1', d: socialHex(34, Number(b.id), Number(a.id)) });
  assert.equal(team.leaderOf(accounts.findPlayer(b.id)), Number(a.id), 'ce34 直接接受邀请');

  // c 用 ce38 申请加入 a 的队伍
  handleHeartbeat({ r: '12', pid: String(c.id), map: '1', d: socialHex(38, Number(c.id), Number(a.id)) });
  assert.equal(team.leaderOf(accounts.findPlayer(c.id)), Number(a.id), 'ce38 加入队伍');

  // a 用 ce35 踢掉 c
  handleHeartbeat({ r: '12', pid: String(a.id), map: '1', d: socialHex(35, Number(a.id), Number(c.id)) });
  assert.equal(team.leaderOf(accounts.findPlayer(c.id)), 0, 'ce35 踢出队员');
  assert.equal(team.leaderOf(accounts.findPlayer(a.id)), Number(a.id), '队长仍在');
});

test('比武：ce40 邀请 → 心跳下发 ce40 → ce50 i=-3 接受进入匹配', () => {
  team.resetTeamState();
  const a = newPlayer('duelA');
  const b = newPlayer('duelB');
  // 等级差 > 5，避免 tryMatch 立即配对后队列清空（否则无法观察 enqueue）
  accounts.updatePlayer(a.id, { level: 50 });
  accounts.updatePlayer(b.id, { level: 1 });

  handleHeartbeat({ r: '12', pid: String(a.id), map: '1', d: socialHex(40, Number(a.id), Number(b.id)) });

  const resp = handleHeartbeat({ r: '12', pid: String(b.id), map: '1' });
  assert.equal(resp[0], 12);
  const total = resp.readUInt16BE(7);
  const blob = resp.subarray(9, 9 + total);
  let found = null;
  for (let i = 0; i + 12 <= blob.length; i += 1 + blob[i]) {
    if (blob[i] === 0) break;
    const chunk = blob.subarray(i + 1, i + 13);
    if (chunk[4] === 40) { found = chunk; break; }
  }
  assert.ok(found, '心跳里应带 ce40 比武邀请');
  assert.equal(found.readInt32BE(0), Number(a.id), 'l = 发起者');
  assert.equal(found.readInt32BE(5), Number(b.id), 'm = 被邀请者');

  // 接受：ce50 e=0 i=-3 l=b m=a
  const accept = socialHex(50, Number(b.id), Number(a.id), [0, 0xff, 0xfd]);
  handleHeartbeat({ r: '12', pid: String(b.id), map: '1', d: accept });
  // 双方进入竞技场队列（accepted → enqueue）
  assert.ok(arena.queued(b.id), '被邀请者进入比武队列');
  assert.ok(arena.queued(a.id), '发起者也进入比武队列');
});

test('队伍接受：pid 低字节 >=0x80（f 读成负数）仍应识别', () => {
  // pid 385 → 低字节 0x81，客户端字节流 readInt8 = -127；旧实现 `f<0` 直接拒绝。
  assert.equal(team.isAcceptCommand({ type: 4, l: 385, fields: { m: 385, e: 0, f: -127 } }), true);
  // e!=0 仍拒绝；l!=m 仍拒绝
  assert.equal(team.isAcceptCommand({ type: 4, l: 385, fields: { m: 385, e: 1, f: -127 } }), false);
  assert.equal(team.isAcceptCommand({ type: 4, l: 386, fields: { m: 385, e: 0, f: -127 } }), false);
});

test('ce40/41/50 高 pid（低字节>=0x80）：m/i 不截断', () => {
  // 385 = 0x181，低字节 0x81；m/i 是完整 i32/i16，不能被 readInt8 截断。
  const q41 = decodeCommandQueue(socialHex(41, 385, 386)).commands[0];
  assert.equal(q41.l, 385);
  assert.equal(q41.fields.m, 386, '国家邀请 m = 完整 pid');

  const q40 = decodeCommandQueue(socialHex(40, 385, 386)).commands[0];
  assert.equal(q40.l, 385);
  assert.equal(q40.fields.m, 386, '比武邀请 m = 完整 pid');

  // ce50 接受比武：i=-3 是 short，m 是完整 pid
  const q50 = decodeCommandQueue(socialHex(50, 386, 385, [0, 0xff, 0xfd])).commands[0];
  assert.equal(q50.l, 386);
  assert.equal(q50.fields.m, 385);
  assert.equal(q50.fields.i, -3, '比武接受标记仍是 -3');
});
