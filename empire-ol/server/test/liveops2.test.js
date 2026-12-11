import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts } from '../src/handlers.js';
import * as mailbox from '../src/mail.js';
import * as social from '../src/social.js';
import * as arena from '../src/arena.js';
import * as chat from '../src/chat.js';
import * as skills from '../src/skills.js';
import * as economy from '../src/economy.js';
import { liveops } from '../src/liveopsStore.js';

function newPlayer(prefix, gold = 1000) {
  const un = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 4)}`).player;
  accounts.updatePlayer(p.id, { gold });
  return { un, pid: String(p.id), player: accounts.findPlayer(p.id) };
}

test('邮件：过期不可领、列表自动清理、一键领取', () => {
  const { player } = newPlayer('mail2');
  const m1 = mailbox.send(player, { title: '过期', gold: 10, expiresInMs: 1000 });
  const m2 = mailbox.send(player, { title: '正常', gold: 20 });
  m1.expiresAt = Date.now() - 1;
  assert.equal(mailbox.claim(player, m1.id).reason, 'expired');
  const rows = mailbox.list(player);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, m2.id);
  const all = mailbox.claimAll(player);
  assert.equal(all.ok, true);
  assert.equal(all.count, 1);
  assert.equal(all.gold, 20);
});

test('社交：好友申请需接受；公会审批；国家税率', () => {
  const a = newPlayer('soc2-a');
  const b = newPlayer('soc2-b');
  const req = social.requestFriend(a.player, b.player);
  assert.equal(req.ok, true);
  assert.deepEqual(social.listFriendRequests(b.player).incoming, [a.pid]);
  const acc = social.acceptFriend(b.player, a.pid);
  assert.equal(acc.ok, true);
  social.addFriend(a.player, b.pid);

  const g = social.createGuild(a.player, `审批会${Date.now()}`, { joinMode: 'approval' });
  assert.equal(g.ok, true);
  const apply = social.joinGuild(b.player, g.guild.id);
  assert.equal(apply.pending, true);
  assert.ok(g.guild.applicants.includes(b.pid));
  const approve = social.approveGuild(a.player, g.guild.id, b.pid);
  assert.equal(approve.ok, true);
  assert.ok(approve.guild.members.includes(b.pid));
  assert.equal(approve.guild.memberRanks[b.pid], 'member');

  const n = social.createNation(a.player, `税国${Date.now()}`);
  assert.equal(n.ok, true);
  assert.equal(social.setNationTax(a.player, 0.1).taxRate, 0.1);
  assert.equal(social.setNationTax(b.player, 0.2).reason, 'not_in_nation');
});

test('竞技场：同对手重复交手积分倍率递减；赛季可开启', () => {
  const a = newPlayer('arena2-a');
  const b = newPlayer('arena2-b');
  assert.equal(arena.notePair(a.pid, b.pid), 1);
  assert.equal(arena.notePair(a.pid, b.pid), 1);
  assert.equal(arena.notePair(a.pid, b.pid), 0.5);
  assert.equal(arena.notePair(a.pid, b.pid), 0.5);
  assert.equal(arena.notePair(a.pid, b.pid), 0);
  const s = arena.startSeason({ name: 'S2', durationDays: 7 });
  assert.equal(s.name, 'S2');
  assert.ok(s.endsAt > s.startsAt);
  assert.ok((liveops.state.seasonHistory || []).length >= 0);
});

test('聊天：敏感词/长度过滤、禁言截止、历史环形缓冲', () => {
  process.env.EMPIRE_CHAT_BLOCK_WORDS = '坏话';
  assert.equal(chat.filterChat('  你好  世界 ').text, '你好 世界');
  assert.equal(chat.filterChat('这里有坏话').reason, 'blocked');
  assert.equal(chat.filterChat('x'.repeat(201)).reason, 'too_long');
  const { pid } = newPlayer('chat');
  chat.mute(pid, 60, 'test');
  assert.ok(chat.mutedUntil(pid) > Date.now());
  chat.unmute(pid, 'test');
  assert.equal(chat.mutedUntil(pid), 0);
  chat.record('chat:global', { type: 'chat', text: 'hi' });
  assert.equal(chat.historyOf('chat:global', 10).length, 1);
  delete process.env.EMPIRE_CHAT_BLOCK_WORDS;
});

test('技能：完整数值 + 技能栏槽位', () => {
  const { player } = newPlayer('skill2');
  const def = skills.skillDef(2);
  assert.ok(def.useMP > 0);
  assert.ok(def.maxLevel >= 1);
  assert.ok(def.power1 > 0);
  assert.equal(skills.setSlot(player, 0, 1).ok, false, '未学会不能上槽');
  player.skills = [{ id: 1, value: 1 }];
  const r = skills.setSlot(player, 1, 1);
  assert.equal(r.ok, true);
  assert.equal(skills.slotsOf(player)[1], 1);
});

test('经济：每日收支与风控摘要', () => {
  const { player } = newPlayer('eco2', 0);
  economy.grantGold(player, 100, { reason: 'test' });
  economy.spendGold(player, 30, { reason: 'test' });
  const sum = economy.economySummary(player);
  assert.equal(sum.gold, 70);
  assert.equal(sum.income, 100);
  assert.equal(sum.expense, 30);
  assert.ok(sum.daily.earned >= 100);
  assert.ok(sum.daily.spent >= 30);
});
