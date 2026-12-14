// 外围：注册账号（r=68 op=1/2/4）+ 验证码（r=69）+ 快速注册（r=66）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleAccountOp, handleCaptcha, handleLogin } from '../src/handlers.js';
import { issueCaptcha, peekCaptcha, verifyCaptcha, resetCaptcha } from '../src/captcha.js';

function guest(tag) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const un = `g${t}`;
  const acc = accounts.findOrCreate(un, 'guestpw');
  assert.equal(acc.ok, true);
  const p = accounts.createPlayer(acc.uid, `游${t.slice(-6)}`, {}).player;
  return { un, uid: acc.uid, player: p };
}

function parse68(buf) {
  // [68][u8 op][i16 status][UTF value]（ai.h @ ai.java:4299）
  let p = 0;
  assert.equal(buf.readUInt8(p++), 68);
  const op = buf.readUInt8(p++);
  const status = buf.readInt16BE(p); p += 2;
  const len = buf.readUInt16BE(p); p += 2;
  const value = buf.subarray(p, p + len).toString('utf8'); p += len;
  return { op, status, value, consumed: p };
}

test('r=69 验证码：返回真实 PNG，校验正确/错误/未签发', () => {
  resetCaptcha();
  const pid = `cap-${Date.now()}`;
  const buf = handleCaptcha({ pid });
  assert.equal(buf[0], 69);
  assert.equal(buf.readInt16BE(1), 0);
  const len = buf.readInt32BE(3);
  const png = buf.subarray(7, 7 + len);
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const code = peekCaptcha(pid);
  assert.match(code, /^\d{4}$/);
  const wrong = code === '0000' ? '1111' : '0000';
  assert.equal(verifyCaptcha(pid, wrong), false, '错误码不通过');
  const again = issueCaptcha(pid);
  assert.equal(verifyCaptcha(pid, again.code), true, '正确码通过');
  assert.equal(verifyCaptcha(pid, again.code), false, '验证码已消费');
  assert.equal(verifyCaptcha('no-record', 'x'), true, '未签发时兼容放行');
});

test('r=68 注册：op=1 升级账号 → op=2 设角色名 → op=4 设密码，格式符合 ai.h', () => {
  resetCaptcha();
  const g = guest('reg');
  const un = `u${Date.now().toString(36)}`;
  const issued = issueCaptcha(g.player.id);
  const r1 = handleAccountOp({ op: '1', pid: g.player.id, un, acode: issued.code });
  const p1 = parse68(r1);
  assert.deepEqual({ op: p1.op, status: p1.status, value: p1.value },
    { op: 1, status: 1, value: un }, 'op=1 回账号名');
  assert.equal(p1.consumed, r1.length, 'r68 字节完全消费');
  const moved = accounts.findByName(un);
  assert.ok(moved, '新账号名已建立');
  assert.equal(moved.uid, g.uid, '沿用原 uid');
  assert.equal(accounts.findPlayer(g.player.id).uid, g.uid, '角色仍属于该账号');

  const newName = `侠${Date.now() % 100000}`;
  const r2 = handleAccountOp({ op: '2', pid: g.player.id, cn: newName });
  const p2 = parse68(r2);
  assert.equal(p2.value, newName, 'op=2 回新角色名');
  assert.equal(accounts.findPlayer(g.player.id).name, newName);

  const r4 = handleAccountOp({ op: '4', pid: g.player.id, pwd: 'newpw8' });
  const p4 = parse68(r4);
  assert.equal(p4.value, 'newpw8', 'op=4 回新密码');
  // 用新密码可登录，旧游客密码失效
  assert.equal(accounts.findOrCreate(un, 'newpw8').ok, true);
  assert.equal(accounts.findOrCreate(un, 'guestpw').ok, false);
});

test('r=68 注册拒绝重复账号与错误验证码', () => {
  resetCaptcha();
  const g = guest('reg2');
  const un = `dup${Date.now().toString(36)}`;
  assert.equal(accounts.findOrCreate(un, 'pw1234').ok, true);
  const r = handleAccountOp({ op: '1', pid: g.player.id, un, acode: '0000' });
  const p = parse68(r);
  assert.equal(p.op, 1);
  assert.ok(p.status < 0, '重复账号应失败');

  const un2 = `cap${Date.now().toString(36)}`;
  const issued = issueCaptcha(g.player.id);
  const bad = handleAccountOp({ op: '1', pid: g.player.id, un: un2, acode: '9999' === issued.code ? '1111' : '9999' });
  const pb = parse68(bad);
  assert.ok(pb.status < 0, '错误验证码应失败');
});

test('r=66 快速注册：新账号可直接建立并返回登录包', () => {
  const un = `q${Date.now().toString(36)}`;
  const buf = handleLogin({ r: '66', un, pwd: 'fastpw1' });
  assert.equal(buf[0], 66, '响应头 = 66');
  assert.ok(accounts.findByName(un), '账号已创建');
  const again = handleLogin({ r: '66', un, pwd: 'fastpw1' });
  assert.equal(again[0], 66);
});
