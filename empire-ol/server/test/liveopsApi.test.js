import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/index.js';
import { loadConfig } from '../src/config.js';
import { accounts } from '../src/handlers.js';
import { world } from '../src/world.js';
import * as farm from '../src/farm.js';
import * as social from '../src/social.js';

let server;
let base;

before(async () => {
  process.env.EMPIRE_SHOW_RESET_CODE = '1';
  const config = {
    ...loadConfig({}),
    host: '127.0.0.1',
    port: 0,
    publicAddr: '127.0.0.1:0',
    captureRequests: false,
    logLevel: 'silent',
    authRatePerMin: 1000,
    wsRatePerSec: 1000,
  };
  server = createServer(config);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
  delete process.env.EMPIRE_SHOW_RESET_CODE;
});

function unique(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

async function login(un, pwd = 'pw') {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ un, pwd }),
  });
  return { status: res.status, body: await res.json() };
}

async function api(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { status: res.status, body: await res.json() };
}

function newAccountPlayer(prefix, gold = 1000) {
  const un = unique(prefix);
  const acc = accounts.findOrCreate(un, 'pw');
  const p = accounts.createPlayer(acc.uid, `${prefix}角色${Date.now()}${Math.random().toString(36).slice(2, 4)}`).player;
  accounts.updatePlayer(p.id, { gold });
  return { un, acc, p, pid: String(p.id) };
}

test('API 鉴权：无 token 401，非法 pid 403', async () => {
  const a = newAccountPlayer('api-auth');
  const anon = await api(`/api/quests?pid=${a.pid}`);
  assert.equal(anon.status, 401);

  const loginA = await login(a.un);
  const b = newAccountPlayer('api-other');
  const denied = await api(`/api/quests?pid=${b.pid}`, { token: loginA.body.token });
  assert.equal(denied.status, 403);
});

test('商店 API：列表 / 购买 / 出售 / 账本', async () => {
  const a = newAccountPlayer('api-shop');
  const { body: l } = await login(a.un);
  const list = await api(`/api/shop?pid=${a.pid}&map=1`, { token: l.token });
  assert.equal(list.status, 200);
  assert.ok(list.body.shop.length >= 2);
  const price = list.body.shop.find(x => x.defId === 513).price;

  const buy = await api('/api/shop/buy', {
    token: l.token, method: 'POST', body: { pid: a.pid, defId: 513, count: 2 },
  });
  assert.equal(buy.status, 200);
  assert.equal(buy.body.ok, true);
  assert.equal(buy.body.gold, 1000 - price * 2);

  const sell = await api('/api/shop/sell', {
    token: l.token, method: 'POST', body: { pid: a.pid, defId: 513, count: 1 },
  });
  assert.equal(sell.status, 200);
  assert.equal(sell.body.gold, 1000 - price * 2, '出售不再改金币');
  assert.equal(sell.body.copper, 1, '按 bu.B 发 1 铜币');

  const ledger = await api(`/api/ledger?pid=${a.pid}`, { token: l.token });
  assert.equal(ledger.body.ok, true);
  assert.ok(ledger.body.ledger.some(e => e.reason === 'shop_buy'));
});

test('任务 API：接取 → 进度 → 领奖', async () => {
  const a = newAccountPlayer('api-quest');
  const { body: l } = await login(a.un);
  const list = await api(`/api/quests?pid=${a.pid}`, { token: l.token });
  assert.ok(list.body.quests.some(q => q.id === 1001));

  const accept = await api('/api/quests/accept', {
    token: l.token, method: 'POST', body: { pid: a.pid, id: 1001 },
  });
  assert.equal(accept.body.ok, true);
  assert.equal(accept.body.quest.state, 'active');

  const early = await api('/api/quests/claim', {
    token: l.token, method: 'POST', body: { pid: a.pid, id: 1001 },
  });
  assert.equal(early.status, 400);
});

