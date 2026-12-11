// 账号找回验证码：15 分钟一次性，存 sha256 哈希而不是明文。
//
// 开发/内网联调可以打开 EMPIRE_SHOW_RESET_CODE=1 直接回码；
// 生产应把 issue 的结果接短信/邮件网关，绝不回传给调用方。
import crypto from 'node:crypto';
import { liveops } from './liveopsStore.js';

export const RESET_TTL_MS = 15 * 60 * 1000;

function hash(un, code) {
  return crypto.createHash('sha256').update(`${un}:${code}`).digest('hex');
}

export function issueResetCode(un) {
  const name = String(un || '').trim();
  if (!name) return null;
  const code = String(Math.floor(100000 + Math.random() * 900000));
  liveops.state.resets[name] = {
    codeHash: hash(name, code),
    createdAt: Date.now(),
    expiresAt: Date.now() + RESET_TTL_MS,
  };
  liveops.save();
  return { un: name, code, expiresAt: liveops.state.resets[name].expiresAt };
}

/** 校验并消费验证码；成功返回 true。 */
export function consumeResetCode(un, code) {
  const name = String(un || '').trim();
  const rec = liveops.state.resets[name];
  if (!rec) return false;
  if (Date.now() > Number(rec.expiresAt)) {
    delete liveops.state.resets[name];
    liveops.save();
    return false;
  }
  if (hash(name, String(code ?? '').trim()) !== rec.codeHash) return false;
  delete liveops.state.resets[name];
  liveops.save();
  return true;
}
