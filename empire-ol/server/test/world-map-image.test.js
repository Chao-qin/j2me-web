// r=90 世界地图素材：支持用原版 PNG 覆盖生成图（EMPIRE_WORLD_MAP_PNG）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  worldMapBackgroundPng, worldMapIconPng, resetWorldMapImageCache,
} from '../src/worldMapImage.js';

function dims(buf) {
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

test('默认生成 720×480 背景 + 24×24 图标（合法 PNG）', () => {
  resetWorldMapImageCache();
  const bg = worldMapBackgroundPng();
  const icon = worldMapIconPng();
  assert.deepEqual([...bg.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.deepEqual(dims(bg), [720, 480]);
  assert.deepEqual(dims(icon), [24, 24]);
});

test('EMPIRE_WORLD_MAP_PNG/ICON_PNG 可注入原版素材；非法文件回退生成图', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wmp-'));
  const bgFile = path.join(dir, 'world.png');
  const iconFile = path.join(dir, 'icon.png');
  const badFile = path.join(dir, 'bad.png');
  resetWorldMapImageCache();
  fs.writeFileSync(bgFile, worldMapBackgroundPng());
  fs.writeFileSync(iconFile, worldMapIconPng());
  fs.writeFileSync(badFile, 'not a png');

  process.env.EMPIRE_WORLD_MAP_PNG = bgFile;
  process.env.EMPIRE_WORLD_MAP_ICON_PNG = iconFile;
  resetWorldMapImageCache();
  assert.deepEqual(worldMapBackgroundPng(), fs.readFileSync(bgFile), '使用注入的背景');
  assert.deepEqual(worldMapIconPng(), fs.readFileSync(iconFile), '使用注入的图标');

  // 非 PNG → 忽略覆盖，回到生成图
  process.env.EMPIRE_WORLD_MAP_PNG = badFile;
  resetWorldMapImageCache();
  assert.deepEqual(dims(worldMapBackgroundPng()), [720, 480]);

  delete process.env.EMPIRE_WORLD_MAP_PNG;
  delete process.env.EMPIRE_WORLD_MAP_ICON_PNG;
  resetWorldMapImageCache();
  fs.rmSync(dir, { recursive: true, force: true });
});