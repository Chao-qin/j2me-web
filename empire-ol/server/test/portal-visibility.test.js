// 传送门可见性 / 可交互性回归。
//
// 现场问题（12-14）：
//   1. 地图上有的 NPC 只剩头顶交互图标、底下没有形象 —— 内容包给了客户端
//      不存在的 sprite(bz)（守林人 sprite=2），或者空任务锚点(8999)被摆进地图。
//   2. 传送门格子上站着战斗怪，门本身又因为 ap 装饰协议不对而不绘制，
//      玩家只能看到一个“战斗 NPC 占位”。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContent, loadContentPack } from '../src/contentPack.js';
import { WorldStore } from '../src/world.js';
import { propSegment } from '../src/protocol.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACK = path.join(HERE, '..', 'content', 'world.v2.json');

function pack() {
  return JSON.parse(fs.readFileSync(PACK, 'utf8'));
}

function store() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'empire-portal-'));
  fs.writeFileSync(path.join(dir, 'world.json'), fs.readFileSync(PACK));
  const w = new WorldStore(dir);
  return { w, cleanup: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

test('内容包：传送门格不被怪物占用，摆放的 NPC 都有可见 sprite', () => {
  const content = pack();
  const r = validateContent(content);
  assert.equal(r.ok, true, r.errors.join('\n'));
  for (const m of content.maps) {
    const pl = m.placements || {};
    const portals = new Set((pl.portals || []).map(p => `${Number(p.x)},${Number(p.y)}`));
    for (const mo of pl.mobs || []) {
      assert.ok(!portals.has(`${Number(mo.x)},${Number(mo.y)}`),
        `地图 ${m.id} 的怪物 ${mo.instanceId} 站在传送门 (${mo.x},${mo.y}) 上`);
    }
    for (const n of pl.npcs || []) {
      const npc = content.catalogs.npcs.find(x => Number(x.id) === Number(n.npcId));
      assert.ok(npc, `地图 ${m.id} 摆放了不存在的 NPC ${n.npcId}`);
      // /ani 1..136 是道具/特效模型（火把、卷轴、刀光），人形在 200 以上；
      // 用 sprite=1 的商人会在地图上显示成“火把/卷轴堆”，不是人物。
      assert.ok(Number(npc.sprite ?? npc.modelId) >= 200,
        `地图 ${m.id} 的 NPC ${npc.id} sprite=${npc.sprite} 不是人形模型`);
    }
  }
});

test('运行时地图：1 号图不再出现 sprite=0 的悬空交互锚点', () => {
  const { w, cleanup } = store();
  try {
    const map = w.getMap(1);
    assert.ok(map.bas.length > 0);
    assert.ok(map.bas.every(b => Number(b.sprite) > 0), 'NPC/物件全部有可见模型');
    assert.ok(!map.bas.some(b => Number(b.id) === 8999), '空任务锚点不进入场景');
    // 任务锚点仍然只作为 bit14 的合并锚点存在，不影响任务定义
    assert.ok(w.getMap(1).quests.length > 0);
  } finally { cleanup(); }
});

test('运行时地图：每个传送门格都没有怪物，且留有 gate 装饰', () => {
  const { w, cleanup } = store();
  try {
    for (const m of w.allMaps()) {
      for (const p of m.portals || []) {
        assert.ok(!(m.mobs || []).some(mo => Number(mo.x) === Number(p.x) && Number(mo.y) === Number(p.y)),
          `地图 ${m.id} 的传送门 (${p.x},${p.y}) 被怪物占用`);
        const gate = w.mapProps(m).some(pr => Number(pr.id) === 9004
          && Number(pr.gx) === Number(p.x) && Number(pr.gy) === Number(p.y));
        assert.ok(gate, `地图 ${m.id} 的传送门 (${p.x},${p.y}) 没有 gate 装饰`);
      }
    }
  } finally { cleanup(); }
});

test('mapProps：PG/旧数据里缺 gate 的传送门会自动补 9004', () => {
  const { w, cleanup } = store();
  try {
    const stale = { id: 999, props: [], portals: [{ x: 3, y: 4 }] };
    const props = w.mapProps(stale);
    assert.ok(props.some(p => p.id === 9004 && p.gx === 3 && p.gy === 4));
  } finally { cleanup(); }
});

test('ap 装饰：co.w 发 ar 模型描述，co.v/co.u 带帧表与 PNG', () => {
  const { w, cleanup } = store();
  try {
    const art = w.propArt(w.getMap(1));
    const gate = art.props.find(p => Number(p.id) === 9004);
    assert.ok(gate, '传送门 9004 有模型描述');
    assert.ok(gate.frames.length >= 1);

    // 按 ar.java:711 的读取顺序解析模型头：
    //   [u8 帧组数] 每组 [u8 kind][i16 子图id]
    //   [u8 动作段数] 每段 [u8 帧数] 每帧 4 字节
    //   [u8 状态段数] 每段 [u8 条数] + 2+2n 字节
    //   [u8 覆盖数] 每条 3 字节
    const model = gate.frames[0].model;
    const nGroups = model[0];
    assert.equal(nGroups, 1, '1 个帧组');
    assert.equal(model[1], 0, '帧组 kind=0');
    const frameId = model.readInt16BE(2);
    assert.ok(frameId >= 20000, '使用服务端分配的帧资源 id');
    let p = 4;
    const nAnims = model[p++];
    assert.equal(nAnims, 1, '1 个动作段');
    const nFrames = model[p++];
    assert.ok(nFrames >= 1, '动作段必须至少 1 帧（0 帧 = 模型不绘制）');
    assert.equal(model[p], 0, '动作组类型与帧组 kind 一致');
    assert.equal(model[p + 1], 1, '帧选择字节与帧表首字节一致');
    p += nFrames * 4;
    const nStates = model[p++];
    assert.equal(nStates, 1, '状态段非空（ar.e 为 null 时 r.a() 直接 return）');
    const nStateRows = model[p++];
    p += 2 + 2 * nStateRows;
    const nOverrides = model[p++];
    p += 3 * nOverrides;
    assert.equal(p, model.length, '模型描述刚好读完（不多不少）');

    const img = art.spriteArt.find(a => Number(a.id) === frameId);
    assert.ok(img, 'co.v/co.u 中有对应帧资源');
    assert.equal(img.v[0], 1, '帧表 1 帧');
    assert.equal(img.v[1], 1, '帧号 1（与动作段第二字节一致）');
    assert.equal(img.u.readUInt32BE(0), 0x89504e47, 'co.u 是 PNG');
    assert.equal(img.v[4], Math.min(255, img.u.readUInt32BE(16)), '帧表宽 = PNG 宽');
    assert.equal(img.v[5], Math.min(255, img.u.readUInt32BE(20)), '帧表高 = PNG 高');

    const seg = propSegment(art.props, art.spriteArt);
    assert.ok(seg.length > 0);
    assert.equal(seg[0] & 0xff, (art.props.length * 2) & 0xff);
  } finally { cleanup(); }
});

test('propSegment：model 载荷替换 PNG，协作 spriteArt 第二段', () => {
  const model = Buffer.from([1, 0, 0x4e, 0x21, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0]);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2]);
  const fr = Buffer.from([1, 1, 0, 0, 2, 2]);
  const b = propSegment(
    [{ id: 9004, frames: [{ j: 1, model }] }],
    [{ id: 20001, v: fr, u: png }],
  );
  assert.equal(b[0], 2);
  assert.equal(b.readInt16BE(1), 9004);
  assert.equal(b.readInt16BE(3), 1 << 1);
  assert.equal(b.readInt16BE(5), model.length);
  assert.deepEqual(b.subarray(7, 7 + model.length), model);
  // 第二段：i16 id + u8 帧表长度 + 帧表 + i16 PNG 长度 + PNG
  let p = 7 + model.length;
  assert.equal(b[p], 1, 'co.v/co.u 记录数');
  assert.equal(b.readInt16BE(p + 1), 20001);
  assert.equal(b[p + 3], fr.length);
  assert.deepEqual(b.subarray(p + 4, p + 4 + fr.length), fr);
  p += 4 + fr.length;
  assert.equal(b.readInt16BE(p), png.length);
  assert.deepEqual(b.subarray(p + 2, p + 2 + png.length), png);
});