test('邮件 API：管理员补发 → 玩家领取', async () => {
  const admin = newAccountPlayer('api-admin-mail');
  accounts.state.accounts[admin.un].role = 'admin';
  accounts.updatePlayer(admin.p.id, { gold: 0 });
  const { body: al } = await login(admin.un);

  const player = newAccountPlayer('api-mail');
  const { body: pl } = await login(player.un);

  const sent = await api('/api/admin/mail', {
    token: al.token, method: 'POST',
    body: { pid: player.pid, title: '补偿', body: '抱歉', gold: 200, items: [{ defId: 513, count: 1 }] },
  });
  assert.equal(sent.status, 200);
  assert.equal(sent.body.ok, true);

  const inbox = await api(`/api/mail?pid=${player.pid}`, { token: pl.token });
  assert.equal(inbox.body.mail.length, 1);
  const mailId = inbox.body.mail[0].id;

  const claim = await api('/api/mail/claim', {
    token: pl.token, method: 'POST', body: { pid: player.pid, id: mailId },
  });
  assert.equal(claim.status, 200);
  assert.equal(claim.body.result.gold, 200);

  const p = accounts.findPlayer(player.pid);
  assert.equal(Number(p.gold), 1200);
});

test('GM API：发放 / 快照 / 回滚 / 封禁 / 审计', async () => {
  const admin = newAccountPlayer('api-admin-gm');
  accounts.state.accounts[admin.un].role = 'admin';
  const { body: al } = await login(admin.un);
  const target = newAccountPlayer('api-target', 0);

  const grant = await api('/api/admin/grant', {
    token: al.token, method: 'POST',
    body: { pid: target.pid, gold: 500, items: [{ defId: 513, count: 2 }], reason: '测试补发' },
  });
  assert.equal(grant.status, 200);
  assert.equal(accounts.findPlayer(target.pid).gold, 500);

  const snap = await api('/api/admin/snapshot', {
    token: al.token, method: 'POST', body: { pid: target.pid },
  });
  assert.equal(snap.body.ok, true);

  // 再发 100，然后回滚到快照（500）
  await api('/api/admin/grant', {
    token: al.token, method: 'POST', body: { pid: target.pid, gold: 100 },
  });
  assert.equal(accounts.findPlayer(target.pid).gold, 600);

  const rb = await api('/api/admin/rollback', {
    token: al.token, method: 'POST', body: { pid: target.pid, snapshotId: snap.body.snapshot.id },
  });
  assert.equal(rb.body.ok, true);
  assert.equal(accounts.findPlayer(target.pid).gold, 500);

  const ban = await api('/api/admin/ban', {
    token: al.token, method: 'POST', body: { pid: target.pid, banned: true, reason: '测试' },
  });
  assert.equal(ban.body.ok, true);
  assert.equal(accounts.findByName(target.un).banned, true);

  const audit = await api('/api/admin/audit?limit=10', { token: al.token });
  assert.ok(audit.body.audit.some(e => e.action === 'grant'));
  assert.ok(audit.body.audit.some(e => e.action === 'ban'));
  assert.ok(audit.body.audit.some(e => e.action === 'rollback'));

  await api('/api/admin/ban', {
    token: al.token, method: 'POST', body: { pid: target.pid, banned: false },
  });
});

test('GM API：农场点发放 /api/admin/farm/points（客户端无充值入口，只走后台）', async () => {
  const admin = newAccountPlayer('api-admin-farm');
  accounts.state.accounts[admin.un].role = 'admin';
  const { body: al } = await login(admin.un);
  const target = newAccountPlayer('api-target-farm', 0);
  const p = accounts.findPlayer(target.pid);
  assert.equal(farm.create(p, 1).ok, true);

  // 非 admin 不能发放
  const { body: tl } = await login(target.un);
  const denied = await api('/api/admin/farm/points', {
    token: tl.token, method: 'POST', body: { pid: target.pid, points: 100 },
  });
  assert.ok(denied.status === 401 || denied.status === 403, `status=${denied.status} body=${JSON.stringify(denied.body)}`);

  const r = await api('/api/admin/farm/points', {
    token: al.token, method: 'POST',
    body: { pid: target.pid, points: 1500, reason: '测试发放' },
  });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.result.granted, 1500);
  assert.equal(accounts.findPlayer(target.pid).farm.points, 1500);

  // 负数被拒
  const bad = await api('/api/admin/farm/points', {
    token: al.token, method: 'POST', body: { pid: target.pid, points: -1 },
  });
  assert.equal(bad.status, 400);

  // 发放后客户端命令能直接雇守卫
  const hired = farm.hireGuard(accounts.findPlayer(target.pid), 1);
  assert.equal(hired.ok, true, JSON.stringify(hired));
  assert.equal(accounts.findPlayer(target.pid).farm.points, 500);
});

