// WebSocket 在线状态 / 订阅中心。
//
// 连接对象由 wsGateway 创建，约定包含：
//   id, session:{uid,un,pid,role}, send(objOrString), subscriptions:Set<string>
//
// 当前是单进程内存；多实例时把 broadcast 换成 Redis pub/sub，
// byPid 只保留本网关连接，跨网关在线状态由 presence service 汇总。
export class PresenceHub {
  constructor() {
    this.conns = new Map();       // conn.id -> conn
    this.byPid = new Map();       // pid(String) -> Set<conn>
    this.channels = new Map();    // channel -> Set<conn>
  }

  add(conn) {
    if (!conn?.id) return;
    this.conns.set(conn.id, conn);
    if (!conn.subscriptions) conn.subscriptions = new Set();
    this.#bindPid(conn);
  }

  #bindPid(conn) {
    const pid = conn?.session?.pid == null ? null : String(conn.session.pid);
    if (!pid) return;
    if (conn.boundPid && conn.boundPid !== pid) this.#unbindPid(conn);
    conn.boundPid = pid;
    if (!this.byPid.has(pid)) this.byPid.set(pid, new Set());
    this.byPid.get(pid).add(conn);
  }

  #unbindPid(conn) {
    const pid = conn?.boundPid;
    if (!pid) return;
    const set = this.byPid.get(pid);
    if (set) {
      set.delete(conn);
      if (!set.size) this.byPid.delete(pid);
    }
    conn.boundPid = null;
  }

  /** 登录/选角后把连接绑定到 pid。 */
  bindPid(conn, pid) {
    if (!conn) return;
    conn.session = conn.session || {};
    conn.session.pid = pid == null ? null : String(pid);
    this.#bindPid(conn);
  }

  remove(conn) {
    if (!conn?.id) return;
    this.#unbindPid(conn);
    for (const ch of [...(conn.subscriptions || [])]) this.unsubscribe(conn, ch);
    this.conns.delete(conn.id);
  }

  subscribe(conn, channel) {
    const ch = String(channel || '').trim();
    if (!ch) return false;
    if (!this.channels.has(ch)) this.channels.set(ch, new Set());
    this.channels.get(ch).add(conn);
    conn.subscriptions?.add(ch);
    return true;
  }

  unsubscribe(conn, channel) {
    const ch = String(channel || '').trim();
    if (!ch) return false;
    const set = this.channels.get(ch);
    if (set) {
      set.delete(conn);
      if (!set.size) this.channels.delete(ch);
    }
    conn?.subscriptions?.delete(ch);
    return true;
  }

  /** 向频道广播；返回实际发送的连接数。 */
  broadcast(channel, message, { except = null } = {}) {
    const set = this.channels.get(String(channel || ''));
    if (!set?.size) return 0;
    const payload = typeof message === 'string' ? message : JSON.stringify(message);
    let n = 0;
    for (const conn of set) {
      if (except && conn === except) continue;
      try {
        conn.send(payload);
        n += 1;
      } catch { /* 连接已断，remove 会清理 */ }
    }
    return n;
  }

  onlineCount() {
    let n = 0;
    for (const set of this.byPid.values()) n += set.size;
    return n;
  }

  onlinePids() {
    return [...this.byPid.keys()];
  }

  stats() {
    return {
      connections: this.conns.size,
      pids: this.byPid.size,
      channels: this.channels.size,
      online: this.onlineCount(),
    };
  }
}

export const presence = new PresenceHub();
