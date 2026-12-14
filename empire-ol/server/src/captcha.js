// 注册验证码（r=69）：生成 4 位数字 PNG + 服务端校验。
//
// 客户端证据：
//   ai.java:6308  r=69&pid=...
//   ai.java:6314  解析 `[69][i16 status][i32 len][len bytes]`，字节交给
//                 `v.a(byte[])` → `Image.createImage(bytes)`（必须是完整图片）
//   bi.java:2012  ai.ae==1 时发 r=69，成功后把图片放进注册 Form
//   bi.java:4340  注册提交把图片输入框内容作为 `acode` 发给 r=68
import zlib from 'node:zlib';

const TTL_MS = 5 * 60_000;
const store = new Map(); // pid -> { code, expiresAt }

// 5x7 数字点阵（每行 5 位）
const DIGITS = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
};

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

/** 画 4 位数字 → 80x28 RGB PNG（无外部依赖）。 */
function renderPng(code, width = 80, height = 28) {
  const rgb = Buffer.alloc(width * height * 3, 0xf2);
  const scale = 3;
  const digitW = 5 * scale;
  const gap = 4;
  const total = code.length * digitW + (code.length - 1) * gap;
  let x = Math.max(2, Math.floor((width - total) / 2));
  const y = Math.floor((height - 7 * scale) / 2);
  for (const ch of code) {
    const rows = DIGITS[ch];
    if (rows) {
      for (let ry = 0; ry < 7; ry++) {
        for (let rx = 0; rx < 5; rx++) {
          if (rows[ry][rx] !== '1') continue;
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
              const px = x + rx * scale + sx;
              const py = y + ry * scale + sy;
              if (px < 0 || px >= width || py < 0 || py >= height) continue;
              const off = (py * width + px) * 3;
              rgb[off] = 0x1a; rgb[off + 1] = 0x1a; rgb[off + 2] = 0x1a;
            }
          }
        }
      }
    }
    x += digitW + gap;
  }
  // 扫描线：每行前 1 字节 filter=0
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let ry = 0; ry < height; ry++) {
    const dst = ry * (width * 3 + 1);
    raw[dst] = 0;
    rgb.copy(raw, dst + 1, ry * width * 3, (ry + 1) * width * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;    // bit depth
  ihdr[9] = 2;    // truecolor
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** 发一张新验证码，返回 { code, png }（code 只给测试/日志，不下发给客户端）。 */
export function issueCaptcha(pid) {
  const code = String(Math.floor(1000 + Math.random() * 9000));
  store.set(String(pid), { code, expiresAt: Date.now() + TTL_MS });
  return { code, png: renderPng(code) };
}

/** 校验并消费验证码；未签发时返回 true（兼容不请求图片的旧流程）。 */
export function verifyCaptcha(pid, input) {
  const key = String(pid);
  const rec = store.get(key);
  if (!rec) return true;
  if (rec.usedAt) return false;         // 已消费：不允许重放
  rec.usedAt = Date.now();
  if (rec.expiresAt < Date.now()) return false;
  return String(input ?? '').trim() === rec.code;
}

/** 测试/调试：读取当前验证码（不消费）。 */
export function peekCaptcha(pid) {
  return store.get(String(pid))?.code || null;
}

export function resetCaptcha() {
  store.clear();
}
