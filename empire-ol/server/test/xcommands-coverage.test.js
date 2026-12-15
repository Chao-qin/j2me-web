// 客户端 x 命令覆盖：t4/反编译里出现的 x* 命令，客户端→服务端的每一条都必须
// 被 xcommands 接住（handled=true），不能静默落到聊天广播。
//
// 方向说明（证据）：
//   - xalter* / xreset* / xfullupdate* / xenter* / xnewtopic / xenter_farm
//     是**服务端→客户端**推送（bi.java:19216-19228、19503/19540），不在此列表；
//   - 其余 x* 都能在 decompiled/bi.java 找到 `bi.e("x...")` 或 `ai.f("x...")`
//     的请求构造点。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';

const CLIENT_COMMANDS = [
  'xachievereward 1', 'xapplymatch 1', 'xbind_email a@b.c', 'xbuysoldier 900001',
  'xcombinepet 0', 'xcontribute money1 1', 'xcountryaccept 1', 'xcountryacceptinvite 1',
  'xcountrybuild 0 53', 'xcountrybuilingremove 53', 'xcountrycreate 测试国',
  'xcountrydegraderank 1', 'xcountrydismiss', 'xcountryjoin 1', 'xcountrykick 1',
  'xcountryleave', 'xcountrymodify taxRate 0.1', 'xcountryupgrade 53',
  'xcountryupgraderank 1', 'xcoupon TEST', 'xdeletecombinepet 0',
  'xexchangemoney1to2 1', 'xexchangemoney1to3 1', 'xexchangemoney2to3 1',
  'xfarmcreate 1', 'xfarmdelete', 'xfarmguarder 1', 'xfarmharvest 0',
  'xfarmproduce 0 1', 'xfarmsteal 0', 'xfarmupgrade 0 1', 'xhome_bless 1',
  'xhome_get_item 1', 'xhome_register', 'xhome_upgrade1', 'xhome_upgrade2',
  'xhomestore_get 1', 'xhomestore_put 20 20001', 'xinfo m 1', 'xjoinworldwar 1 2026-01-01',
  'xnewmail', 'xopencountry 测试国', 'xpackup 0', 'xpetname 小狼', 'xread_mail 1',
  'xrecoversoldier 1', 'xrecycle 0', 'xrecyclesoldier 1', 'xrelationadd friend 1',
  'xrelationdel friend 1', 'xremovesoldier 1', 'xrentplayer 1', 'xsettitle 1',
  'xsoldierjoin 1', 'xsoldierkick 1', 'xthrone 1', 'xwedding_apply 1099 1',
  'xwedding_candy', 'xwedding_invite 1', 'xwedding_ready', 'xwedding_restart',
  'xwedding_start', 'xwedding_vows',
];

test('客户端 x 命令全部被路由接住（handled=true）', () => {
  const t = `xcmd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const p = accounts.createPlayer(`uid-${t}`, `令${t.slice(-6)}`, {}).player;
  const deps = () => ({ resolvePlayer: id => accounts.findPlayer(String(id)), players: accounts.state.players || [] });
  const missing = [];
  for (const cmd of CLIENT_COMMANDS) {
    const r = dispatchXCommand(p, cmd, deps());
    if (!r || r.handled !== true) missing.push(cmd);
  }
  assert.deepEqual(missing, [], `未接住的命令：${missing.join(', ')}`);
});

test('未知 x 命令被标记 unknown_command（handled=true 以免当聊天广播）', () => {
  const t = `xcmd2-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const p = accounts.createPlayer(`uid-${t}`, `令${t.slice(-6)}`, {}).player;
  const r = dispatchXCommand(p, 'xdefinitely_not_a_command 1', {});
  assert.equal(r.handled, true);
  assert.equal(r.result.reason, 'unknown_command');
});