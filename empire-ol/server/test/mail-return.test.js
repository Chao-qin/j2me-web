import test from 'node:test';
import assert from 'node:assert/strict';
import * as mailbox from '../src/mail.js';

function newPlayer(id) {
  return { id, mail: [], bag: [], gold: 0 };
}

test('过期邮件附件退回发件人（注入 resolvePlayer）', () => {
  const sender = newPlayer('sender-1');
  const recipient = newPlayer('recipient-1');
  mailbox.setPlayerResolver(pid => (String(pid) === 'sender-1' ? sender : null));

  const m = mailbox.send(recipient, {
    fromPid: 'sender-1', fromName: '发件人', title: '礼物',
    attachments: [{ defId: 20001, count: 2 }], gold: 30,
  });
  m.expiresAt = Date.now() - 1;

  const removed = mailbox.purgeExpired(recipient);
  assert.equal(removed, 1);
  assert.equal(recipient.mail.length, 0, '收件人过期箱已清空');
  assert.equal(recipient.mailReturned, undefined, '能退回时不落本地归档');

  assert.equal(sender.mail.length, 1, '发件人收到退回邮件');
  const ret = sender.mail[0];
  assert.equal(ret.gold, 30);
  assert.deepEqual(ret.items, [{ defId: 20001, count: 2 }]);
  assert.equal(ret.systemReturned, true);
  assert.equal(ret.returnedFrom, 'sender-1');
  assert.equal(ret.returnedMailId, m.id);

  mailbox.setPlayerResolver(null);
});

test('过期邮件无法退回时标记 systemReturned 并归档附件', () => {
  mailbox.setPlayerResolver(null);
  const p = newPlayer('recipient-2');
  const m = mailbox.send(p, {
    title: '系统补偿', gold: 10, attachments: [{ defId: 20001, count: 1 }],
  });
  m.expiresAt = Date.now() - 1;

  assert.equal(mailbox.purgeExpired(p), 1);
  assert.equal(p.mail.length, 0, '过期邮件从箱子里清掉');
  assert.equal(Array.isArray(p.mailReturned), true);
  assert.equal(p.mailReturned.length, 1);
  assert.equal(p.mailReturned[0].systemReturned, true);
  assert.equal(p.mailReturned[0].gold, 10);
  assert.deepEqual(p.mailReturned[0].items, [{ defId: 20001, count: 1 }]);
  assert.equal(p.mailReturned[0].returnedMailId, undefined);
});

test('readAll / hasUnread：未读统计与全部已读', () => {
  const p = newPlayer('recipient-3');
  mailbox.send(p, { title: '公告一', body: 'a' });
  mailbox.send(p, { title: '公告二', body: 'b' });
  assert.equal(mailbox.hasUnread(p), true);

  assert.equal(mailbox.readAll(p), 2);
  assert.equal(mailbox.hasUnread(p), false);
  assert.equal(mailbox.readAll(p), 0, '重复调用不再计数');

  // 过期未读不参与统计
  const expired = mailbox.send(p, { title: '过期', body: 'c', expiresInMs: 1000 });
  expired.expiresAt = Date.now() - 1;
  assert.equal(mailbox.hasUnread(p), false);
});

test('claim / claimAll 行为保持不变（过期附件也能正常清理）', () => {
  const p = newPlayer('recipient-4');
  const live = mailbox.send(p, { title: '正常', gold: 20, attachments: [{ defId: 20001, count: 1 }] });
  const dead = mailbox.send(p, { title: '过期', gold: 10, attachments: [{ defId: 20001, count: 1 }] });
  dead.expiresAt = Date.now() - 1;

  assert.equal(mailbox.claim(p, dead.id).reason, 'expired');
  const all = mailbox.claimAll(p);
  assert.equal(all.ok, true);
  assert.equal(all.count, 1);
  assert.equal(all.gold, 20);
  assert.equal(live.claimedAt != null, true);
  assert.equal(p.bag[0].count, 1);
  // claimAll 本身不清理过期邮件；purge 时无法退回的附件归档而非丢失
  assert.equal(mailbox.purgeExpired(p), 1);
  assert.equal(p.mailReturned.length, 1);
  assert.equal(p.mailReturned[0].gold, 10);
  mailbox.setPlayerResolver(null);
});
