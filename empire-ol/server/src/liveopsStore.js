// 全局运营数据（公会/国家/拍卖/工单/找回/回滚快照/审计）。
//
// 角色自身的数据仍放在 accounts/players；这些跨角色的集合放这里。
// 当前是单进程 JSON 落盘，和账号的 JSON 模式一致；接 PG 后应换成
// guilds/nations/auctions/tickets 等独立表（JSONB + 索引）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIR = process.env.EMPIRE_DATA_DIR || path.join(HERE, '..', '.data');

function emptyState() {
  return {
    guilds: {},      // id -> { id, name, leaderPid, members:[pid], createdAt }
    nations: {},     // id -> { id, name, leaderPid, members:[pid], createdAt }
    auctions: [],    // { id, sellerPid, defId, count, price, createdAt, status }
    tickets: [],     // { id, pid, title, body, status, replies:[], createdAt, updatedAt }
    resets: {},      // un -> { codeHash, expiresAt, createdAt }
    snapshots: {},   // pid -> [{ id, at, player }]
    mutes: {},       // pid -> 禁言截止时间戳
    pvpPairs: {},    // "a:b" -> [交手时间戳]
    season: null,    // { id, name, startsAt, endsAt }
    seasonHistory: [],
    approvals: [],   // 高额补发双人复核：{ id, action, payload, requestedBy, status, at }
    audit: [],       // { id, at, actor, action, pid, detail }
  };
}

export class LiveOpsStore {
  constructor(dataDir = DEFAULT_DIR, fileName = 'liveops.json') {
    this.dir = dataDir;
    this.file = path.join(dataDir, fileName);
    this.state = this.#load();
    this.repo = null;
    this.saveTimer = null;
    this.lastSaveAt = 0;
  }

  /** 注入 PG 仓储：启动读回，写操作防抖落库；失败自动退回 JSON。 */
  async attachRepo(repo) {
    this.repo = repo;
    try {
      const data = await repo.loadLiveOpsState();
      if (data && typeof data === 'object') {
        this.state = { ...emptyState(), ...data };
      } else {
        await repo.saveLiveOpsState(this.state);
      }
    } catch (e) {
      console.warn('[liveops] PG load failed, fallback to JSON:', String(e.message || e));
      this.repo = null;
    }
    return this.stats();
  }

  async flushNow() {
    if (!this.repo) return { skipped: true };
    if (this.saveTimer) { clearTimeout(this.saveTimer); this.saveTimer = null; }
    try {
      await this.repo.saveLiveOpsState(this.state);
      this.lastSaveAt = Date.now();
      return { saved: true };
    } catch (e) {
      console.warn('[liveops] PG save failed:', String(e.message || e));
      return { saved: false, error: String(e.message || e) };
    }
  }

  #load() {
    try {
      const raw = fs.readFileSync(this.file, 'utf8');
      const s = JSON.parse(raw);
      return { ...emptyState(), ...s };
    } catch {
      return emptyState();
    }
  }

  save() {
    if (this.repo) {
      if (this.saveTimer) return true;
      this.saveTimer = setTimeout(() => {
        this.saveTimer = null;
        this.flushNow().catch(() => {});
      }, 200);
      if (typeof this.saveTimer.unref === 'function') this.saveTimer.unref();
      return true;
    }
    try {
      fs.mkdirSync(this.dir, { recursive: true });
      const tmp = `${this.file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2));
      fs.renameSync(tmp, this.file);
      return true;
    } catch {
      return false;
    }
  }

  reset() {
    this.state = emptyState();
    this.save();
  }

  audit({ actor = '', action = '', pid = null, detail = null } = {}) {
    const entry = {
      id: `au_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      at: Date.now(), actor: String(actor || ''), action: String(action || ''),
      pid: pid == null ? null : String(pid), detail,
    };
    this.state.audit.push(entry);
    if (this.state.audit.length > 2000) this.state.audit.splice(0, this.state.audit.length - 2000);
    return entry;
  }

  stats() {
    return {
      guilds: Object.keys(this.state.guilds).length,
      nations: Object.keys(this.state.nations).length,
      auctions: this.state.auctions.filter(a => a.status === 'open').length,
      tickets: this.state.tickets.filter(t => t.status === 'open').length,
      snapshots: Object.values(this.state.snapshots).reduce((n, list) => n + list.length, 0),
      audit: this.state.audit.length,
    };
  }
}

export const liveops = new LiveOpsStore();
