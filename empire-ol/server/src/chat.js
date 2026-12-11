// 聊天审核 + 历史。单进程内存；多实例要换 Redis / 消息队列。
//
// 规则：
//   - 去掉控制字符、压缩空白、限长 200；
//   - EMPIRE_CHAT_BLOCK_WORDS=词1,词2 命中即拒绝（生产建议接更完整的敏感词库）；
//   - 禁言表放 liveops.state.mutes[pid] = until 时间戳。
import { liveops } from './liveopsStore.js';

const MAX_HISTORY_PER_CHANNEL = 200;
const MAX_CHANNELS = 100;
const history = new Map();   // channel -> [{...}]

function blockWords() {
  return String(process.env.EMPIRE_CHAT_BLOCK_WORDS || '')
    .split(',').map(s => s.trim()).filter(Boolean);
}

export function filterChat(raw) {
  const text = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > 200) return { ok: false, reason: 'too_long' };
  const lower = text.toLowerCase();
  const hit = blockWords().find(w => lower.includes(w.toLowerCase()));
  if (hit) return { ok: false, reason: 'blocked', word: hit };
  return { ok: true, text };
}

export function mutedUntil(pid, now = Date.now()) {
  const until = Number(liveops.state.mutes?.[String(pid)] || 0);
  if (!until) return 0;
  if (until <= now) {
    delete liveops.state.mutes[String(pid)];
    liveops.save();
    return 0;
  }
  return until;
}

export function mute(pid, seconds = 600, actor = 'gm') {
  const until = Date.now() + Math.max(1, Math.floor(Number(seconds) || 600)) * 1000;
  if (!liveops.state.mutes) liveops.state.mutes = {};
  liveops.state.mutes[String(pid)] = until;
  liveops.audit({ actor, action: 'mute', pid, detail: { until } });
  liveops.save();
  return { pid: String(pid), until };
}

export function unmute(pid, actor = 'gm') {
  if (liveops.state.mutes?.[String(pid)]) {
    delete liveops.state.mutes[String(pid)];
    liveops.audit({ actor, action: 'unmute', pid });
    liveops.save();
    return true;
  }
  return false;
}

export function record(channel, message) {
  const list = history.get(channel) || [];
  list.push(message);
  if (list.length > MAX_HISTORY_PER_CHANNEL) list.splice(0, list.length - MAX_HISTORY_PER_CHANNEL);
  history.set(channel, list);
  if (history.size > MAX_CHANNELS) {
    const first = history.keys().next().value;
    if (first !== channel) history.delete(first);
  }
}

export function historyOf(channel, limit = 50) {
  const n = Math.max(1, Math.min(MAX_HISTORY_PER_CHANNEL, Number(limit) || 50));
  return (history.get(String(channel)) || []).slice(-n);
}

export function stats() {
  return { channels: history.size, muted: Object.keys(liveops.state.mutes || {}).length };
}
