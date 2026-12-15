// 国家管理：xcountrymodify msg/enterfee、xcountrydismiss。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as social from '../src/social.js';

function newPlayer(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return accounts.createPlayer(`uid-${t}`, `国${t.slice(-6)}`, {}).player;
}
const deps = () => ({ resolvePlayer: id => accounts.findPlayer(String(id)), players: accounts.state.players || [] });

test('xcountrymodify msg / enterfee：落库并可读', () => {
  const king = newPlayer('nmsg');
  const created = social.createNation(king, `公告国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  let r = dispatchXCommand(king, 'xcountrymodify msg 欢迎来到本國', deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.message, '欢迎来到本國');
  r = dispatchXCommand(king, 'xcountrymodify enterfee 500', deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.enterFee, 500);
  const n = social.nationOf(king);
  assert.equal(n.message, '欢迎来到本國');
  assert.equal(n.enterFee, 500);
});

test('xcountrydismiss：仅国王可解散，成员 nationId 清空', () => {
  const king = newPlayer('nking');
  const member = newPlayer('nmem');
  const created = social.createNation(king, `解散国${Date.now()}`);
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.equal(social.joinNation(member, created.nation.id).ok, true);
  assert.equal(String(member.nationId), String(created.nation.id));

  const denied = dispatchXCommand(member, 'xcountrydismiss', deps()).result;
  assert.equal(denied.ok, false);
  assert.equal(denied.reason, 'not_leader');

  const r = dispatchXCommand(king, 'xcountrydismiss', deps()).result;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(king.nationId, null);
  assert.equal(member.nationId, null);
  assert.equal(social.nationOf(king), null);
});