test('GM API：世界状态 /api/admin/status（ce 18，客户端无申请入口）', async () => {
  const admin = newAccountPlayer('api-admin-status');
  accounts.state.accounts[admin.un].role = 'admin';
  const { body: al } = await login(admin.un);
  const target = newAccountPlayer('api-target-status', 0);
  accounts.updatePlayer(target.pid, { mapId: 1 });

  const { body: tl } = await login(target.un);
  const no = await api('/api/admin/status', {
    token: tl.token, method: 'POST', body: { pid: target.pid, kind: 'buff', state: 7, value: 12, minutes: 30 },
  });
  assert.ok(no.status === 401 || no.status === 403, `status=${no.status} body=${JSON.stringify(no.body)}`);

  const on = await api('/api/admin/status', {
    token: al.token, method: 'POST',
    body: { pid: target.pid, kind: 'buff', state: 7, value: 12, minutes: 30 },
  });
  assert.equal(on.status, 200, JSON.stringify(on.body));
  assert.equal(on.body.result.state, 7);
  assert.equal(on.body.result.minutes, 30);
  assert.equal(accounts.findPlayer(target.pid).worldStatus.buff.state, 7);

  // 非法 state 被拒
  const bad = await api('/api/admin/status', {
    token: al.token, method: 'POST', body: { pid: target.pid, kind: 'buff', state: 0 },
  });
  assert.equal(bad.status, 400);

  const off = await api('/api/admin/status', {
    token: al.token, method: 'POST', body: { pid: target.pid, kind: 'buff', clear: true },
  });
  assert.equal(off.status, 200);
  assert.equal(accounts.findPlayer(target.pid).worldStatus.buff, null);

  const audit = await api('/api/admin/audit?limit=20', { token: al.token });
  assert.ok(audit.body.audit.some(e => e.action === 'status_apply'));
  assert.ok(audit.body.audit.some(e => e.action === 'status_clear'));
});

test('GM API：国家等级/声望 /api/admin/nation/meta（r=83 D/t）', async () => {
  const admin = newAccountPlayer('api-admin-nation');
  accounts.state.accounts[admin.un].role = 'admin';
  const { body: al } = await login(admin.un);
  const king = newAccountPlayer('api-nation-king', 0);
  const made = social.createNation(accounts.findPlayer(king.pid), `GM国${Date.now()}`);
  assert.equal(made.ok, true);

  const { body: tl } = await login(king.un);
  const denied = await api('/api/admin/nation/meta', {
    token: tl.token, method: 'POST', body: { nationId: made.nation.id, level: 9, rep: 999 },
  });
  assert.ok(denied.status === 401 || denied.status === 403, `status=${denied.status}`);

  const set = await api('/api/admin/nation/meta', {
    token: al.token, method: 'POST',
    body: { nationId: made.nation.id, level: 9, rep: 4321 },
  });
  assert.equal(set.status, 200, JSON.stringify(set.body));
  assert.equal(set.body.result.level, 9);
  assert.equal(set.body.result.rep, 4321);

  // r=83 mode1 的 D/t 必须反映真实存储值（字段序断言见 nation-overview.test.js）
  const n = social.nationOf(accounts.findPlayer(king.pid));
  assert.equal(n.level, 9);
  assert.equal(n.rep, 4321);

  const audit = await api('/api/admin/audit?limit=20', { token: al.token });
  assert.ok(audit.body.audit.some(e => e.action === 'nation_meta_set'));
});

