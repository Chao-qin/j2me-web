import type { FastifyInstance } from 'fastify';
import type { WorldV2 } from '@empire/studio-shared';
import { validateWorld } from '@empire/studio-shared';
import type { WorldStore } from './store.js';
import { diffJson, RevisionStore } from './revisions.js';
import { previewR13, previewR90 } from './preview.js';
import { config } from './config.js';

// P0：发布门禁 = validate + 写 revision + 热重载 + r13/r90 冒烟 + diff。
// revision 是文件型快照；回滚就是按快照重写 world.json 再 reload。
// 游戏端 /__admin/reload 默认只允许本机，设置 EMPIRE_ADMIN_TOKEN 后必须带令牌。

interface Golden {
  ok: boolean;
  skipped?: boolean;
  error?: string;
  r13?: { bytes: number; mapId: number; x: number; y: number; dir: number; hex: string };
  r90?: { bytes: number; hex: string };
  at: string;
}

export async function reloadGameServer(): Promise<{ ok: boolean; url?: string; error?: string; response?: unknown }> {
  const bases = [...new Set([
    config.gameServer,
    'http://127.0.0.1:18790',
    'http://127.0.0.1:8910',
  ])].map(s => s.replace(/\/+$/, ''));
  const errors: string[] = [];
  for (const base of bases) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      try {
        const res = await fetch(`${base}/__admin/reload?persist=1`, {
          method: 'POST',
          signal: ctrl.signal,
          headers: config.adminToken ? { 'x-admin-token': config.adminToken } : {},
        });
        const text = await res.text();
        let body: unknown = text;
        try { body = JSON.parse(text); } catch { /* keep text */ }
        if (res.ok) return { ok: true, url: base, response: body };
        errors.push(`${base}: HTTP ${res.status} ${text.slice(0, 160)}`);
      } finally {
        clearTimeout(timer);
      }
    } catch (e) {
      errors.push(`${base}: ${(e as Error).message}`);
    }
  }
  return { ok: false, error: errors.join(' | ') };
}

async function captureGoldens(mapId: number): Promise<Golden> {
  const pid = process.env.EMPIRE_SMOKE_PID || '9001';
  let r90: Golden['r90'];
  let r90Error: string | undefined;
  try {
    const r = await previewR90(String(mapId), pid, { maps: [] } as unknown as WorldV2);
    if (r.bytes > 0) r90 = { bytes: r.bytes, hex: r.hex.slice(0, 256) };
    else r90Error = 'r90 空响应';
  } catch (e) {
    r90Error = (e as Error).message;
  }
  let r13: Golden['r13'];
  let r13Error: string | undefined;
  try {
    const r = await previewR13(String(mapId), '0', pid);
    if (r.head.mapId === mapId && r.bytes > 0) {
      r13 = { bytes: r.bytes, mapId: r.head.mapId, x: r.head.x, y: r.head.y, dir: r.head.dir, hex: r.hex };
    } else {
      r13Error = `r13 头不匹配（map=${r.head.mapId}）`;
    }
  } catch (e) {
    // 没有在线会话时 r13 会返回错误文本；不是发布阻塞项，r90 仍可做冒烟。
    r13Error = (e as Error).message;
  }
  return {
    ok: !!r90,
    skipped: !r90,
    error: r90Error ? `r90: ${r90Error}${r13Error ? `；r13: ${r13Error}` : ''}` : undefined,
    r13,
    r90,
    at: new Date().toISOString(),
  };
}

export async function registerRevisionRoutes(
  app: FastifyInstance,
  store: WorldStore,
  revisions: RevisionStore,
): Promise<void> {
  app.get('/studio/api/revisions', async () => ({
    active: revisions.active(),
    revisions: revisions.list(),
    gameServer: config.gameServer,
  }));

  app.get<{ Params: { id: string } }>('/studio/api/revisions/:id', async (req, reply) => {
    const rev = revisions.get(req.params.id);
    if (!rev) return reply.code(404).send({ error: 'revision 不存在' });
    return rev;
  });

  app.get<{ Querystring: { from?: string; to?: string } }>('/studio/api/revisions/diff', async (req, reply) => {
    const fromId = String(req.query.from ?? '');
    const toId = String(req.query.to ?? 'current');
    const from = fromId && fromId !== 'current' ? revisions.get(fromId)?.state : store.load();
    const to = toId && toId !== 'current' ? revisions.get(toId)?.state : store.load();
    if (!from || !to) return reply.code(404).send({ error: 'from/to revision 不存在' });
    return { from: fromId || 'current', to: toId, diff: diffJson(from, to) };
  });

  app.post<{ Body: { state?: WorldV2; author?: string; note?: string; strict?: boolean; jar?: string } }>(
    '/studio/api/publish',
    async (req, reply) => {
      const state = req.body?.state ?? store.load();
      const strict = !!req.body?.strict;
      const validation = validateWorld(state);
      if (!validation.ok) return reply.code(400).send({ published: false, stage: 'validate', ...validation });

      const beforeState = store.load();
      const mapId = state.maps?.[0]?.id ?? 1;
      const beforeGolden = await captureGoldens(mapId);

      let saved;
      try {
        saved = store.save(state);
      } catch (e) {
        return reply.code(400).send({ published: false, stage: 'save', error: (e as Error).message });
      }
      const revision = revisions.save({
        state: saved.state,
        author: req.body?.author || 'studio',
        note: req.body?.note || '',
        jar: req.body?.jar ?? null,
      });
      const reload = await reloadGameServer();
      const afterGolden = await captureGoldens(mapId);
      const gate = {
        validate: true,
        diffCount: diffJson(beforeState, saved.state).length,
        reload,
        golden: { before: beforeGolden, after: afterGolden, byteIdentical: !!beforeGolden.r13 && !!afterGolden.r13 && beforeGolden.r13.hex === afterGolden.r13.hex },
        ok: reload.ok && afterGolden.ok,
      };
      if (strict && !gate.ok) {
        // 严格门禁失败：把 world.json 写回发布前状态，再 reload，避免线上停在新内容。
        try { store.save(beforeState); await reloadGameServer(); } catch { /* ignore */ }
        return reply.code(502).send({
          published: false,
          stage: 'gate',
          revision,
          gate,
          error: `发布门禁失败：${reload.ok ? 'r13/r90 冒烟未通过' : '游戏端 reload 失败'}`,
        });
      }
      revisions.activate(revision.id, { reload, golden: afterGolden });
      return {
        published: true,
        revision,
        diff: diffJson(beforeState, saved.state),
        gate,
      };
    },
  );

  app.post<{ Params: { id: string }; Body: { note?: string } }>(
    '/studio/api/revisions/:id/rollback',
    async (req, reply) => {
      const rev = revisions.get(req.params.id);
      if (!rev) return reply.code(404).send({ error: 'revision 不存在' });
      const current = store.load();
      const validation = validateWorld(rev.state);
      if (!validation.ok) return reply.code(400).send({ restored: false, stage: 'validate', ...validation });
      const mapId = rev.state.maps?.[0]?.id ?? 1;
      const beforeGolden = await captureGoldens(mapId);
      store.save(rev.state);
      const reload = await reloadGameServer();
      const afterGolden = await captureGoldens(mapId);
      revisions.activate(rev.id, { reload, golden: afterGolden });
      return {
        restored: true,
        revision: rev,
        diff: diffJson(current, rev.state),
        gate: {
          reload,
          golden: { before: beforeGolden, after: afterGolden },
          ok: reload.ok && afterGolden.ok,
        },
        note: req.body?.note ?? null,
      };
    },
  );
}