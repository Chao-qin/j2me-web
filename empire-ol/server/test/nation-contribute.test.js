// 国家贡献（xcontribute <money1|money2|money3|wood|rock|iron> <数量>）。
//
// 客户端证据：
//   bi.java:13345-13360  国家菜单「贡献」→ 选 金/银/铜/木/石/铁 后预填
//                        `xcontribute <av.Z[i]> `（av.java:1635 =
//                        money1/money2/money3/wood/rock/iron）。
//   字符串 1265 / zh 265：每贡献 1 金币 +1 点贡献，每 20 银两 +1 点。
//   1 银 = 100 铜（economy.EXCHANGE_RATES）→ 2000 铜 +1 点（按汇率折算）。
//   r=83 mode1：u=国家金币(treasury)、v=国库银两、w=国家货币(铜)。
import test from 'node:test';
import assert from 'node:assert/strict';
import { accounts, handleNationText } from '../src/handlers.js';
import { dispatchXCommand } from '../src/xcommands.js';
import * as social from '../src/social.js';
import { statsOf } from '../src/playerStats.js';

function newPlayer(tag, money = {}) {
  const t = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const p = accounts.createPlayer(`uid-${t}`, `献${t.slice(-6)}`, {}).player;
  accounts.updatePlayer(p.id, { gold: money.gold ?? 0, silver: money.silver ?? 0, copper: money.copper ?? 0 });
  return accounts.findPlayer(p.id);
}
const deps = () => ({ resolvePlayer: id => accounts.findPlayer(id), players: accounts.state.players || [] });

function overviewOf(pid) {
  const buf = handleNationText({ pid: String(pid), type: '1' });
  let p = 1 + 1 + 2 + 4;             // head/mode/status/a
  const u8 = () => buf.readUInt8(p++);
  const i32 = () => { const v = buf.readInt32BE(p); p += 4; return v; };
  const utf = () => { const n = buf.readUInt16BE(p); p += 2; const s = buf.subarray(p, p + n).toString('utf8'); p += n; return s; };
  u8(); utf(); utf();
  const t = i32(), u = i32(), v = i32(), w = i32();
  return { t, u, v, w };
}

test('xcontribute money1：1 金 = 1 点贡献，进国库并累计 c(95)', () => {
  const p = newPlayer('contrib-g', { gold: 1000 });
  const c = social.createNation(p, `献国${Date.now() % 100000}`);
  assert.equal(c.ok, true, JSON.stringify(c));

  const r = dispatchXCommand(p, 'xcontribute money1 100', deps());
  assert.equal(r.result.ok, true, JSON.stringify(r.result));
  assert.equal(r.result.points, 100);
  assert.equal(r.result.spent, 100);
  assert.equal(r.result.gold, 900, '扣 100 金');
  assert.equal(statsOf(accounts.findPlayer(p.id)).nationContrib, 100);
  assert.equal(social.nationOf(accounts.findPlayer(p.id)).treasury, 100, '国家金币 +100');

  const o = overviewOf(p.id);
  assert.equal(o.u, 100, 'r=83 u = 国家金币');
});

test('xcontribute money2/money3：20 银 / 2000 铜 = 1 点，进国库银/铜', () => {
  const p = newPlayer('contrib-sc', { silver: 100, copper: 5000 });
  assert.equal(social.createNation(p, `币国${Date.now() % 100000}`).ok, true);

  const s = dispatchXCommand(p, 'xcontribute money2 40', deps());
  assert.equal(s.result.ok, true, JSON.stringify(s.result));
  assert.equal(s.result.points, 2);
  assert.equal(accounts.findPlayer(p.id).silver, 60);
  assert.equal(social.nationOf(accounts.findPlayer(p.id)).silver, 40);

  const c = dispatchXCommand(p, 'xcontribute money3 3000', deps());
  assert.equal(c.result.ok, true, JSON.stringify(c.result));
  assert.equal(c.result.points, 1);
  // 3000 铜按 2000/点 → 1 点，实扣 2000，余 1000
  assert.equal(accounts.findPlayer(p.id).copper, 3000);
  assert.equal(social.nationOf(accounts.findPlayer(p.id)).copper, 2000);
  assert.equal(statsOf(accounts.findPlayer(p.id)).nationContrib, 3, '2 + 1');

  const o = overviewOf(p.id);
  assert.equal(o.v, 40, 'r=83 v = 国库银两');
  assert.equal(o.w, 2000, 'r=83 w = 国家货币（铜）');
});

test('xcontribute 边界：银不够 / 木材无玩家库存 / 未入国', () => {
  const p = newPlayer('contrib-bad', { silver: 10 });
  assert.equal(social.createNation(p, `边国${Date.now() % 100000}`).ok, true);

  const poor = social.contribute(p, 'money2', 40);
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'insufficient_silver');
  assert.equal(accounts.findPlayer(p.id).silver, 10, '失败不扣银');

  const wood = social.contribute(p, 'wood', 20);
  assert.equal(wood.ok, false);
  assert.equal(wood.reason, 'unsupported_resource', '木材/石材/铁矿暂无玩家侧库存');

  const outsider = newPlayer('contrib-out');
  assert.equal(social.contribute(outsider, 'money1', 10).reason, 'not_in_nation');
});