test('封禁账号登录被拒绝（-115）', async () => {
  const a = newAccountPlayer('api-banned-login');
  accounts.setBanned(a.un, true, '违规');
  const r = await login(a.un);
  assert.equal(r.status, 401);
  assert.equal(r.body.code, -115);
});

test('账号找回：forgot → reset → 新密码登录', async () => {
  const a = newAccountPlayer('api-reset');
  const forgot = await api('/api/auth/forgot', {
    method: 'POST', body: { un: a.un },
  });
  assert.equal(forgot.status, 200);
  assert.ok(forgot.body.code, '开发模式返回验证码');

  const reset = await api('/api/auth/reset', {
    method: 'POST', body: { un: a.un, code: forgot.body.code, pwd: 'newpw' },
  });
  assert.equal(reset.status, 200);
  assert.equal(reset.body.reset, true);

  const bad = await login(a.un, 'pw');
  assert.equal(bad.status, 401);
  const good = await login(a.un, 'newpw');
  assert.equal(good.status, 200);
});

test('账号管理 API：改名 / 改密 / 删角', async () => {
  const a = newAccountPlayer('api-account');
  const { body: l } = await login(a.un);

  const renamed = await api('/api/account/rename', {
    token: l.token, method: 'POST', body: { pid: a.pid, name: `新名字${Date.now()}` },
  });
  assert.equal(renamed.status, 200);
  assert.equal(accounts.findPlayer(a.pid).name, renamed.body.player.name);

  const changed = await api('/api/account/password', {
    token: l.token, method: 'POST', body: { un: a.un, oldPwd: 'pw', newPwd: 'pw22' },
  });
  assert.equal(changed.status, 200);
  assert.equal((await login(a.un, 'pw')).status, 401);
  const relogin = await login(a.un, 'pw22');
  assert.equal(relogin.status, 200);
  // 改密会撤销旧 token，必须用新 token 继续操作
  const oldTokenDenied = await api('/api/me', { token: l.token });
  assert.equal(oldTokenDenied.status, 401);

  const deleted = await api('/api/account/delete', {
    token: relogin.body.token, method: 'POST', body: { pid: a.pid },
  });
  assert.equal(deleted.status, 200);
  assert.equal(accounts.findPlayer(a.pid), null);
});

