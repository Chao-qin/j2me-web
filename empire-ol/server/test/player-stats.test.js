// 玩家统计纯函数：statsOf/addStats/recordBattle。
import test from 'node:test';
import assert from 'node:assert/strict';
import { statsOf, addStats, recordBattle } from '../src/playerStats.js';

test('statsOf/addStats/recordBattle：只累计胜利，负数归零', () => {
  const p = {};
  assert.deepEqual(statsOf(p), { kills: 0, wins: 0, nationContrib: 0, rep: 0 });
  addStats(p, { wins: 2, kills: 3, nationContrib: 1 });
  assert.deepEqual(statsOf(p), { kills: 3, wins: 2, nationContrib: 1, rep: 0 });
  addStats(p, { wins: -99 });
  assert.equal(statsOf(p).wins, 0, '不会变成负数');
  recordBattle(p, { victory: false, kills: 5 });
  assert.equal(statsOf(p).wins, 0, '失败不计胜场');
  recordBattle(p, { victory: true, kills: 2 });
  assert.equal(statsOf(p).wins, 1);
  assert.equal(statsOf(p).kills, 5);
  recordBattle(p, { victory: true, pvp: true });
  assert.equal(statsOf(p).kills, 6, 'PvP 击杀 +1');
});
