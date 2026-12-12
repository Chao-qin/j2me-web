import test from 'node:test';
import assert from 'node:assert/strict';
import * as economy from '../src/economy.js';

function withEnv(vars, fn) {
  const prev = {};
  for (const [k, v] of Object.entries(vars)) {
    prev[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = String(v);
  }
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

const BASE_ENV = {
  EMPIRE_DAILY_GOLD_GAIN: undefined,
  EMPIRE_ECONOMY_ENFORCE: undefined,
  EMPIRE_GOLD_LEDGER_CAP: undefined,
  EMPIRE_LEDGER_MAX: undefined,
};

function newPlayer(extra = {}) {
  return { id: 'p1', name: 'E', level: 1, gold: 0, ...extra };
}

test('grantGold/spendGold 返回 ok，并同步 player.gold', () => {
  withEnv(BASE_ENV, () => {
    const p = newPlayer();
    const g = economy.grantGold(p, 100, { reason: 'test' });
    assert.equal(g.ok, true);
    assert.equal(g.entry.delta, 100);
    assert.equal(p.gold, 100);

    const s = economy.spendGold(p, 30, { reason: 'test' });
    assert.equal(s.ok, true);
    assert.equal(s.balance, 70);
    assert.equal(p.gold, 70);

    const bad = economy.spendGold(p, 1000);
    assert.equal(bad.ok, false);
    assert.equal(bad.reason, 'insufficient_gold');
    assert.equal(p.gold, 70);
  });
});

test('每日收入限额默认拒绝，gold 不变且标记 rejected', () => {
  withEnv({ ...BASE_ENV, EMPIRE_DAILY_GOLD_GAIN: '100' }, () => {
    const p = newPlayer();
    const first = economy.grantGold(p, 60, { reason: 'quest' });
    assert.equal(first.ok, true);

    const second = economy.grantGold(p, 60, { reason: 'quest' });
    assert.equal(second.ok, false);
    assert.equal(second.reason, 'daily_limit');
    assert.equal(p.gold, 60, '被拒绝的发放不能入账');
    assert.equal(second.dailyEarned, 60);
    assert.equal(second.cap, 100);

    assert.equal(p.goldRisk.length, 1);
    assert.equal(p.goldRisk[0].rejected, true);

    // 限额内仍可继续发放
    const third = economy.grantGold(p, 40, { reason: 'quest' });
    assert.equal(third.ok, true);
    assert.equal(p.gold, 100);
  });
});

test('EMPIRE_ECONOMY_ENFORCE=0 退回只留痕的旧行为', () => {
  withEnv({ ...BASE_ENV, EMPIRE_DAILY_GOLD_GAIN: '100', EMPIRE_ECONOMY_ENFORCE: '0' }, () => {
    const p = newPlayer();
    assert.equal(economy.grantGold(p, 60).ok, true);
    assert.equal(economy.grantGold(p, 60).ok, true);
    assert.equal(p.gold, 120);
    assert.ok(p.goldRisk.length >= 1);
    assert.notEqual(p.goldRisk.at(-1).rejected, true);
  });
});

test('相同 ref 幂等，不重复占用每日限额', () => {
  withEnv({ ...BASE_ENV, EMPIRE_DAILY_GOLD_GAIN: '100' }, () => {
    const p = newPlayer();
    const a = economy.grantGold(p, 80, { reason: 'mail', ref: 'm1' });
    assert.equal(a.ok, true);
    const b = economy.grantGold(p, 80, { reason: 'mail', ref: 'm1' });
    assert.equal(b.ok, true);
    assert.equal(p.gold, 80);
    assert.equal(p.goldLedger.length, 1);
    assert.equal(economy.grantGold(p, 80, { reason: 'mail', ref: 'm2' }).reason, 'daily_limit');
  });
});

test('账本上限可配置，截断保留 rollup 不丢总额', () => {
  withEnv({ ...BASE_ENV, EMPIRE_GOLD_LEDGER_CAP: '5' }, () => {
    const p = newPlayer();
    for (let i = 0; i < 8; i++) {
      assert.equal(economy.grantGold(p, i + 1, { reason: 'tick', ref: `r${i}` }).ok, true);
    }
    assert.equal(p.gold, 36);
    assert.ok(p.goldLedger.length <= 5, `ledger 应被截断到 5，实际 ${p.goldLedger.length}`);
    assert.equal(p.goldLedger[0].rollup, true);
    assert.equal(p.goldLedger[0].income, 10, '被折叠的 4 笔总额保留在 rollup');
    assert.equal(p.goldLedger[0].count, 4);

    const sum = economy.economySummary(p);
    assert.equal(sum.ledgerLimit, 5);
    assert.equal(sum.income, 36, '截断后 income 仍为全部收入');
    assert.equal(sum.expense, 0);

    const src = economy.goldSources(p, 0);
    assert.equal(src.totalIn, 36);
    assert.equal(src.net, 36);
    // rollup 汇总的是多种 reason 的混合历史，单独成桶；总额仍完整
    assert.equal(src.sources.find(x => x.reason === 'tick').total, 26);
    assert.equal(src.sources.find(x => x.reason === 'ledger_rollup').total, 10);
  });
});

test('goldSources 按 reason 汇总来源与去向', () => {
  withEnv(BASE_ENV, () => {
    const p = newPlayer();
    economy.grantGold(p, 100, { reason: 'quest_reward' });
    economy.grantGold(p, 50, { reason: 'shop_sell' });
    economy.grantGold(p, 30, { reason: 'quest_reward' });
    economy.spendGold(p, 40, { reason: 'shop_buy' });
    economy.spendGold(p, 20, { reason: 'auction_tax' });

    const all = economy.goldSources(p, 0);
    assert.equal(all.totalIn, 180);
    assert.equal(all.totalOut, 60);
    assert.equal(all.net, 120);
    assert.deepEqual(
      all.sources.map(x => [x.reason, x.total]),
      [['quest_reward', 130], ['shop_sell', 50]],
    );
    assert.deepEqual(
      all.sinks.map(x => [x.reason, x.total]),
      [['shop_buy', 40], ['auction_tax', 20]],
    );
    assert.equal(all.byReason.quest_reward.count, 2);
    assert.equal(all.byReason.quest_reward.in, 130);

    // 时间窗口：把一笔旧收入放进 3 天前，默认 1 天窗口看不到
    economy.grantGold(p, 999, { reason: 'old', at: Date.now() - 3 * 86_400_000 });
    assert.equal(economy.goldSources(p, 1).byReason.old, undefined);
    assert.equal(economy.goldSources(p, 7).byReason.old.in, 999);
  });
});

test('transferGold 感知 grant 失败并回滚支出', () => {
  withEnv({ ...BASE_ENV, EMPIRE_DAILY_GOLD_GAIN: '10' }, () => {
    const from = newPlayer({ id: 'a', gold: 100 });
    const to = newPlayer({ id: 'b', gold: 0 });
    // 收款方当日限额 10，转 20 会被拒；from 需回滚
    const r = economy.transferGold(from, to, 20, { ref: 'tr1' });
    assert.equal(r.ok, false);
    assert.equal(r.reason, 'daily_limit');
    assert.equal(from.gold, 100, '支出已回滚');
    assert.equal(to.gold, 0);
  });
});