test('管理员重置账号密码（忘记密码工单处置）', async () => {
  const a = newAccountPlayer('api-reset-admin');
  const admin = newAccountPlayer('api-reset-admin-gm');
  accounts.state.accounts[admin.un].role = 'admin';
  const { body: adl } = await login(admin.un);

  const r = await api('/api/admin/account/reset', {
    token: adl.token, method: 'POST', body: { un: a.un, pwd: 'newpw9' },
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.reset, true);
  assert.equal((await login(a.un, 'pw')).status, 401, '旧密码失效');
  assert.equal((await login(a.un, 'newpw9')).status, 200, '新密码可登录');
});

test('拍卖 API：A 上架 → B 购买', async () => {
  const a = newAccountPlayer('api-auc-a', 100);
  const b = newAccountPlayer('api-auc-b', 1000);
  // 固定价购买按客户端确认窗付 5% 税（银币）
  accounts.updatePlayer(b.pid, { silver: 1_000_000, copper: 1_000_000 });
  const { body: al } = await login(a.un);
  const { body: bl } = await login(b.un);

  // 由后台发一件红宝石，避免依赖初始背包内容
  const admin = newAccountPlayer('api-auc-admin');
  accounts.state.accounts[admin.un].role = 'admin';
  const { body: adl } = await login(admin.un);
  await api('/api/admin/grant', {
    token: adl.token, method: 'POST', body: { pid: a.pid, items: [{ defId: 513, count: 1 }] },
  });

  const sold = await api('/api/auction/sell', {
    token: al.token, method: 'POST', body: { pid: a.pid, defId: 513, count: 1, price: 100 },
  });
  assert.equal(sold.status, 200, JSON.stringify(sold.body));
  const listingId = sold.body.listing.id;

  const list = await api('/api/auction');
  assert.ok(list.body.auctions.some(x => x.id === listingId));

  const buy = await api('/api/auction/buy', {
    token: bl.token, method: 'POST', body: { pid: b.pid, listingId },
  });
  assert.equal(buy.status, 200, JSON.stringify(buy.body));
  assert.equal(accounts.findPlayer(b.pid).gold, 900);
});

test('工单：玩家提交 → 客服回复/关闭', async () => {
  const player = newAccountPlayer('api-ticket');
  const { body: pl } = await login(player.un);
  const created = await api('/api/tickets/create', {
    token: pl.token, method: 'POST', body: { pid: player.pid, title: '卡住了', body: '进不去地图' },
  });
  assert.equal(created.body.ok, true);
  const id = created.body.ticket.id;

  const admin = newAccountPlayer('api-ticket-admin');
  accounts.state.accounts[admin.un].role = 'admin';
  const { body: al } = await login(admin.un);

  const open = await api('/api/admin/tickets?status=open', { token: al.token });
  assert.ok(open.body.tickets.some(t => t.id === id));

  const reply = await api('/api/admin/tickets/reply', {
    token: al.token, method: 'POST', body: { id, text: '请重启客户端' },
  });
  assert.equal(reply.body.ticket.status, 'replied');

  const close = await api('/api/admin/tickets/close', {
    token: al.token, method: 'POST', body: { id },
  });
  assert.equal(close.body.ticket.status, 'closed');
});

test('竞技场 API：两人排队可匹配', async () => {
  const a = newAccountPlayer('api-arena-a');
  const b = newAccountPlayer('api-arena-b');
  const { body: al } = await login(a.un);
  const { body: bl } = await login(b.un);

  const q1 = await api('/api/arena/queue', { token: al.token, method: 'POST', body: { pid: a.pid } });
  assert.equal(q1.body.matched, false);
  const q2 = await api('/api/arena/queue', { token: bl.token, method: 'POST', body: { pid: b.pid } });
  assert.equal(q2.body.matched, true);
  assert.equal(q2.body.opponent.pid, a.pid);
});

test('公会 API：创建 / 加入 / 列表', async () => {
  const a = newAccountPlayer('api-guild-a');
  const b = newAccountPlayer('api-guild-b');
  const { body: al } = await login(a.un);
  const { body: bl } = await login(b.un);

  const created = await api('/api/guilds/create', {
    token: al.token, method: 'POST', body: { pid: a.pid, name: `公会${Date.now()}` },
  });
  assert.equal(created.status, 200);
  const gid = created.body.guild.id;

  const joined = await api('/api/guilds/join', {
    token: bl.token, method: 'POST', body: { pid: b.pid, guildId: gid },
  });
  assert.equal(joined.body.ok, true);
  const all = await api('/api/guilds');
  assert.ok(all.body.guilds.some(g => g.id === gid && g.members.includes(b.pid)));
});

test('邮件一键领取 / 好友申请 / 公会审批 / 技能栏', async () => {
  const a = newAccountPlayer('api-social-a', 0);
  const b = newAccountPlayer('api-social-b', 0);
  const { body: al } = await login(a.un);
  const { body: bl } = await login(b.un);

  // 邮件一键领取
  const admin = newAccountPlayer('api-social-admin');
  accounts.state.accounts[admin.un].role = 'admin';
  const { body: adl } = await login(admin.un);
  for (const title of ['m1', 'm2']) {
    await api('/api/admin/mail', {
      token: adl.token, method: 'POST',
      body: { pid: a.pid, title, body: 'x', gold: 10 },
    });
  }
  const all = await api('/api/mail/claim-all', { token: al.token, method: 'POST', body: { pid: a.pid } });
  assert.equal(all.body.result.count, 2);
  assert.equal(all.body.result.gold, 20);

  // 好友申请 → 接受
  const req = await api('/api/friends/request', {
    token: al.token, method: 'POST', body: { pid: a.pid, targetPid: b.pid },
  });
  assert.equal(req.body.ok, true);
  const accepted = await api('/api/friends/accept', {
    token: bl.token, method: 'POST', body: { pid: b.pid, fromPid: a.pid },
  });
  assert.equal(accepted.body.ok, true);

  // 公会审批
  const created = await api('/api/guilds/create', {
    token: al.token, method: 'POST', body: { pid: a.pid, name: `审批${Date.now()}` },
  });
  const gid = created.body.guild.id;
  await api('/api/guilds/mode', {
    token: al.token, method: 'POST', body: { pid: a.pid, mode: 'approval' },
  });
  const applied = await api('/api/guilds/apply', {
    token: bl.token, method: 'POST', body: { pid: b.pid, guildId: gid },
  });
  assert.equal(applied.body.pending, true);
  const approved = await api('/api/guilds/approve', {
    token: al.token, method: 'POST', body: { pid: a.pid, guildId: gid, targetPid: b.pid },
  });
  assert.equal(approved.status, 200);

  // 技能栏
  const skills = await api(`/api/skills?pid=${a.pid}`, { token: al.token });
  assert.ok(Array.isArray(skills.body.defs));
  assert.ok(skills.body.defs.length >= 10);
});

test('高额补发需要第二人复核', async () => {
  const admin1 = newAccountPlayer('api-appr-1');
  accounts.state.accounts[admin1.un].role = 'admin';
  const admin2 = newAccountPlayer('api-appr-2');
  accounts.state.accounts[admin2.un].role = 'admin';
  const { body: a1 } = await login(admin1.un);
  const { body: a2 } = await login(admin2.un);
  const target = newAccountPlayer('api-appr-target', 0);

  process.env.EMPIRE_GM_APPROVAL_THRESHOLD = '1000';
  try {
    const req = await api('/api/admin/grant', {
      token: a1.token, method: 'POST',
      body: { pid: target.pid, gold: 5000, reason: '大额' },
    });
    assert.equal(req.body.pending, true);
    assert.ok(req.body.approvalId);

    const selfApprove = await api('/api/admin/approvals/approve', {
      token: a1.token, method: 'POST', body: { id: req.body.approvalId },
    });
    assert.equal(selfApprove.status, 400);

    const approve = await api('/api/admin/approvals/approve', {
      token: a2.token, method: 'POST', body: { id: req.body.approvalId },
    });
    assert.equal(approve.status, 200);
    assert.equal(accounts.findPlayer(target.pid).gold, 5000);
  } finally {
    delete process.env.EMPIRE_GM_APPROVAL_THRESHOLD;
  }
});

test('GM 控制台静态页可访问', async () => {
  const res = await fetch(`${base}/gm`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('GM 控制台'));
  assert.ok(html.includes('/api/admin/grant'));
});

test('聊天历史与禁言 API', async () => {
  const p = newAccountPlayer('api-chat');
  const { body: l } = await login(p.un);
  const hist = await api('/api/chat/history?channel=chat:global', { token: l.token });
  assert.equal(hist.status, 200);
  assert.ok(Array.isArray(hist.body.messages));

  const admin = newAccountPlayer('api-chat-admin');
  accounts.state.accounts[admin.un].role = 'admin';
  const { body: al } = await login(admin.un);
  const mute = await api('/api/admin/mute', {
    token: al.token, method: 'POST', body: { pid: p.pid, seconds: 60 },
  });
  assert.equal(mute.body.muted, true);
  const unmute = await api('/api/admin/mute', {
    token: al.token, method: 'POST', body: { pid: p.pid, unmute: true },
  });
  assert.equal(unmute.body.muted, false);
});

test('未知 /api 路径返回 404，不落 /m/h', async () => {
  const res = await fetch(`${base}/api/nope`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.ok, false);
});
