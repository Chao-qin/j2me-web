// 极简滑动窗口限流：单进程内存，够本地/单实例用。
// 多实例部署时需要换成 Redis（INCR + EXPIRE 或令牌桶）。
export class RateLimiter {
  constructor({ windowMs = 60_000, max = 60, now = () => Date.now() } = {}) {
    this.windowMs = windowMs;
    this.max = max;
    this.now = now;
    this.hits = new Map();   // key -> number[]（时间戳）
  }

  #prune(key, now) {
    const list = this.hits.get(key);
    if (!list) return null;
    const cutoff = now - this.windowMs;
    while (list.length && list[0] <= cutoff) list.shift();
    if (!list.length) {
      this.hits.delete(key);
      return null;
    }
    return list;
  }

  /** @returns {{ok:boolean, remaining:number, retryAfterMs:number}} */
  hit(key, cost = 1) {
    const k = String(key ?? '');
    const now = this.now();
    const list = this.#prune(k, now) || [];
    if (list.length + cost > this.max) {
      const retryAfterMs = Math.max(0, this.windowMs - (now - list[0]));
      return { ok: false, remaining: 0, retryAfterMs };
    }
    for (let i = 0; i < cost; i += 1) list.push(now);
    this.hits.set(k, list);
    return { ok: true, remaining: this.max - list.length, retryAfterMs: 0 };
  }

  reset(key) {
    this.hits.delete(String(key ?? ''));
  }

  stats() {
    return { keys: this.hits.size };
  }
}
