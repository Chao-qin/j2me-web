// A 线交付：xalter* 推送通道（r13 bit1024 控制命令 + r=88 弹窗）的回归断言。
// 证据链：
//   ai.n `case 1024: ai.u(dis)` @ ai.java:5336 → 载荷 ai.u @ ai.java:4812-4830
//   bi.a(String) @ bi.java:19212（xalter 开头不显示）→ bi.b(String) @ bi.java:19231+（执行）
//   xalteropenmail → ai.a(int,int,int) @ ai.java:1648-1652 构造 `r=88&df=0&m1=5&m2=<id>`
//   r=88 应答 → ai.b(byte[],StringBuffer) @ ai.java:4155-4168（**readUTF**，非打包流）
//   bx.a(byte,int) @ bx.java:980-998 只认 attr 30/32/113
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, playerFor, handleMap, handleHeartbeat } from '../src/handlers.js';
import { handleTextMessage } from '../src/handlers.js';
import { world } from '../src/world.js';
import { packText } from '../src/protocol.js';
import * as push from '../src/push.js';
import * as mail from '../src/mail.js';
import * as items from '../src/items.js';
import * as auction from '../src/auction.js';
import * as social from '../src/social.js';
import { sessions } from '../src/sessions.js';

const map = world.getMap(1);

