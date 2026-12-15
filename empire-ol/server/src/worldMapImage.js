// r=90 世界地图背景/图标 PNG（服务端下发，客户端 cj 构造里 Image.createImage）。
//
// 协议证据：ai.b(byte[],Vector) @ ai.java:1781-1795 —— flag==1 时再读两个
//   byte[]（short 长度 + 原始字节），bi.java:8119-8123 传给 new cj(...)；
//   cj.java:34-35 用 v.a(byte[]) → Image.createImage(byte[],0,len)。
// 内容包没有原版世界地图素材，这里生成确定性的 PNG，保证客户端拿到
// 有效的背景尺寸（cj.c/cj.d = 图片宽高，节点定位与拖动范围都依赖它）。
//
// 只依赖 Node 内置 zlib，无第三方依赖。
import zlib from 'node:zlib';
import fs from 'node:fs';

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, pixelAt) {
  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 2;   // color type: truecolor RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const off = y * stride;
    raw[off] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixelAt(x, y);
      const p = off + 1 + x * 3;
      raw[p] = r & 0xff; raw[p + 1] = g & 0xff; raw[p + 2] = b & 0xff;
    }
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

let bgCache = null;
let iconCache = null;

/** 测试/运营替换缓存：源文件变化或显式 reset 时重新读取。 */
export function resetWorldMapImageCache() {
  bgCache = null;
  iconCache = null;
}

function readPngOverride(envName) {
  const file = String(process.env[envName] || '').trim();
  if (!file) return null;
  try {
    const buf = fs.readFileSync(file);
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (buf.length < 33 || sig.some((b, i) => buf[i] !== b)) return null;
    if (buf.subarray(12, 16).toString('ascii') !== 'IHDR') return null;
    return buf;
  } catch {
    return null;
  }
}

/** 720×480 的暗色地图底：轻微渐变 + 网格，和节点坐标（0..640/0..380）留边。 */
export function worldMapBackgroundPng() {
  if (bgCache) return bgCache;
  // 优先使用原版素材：EMPIRE_WORLD_MAP_PNG=/path/world.png（PNG 校验通过才用）。
  const override = readPngOverride('EMPIRE_WORLD_MAP_PNG');
  if (override) { bgCache = override; return bgCache; }
  const W = 720, H = 480;
  bgCache = encodePng(W, H, (x, y) => {
    const grid = (x % 60 === 0 || y % 60 === 0);
    const coast = ((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2;
    const base = coast > 0.82 ? [38, 52, 74] : [30, 42, 60];
    const shade = Math.round((y / H) * 10);
    if (grid) return [base[0] + 18, base[1] + 22, base[2] + 28];
    return [base[0] + shade, base[1] + shade, base[2] + shade];
  });
  return bgCache;
}

/** 右上角小图标（cj.java:351 画在 `m-4, 3+ck.a`）。 */
export function worldMapIconPng() {
  if (iconCache) return iconCache;
  const override = readPngOverride('EMPIRE_WORLD_MAP_ICON_PNG');
  if (override) { iconCache = override; return iconCache; }
  const S = 24;
  iconCache = encodePng(S, S, (x, y) => {
    if (x === 0 || y === 0 || x === S - 1 || y === S - 1) return [210, 220, 235];
    const d = Math.hypot(x - 11.5, y - 11.5);
    if (d < 4) return [235, 240, 250];
    if (d < 9) return [40, 110, 180];
    return [22, 34, 52];
  });
  return iconCache;
}