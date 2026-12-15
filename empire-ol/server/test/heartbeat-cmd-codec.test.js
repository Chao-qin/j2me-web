// 心跳命令块编码：ce.a(byte[]) 对每块调用 ce.d 解压（ce.java:262-282）。
// 任务/背包 builder 返回 12 字节「记录」（type 在 [0]），必须先 compressCeRecord
// 变成 [l 4B][type][fields 7B]，否则客户端把 type 当成 l 的高位 → 命令丢失/错位。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  heartbeatCommands, ceMissionCommand, ceMissionProgress, ceBagAdd, compressCeRecord,
  ceTeamInviteCommand, ceDuelInviteCommand, ceNationInviteCommand,
  ceHandshakeCommand, cePositionCommand, ceStatusCommand,
} from '../src/protocol.js';
import { inflateQueue, decodeCommand } from '../src/commands.js';

function chunksOf(hb) {
  const blobLen = hb.readInt16BE(7);
  let p = 9;
  const out = [];
  while (p < 9 + blobLen) {
    const len = hb[p];
    out.push(hb.subarray(p + 1, p + 1 + len));
    p += 1 + len;
  }
  return out;
}

test('心跳块里的任务/背包命令能被 ce.d 解压（每条 12B 压缩流）', () => {
  const hb = heartbeatCommands(123, [
    compressCeRecord(ceMissionCommand(7, 1001, 2)),
    compressCeRecord(ceMissionProgress(7, 5001, 2)),
    compressCeRecord(ceBagAdd(7, 20001, 3)),
  ]);
  const chunks = chunksOf(hb);
  assert.equal(chunks.length, 3, '三块命令');
  const recs = chunks.map(c => inflateQueue(c).map(decodeCommand)[0]);
  assert.deepEqual(recs.map(r => r.type), [12, 12, 14]);

  assert.equal(recs[0].fields.l, 7, '共享 l = 实体');
  assert.equal(recs[0].fields.m, 2, '任务 mask');
  assert.equal(recs[0].fields.e, 82);
  assert.equal(recs[0].fields.i, 1001, '任务 id');

  assert.equal(recs[1].fields.l, 7);
  assert.equal(recs[1].fields.m, 2, '进度增量');
  assert.equal(recs[1].fields.e, 99);
  assert.equal(recs[1].fields.i, 5001, '目标 id');

  assert.equal(recs[2].fields.l, 7);
  assert.equal(recs[2].fields.m, 20001, '物品 defId');
  assert.equal(recs[2].fields.e, 1);
  assert.equal(recs[2].fields.f, 3, '数量');
});

test('未压缩的 12B 记录不能直接塞心跳（首字节被当成 l）', () => {
  const raw = ceMissionCommand(7, 1001, 2);
  const decodedRaw = inflateQueue(raw).map(decodeCommand)[0];
  // 直接塞：head=[12,0,0,0] → l=0x0c000000，type 读到 l 的最后一字节 7
  assert.equal(decodedRaw.fields.l, 0x0c000000);
  assert.equal(decodedRaw.type, 7);

  const ok = inflateQueue(compressCeRecord(raw)).map(decodeCommand)[0];
  assert.equal(ok.fields.l, 7);
  assert.equal(ok.type, 12);
});

test('type 1/2 压缩成单字节（0xE0/0xF0 | e），与 ce.c 一致', () => {
  const rec1 = Buffer.alloc(12);
  rec1[0] = 1; rec1.writeInt32BE(9, 1); rec1[5] = 5;
  const c1 = compressCeRecord(rec1);
  assert.equal(c1.length, 5);
  assert.deepEqual([...c1], [0, 0, 0, 9, 0xE5]);
  const d1 = inflateQueue(c1).map(decodeCommand)[0];
  assert.equal(d1.type, 1);
  assert.equal(d1.fields.l, 9);
  assert.equal(d1.fields.e, 5);
});
test('全部服务端→客户端 CE builder 都是 ce.d 压缩流（37/40/41/50/4/12/14）', () => {
  const cases = [
    ['team37', ceTeamInviteCommand(11, 22), 37, { l: 11, m: 22 }],
    ['duel40', ceDuelInviteCommand(11, 22), 40, { l: 11, m: 22 }],
    ['nation41', ceNationInviteCommand(11, 22), 41, { l: 11, m: 22 }],
    ['handshake50', ceHandshakeCommand(11, 7, 2, 3), 50, { l: 11, m: 3, e: 2, i: 7 }],
    ['position4', cePositionCommand(11, 5, 6), 4, { l: 11, m: 0, e: 5, f: 6 }],
    ['mission82', compressCeRecord(ceMissionCommand(11, 1001, 2)), 12, { l: 11, m: 2, e: 82, i: 1001 }],
    ['progress99', compressCeRecord(ceMissionProgress(11, 5001, 3)), 12, { l: 11, m: 3, e: 99, i: 5001 }],
    ['bag14', compressCeRecord(ceBagAdd(11, 20001, 4)), 14, { l: 11, m: 20001, e: 1, f: 4 }],
    // type 18：l=实体 id、e=清除标志、f=1buff/2debuff、g=状态、h=数值、i=分钟
    ['status18', compressCeRecord(ceStatusCommand({ pid: 11, kind: 'buff', state: 7, value: 12, minutes: 30 })), 18,
      { l: 11, e: 0, f: 1, g: 7, h: 12, i: 30 }],
  ];
  for (const [name, cmd, type, fields] of cases) {
    const hb = heartbeatCommands(1, [cmd]);
    const chunk = chunksOf(hb)[0];
    const rec = inflateQueue(chunk).map(decodeCommand)[0];
    assert.equal(rec.type, type, `${name} type`);
    for (const [k, v] of Object.entries(fields)) {
      assert.equal(rec.fields[k], v, `${name} fields.${k}`);
    }
  }
});

test('ceHandshakeCommand 走 r=12 内联路径（heartbeatBattleResponse）也能解压', async () => {
  const { heartbeatBattleResponse } = await import('../src/protocol.js');
  const hb = heartbeatBattleResponse(1, 11, 7, 2, 3);
  const rec = inflateQueue(chunksOf(hb)[0]).map(decodeCommand)[0];
  assert.equal(rec.type, 50);
  assert.equal(rec.fields.l, 11);
  assert.equal(rec.fields.e, 2);
  assert.equal(rec.fields.i, 7);
});