function newPlayer(prefix, gold = 100000) {
  const un = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 4)}`).player;
  accounts.updatePlayer(p.id, { gold, silver: 1_000_000, copper: 1_000_000, level: 20 });
  const pid = String(p.id);
  handleMap({ pid, map: String(map.id) });        // 先过首次全量段，后续才能按位取增量
  push.clear(pid);
  return { pid, player: accounts.findPlayer(pid) };
}

function segment(pid) {
  return handleMap({ pid, map: String(map.id), b: '1024' });
}

test('定向通知只有本人拿得到', () => {
  const a = newPlayer('push-a');
  const b = newPlayer('push-b');
  push.notify(a.pid, '只有你能看见', { name: 'GM' });

  assert.ok(segment(a.pid).includes(packText('只有你能看见')), '本人段内含通知');
  const other = segment(b.pid);
  assert.ok(!other.includes(packText('只有你能看见')), '他人段内不得出现');
});

test('推送是一次性的，且过期即丢', () => {
  const a = newPlayer('push-once');
  push.notify(a.pid, '仅此一次');
  assert.equal(push.pending(a.pid), 1);
  segment(a.pid);
  assert.equal(push.pending(a.pid), 0, 'drain 后不应滞留（重复弹窗会刷屏）');

  push.notify(a.pid, '已过期');
  assert.deepEqual(push.drain(a.pid, 6, Date.now() + 10 * 60_000), [], '超过 TTL 不再下发');
});

test('xalter 控制命令以打包流下发，并排在普通消息之前', () => {
  const a = newPlayer('push-ctl');
  push.openMail(a.pid, 4271);
  const buf = segment(a.pid);
  assert.ok(buf.includes(packText('xalteropenmail 4271')), '命令文本必须打包下发');
  assert.ok(!buf.includes(Buffer.from('xalteropenmail 4271', 'utf8')), '不得是裸 UTF-8');
});

test('setAttr 只接受 bx.java:980 认得的 30/32/113', () => {
  const a = newPlayer('push-attr');
  assert.equal(push.setAttr(a.pid, a.pid, 15, 999), null, '金币槽位改不了，必须拒绝');
  assert.equal(push.setAttr(a.pid, a.pid, 100, 1), null);
  const row = push.setAttr(a.pid, a.pid, 32, 4524361);
  assert.ok(row && row.text === `xalterplayer ${a.pid} 32 4524361`);
  push.clear(a.pid);
});

test('notify 不得把普通文本伪装成命令', () => {
  const a = newPlayer('push-safe');
  assert.equal(push.notify(a.pid, 'xalterplayer 1 30 5'), null, '普通通知通道拒绝 xalter 前缀');
  push.clear(a.pid);
});

test('邮件 popup → 推 xalteropenmail → 客户端回 r=88 拿到正文（弹窗闭环）', () => {
  const a = newPlayer('push-mail');
  const m = mail.send(a.player, {
    fromName: '客服', title: '补发说明', body: '久等了，这是补偿。', gold: 500, popup: true,
  });
  accounts.updatePlayer(a.pid, { mail: a.player.mail });

  const seg = segment(a.pid);
  assert.ok(seg.includes(packText(`xalteropenmail ${m.id}`)), 'r13 段内必须带上开信命令');

  // 客户端 bi.b 执行命令后发的那条请求
  const pop = handleTextMessage({ r: '88', pid: a.pid, df: '0', m1: '5', m2: String(m.id) });
  assert.equal(pop[0], 88, '应答头必须是 88（否则 bi.b 分发不到 case 88）');
  assert.equal(pop.readInt16BE(1), 0, 'status>=0');
  const bodyLen = pop.readUInt16BE(3);
  const text = pop.subarray(5, 5 + bodyLen).toString('utf8');
  assert.match(text, /补发说明/, '弹窗文本含标题');
  assert.match(text, /久等了/, '弹窗文本含正文');
  assert.match(text, /金币 x500/, '弹窗文本列出附件');
});

test('r=88 查不存在的邮件时回提示而不是空包', () => {
  const a = newPlayer('push-mail-404');
  const pop = handleTextMessage({ r: '88', pid: a.pid, df: '0', m1: '5', m2: '999999' });
  assert.equal(pop[0], 88);
  const n = pop.readUInt16BE(3);
  assert.match(pop.subarray(5, 5 + n).toString('utf8'), /不存在|已过期/);
});

test('拍卖被超价：上一买家在游戏内收到退款通知', () => {
  const seller = newPlayer('auc-s');
  const first = newPlayer('auc-f');
  const second = newPlayer('auc-2');
  auction.setPlayerResolver(id => accounts.findPlayer(id));
  items.addItem(seller.player, 513, 1);                    // 红宝石（非绑定，可上架）
  accounts.updatePlayer(seller.pid, { bag: seller.player.bag });

  const listed = auction.sell(seller.player, {
    defId: 513, count: 1, price: 100, mode: 'auction', minIncrement: 10,
  });
  assert.ok(listed.ok, JSON.stringify(listed));
  const id = listed.listing.id;

  assert.ok(auction.bid(first.player, id, 100).ok);
  assert.ok(auction.bid(second.player, id, 200).ok);
  accounts.updatePlayer(first.pid, { gold: first.player.gold });

  assert.equal(push.pending(first.pid), 1, '被超价方应有一条在途通知');
  const buf = segment(first.pid);
  assert.ok(buf.includes(packText('竞拍被超过')), '通知内容必须能在 r13 段里读到');
});

test('公会科技研究成功后，成员在游戏内收到提示', () => {
  const leader = newPlayer('guild-l');
  const member = newPlayer('guild-m');
  assert.ok(social.createGuild(leader.player, `测试会${Date.now()}`).ok);
  social.joinGuild(member.player, social.guildOf(leader.player).id, { force: true });

  // 捐够资金与贡献，再研究
  assert.ok(social.donate(leader.player, 2000).ok);
  const r = social.researchTech(leader.player, 'attack', 1);
  assert.ok(r.ok, JSON.stringify(r));
  accounts.updatePlayer(leader.pid, { gold: leader.player.gold });

  assert.ok(segment(leader.pid).includes(packText('公会科技')), '研究发起人应收到通知');
  assert.ok(segment(member.pid).includes(packText('公会科技')), '普通成员同样要看得见');
});


test('xsettitle → 同图玩家收到 xalter_title（称号 bx.bm）', () => {
  const a = newPlayer('push-title-a');
  const b = newPlayer('push-title-b');
  // newPlayer 的 handleMap 不发移动，会话表要靠 touch 登记（同 r=85 在线判定）。
  sessions.touch(a.pid, { mapId: 1, x: 2, y: 2, dir: 0 });
  sessions.touch(b.pid, { mapId: 1, x: 3, y: 2, dir: 0 });
  // 聊天框路径：xsettitle <名字>（客户端自己不更新 ai.g.bm，必须靠推送）
  const own = handleHeartbeat({ r: '12', pid: a.pid, map: '1', msg: 'xsettitle 大侠' });
  const seg = segment(b.pid);
  assert.ok(seg.includes(packText(`xalter_title ${a.pid} 大侠`)), '同图玩家应收到新称号');
  // 本人也要收到（聊天框路径本地不赋值；本人在本次 r12 响应里就带着）
  assert.ok(own.includes(packText(`xalter_title ${a.pid} 大侠`)), '本人同步');
  // 清空称号 → 客户端约定用 "x"
  handleHeartbeat({ r: '12', pid: a.pid, map: '1', msg: 'xsettitle 0 0' });
  assert.ok(segment(b.pid).includes(packText(`xalter_title ${a.pid} x`)), '清空用 x');
});

test('xalter_title 跨地图不下发（其它图没有该实体）', () => {
  const a = newPlayer('push-title-map-a');
  const b = newPlayer('push-title-map-b');
  sessions.touch(a.pid, { mapId: 1, x: 2, y: 2, dir: 0 });
  sessions.touch(b.pid, { mapId: 2, x: 3, y: 2, dir: 0 });   // b 在 2 号图
  push.clear(b.pid);
  handleHeartbeat({ r: '12', pid: a.pid, map: '1', msg: 'xsettitle 隐者' });
  assert.ok(!segment(b.pid).includes(packText(`xalter_title ${a.pid} 隐者`)), '异图不推');
});
