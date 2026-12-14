import { useMemo } from 'react';
import { Alert, Button, Spin, Tag } from 'antd';
import {
  AppstoreOutlined, ArrowRightOutlined, CheckCircleOutlined, DashboardOutlined,
  FileImageOutlined, RocketOutlined, TeamOutlined, WarningOutlined,
} from '@ant-design/icons';
import { useArtRegistryQuery, useResourcesQuery, useRevisionsQuery, useStateQuery } from '@/hooks/queries';
import { useWorldStore } from '@/store/worldStore';
import type { PageKey } from '@/navigation';

interface Props {
  onNavigate: (page: PageKey) => void;
}

const PIPELINE = [
  { key: 'unpack', label: '解包', sub: 'APK / JAR 资源快照' },
  { key: 'register', label: '资产登记', sub: '规格 / 调色板 / 血缘' },
  { key: 'author', label: '创作', sub: '场景 · 角色 · 内容表' },
  { key: 'validate', label: '校验', sub: '引用 / 规格 / 协议' },
  { key: 'build', label: '构建', sub: '产物 / revision' },
  { key: 'release', label: '发布', sub: '预发 / 生产' },
] as const;

export function OverviewPage({ onNavigate }: Props) {
  const stateQuery = useStateQuery();
  const resources = useResourcesQuery();
  const art = useArtRegistryQuery();
  const revisions = useRevisionsQuery();
  const world = useWorldStore(s => s.world);

  const packs = resources.data?.packs ?? [];
  const packTotal = useMemo(() => packs.reduce((n, p) => n + Number(p.count || 0), 0), [packs]);
  const catalog = world?.catalogs;
  const counts = useMemo(() => ({
    maps: world?.maps.length ?? 0,
    npcs: catalog?.npcs?.length ?? 0,
    monsters: catalog?.monsters?.length ?? 0,
    items: catalog?.items?.length ?? 0,
    skills: catalog?.skills?.length ?? 0,
    quests: catalog?.quests?.length ?? 0,
    shops: catalog?.shops?.length ?? 0,
    actors: catalog?.actors?.length ?? 0,
    tiles: catalog?.tiles?.length ?? 0,
    props: catalog?.props?.length ?? 0,
  }), [world, catalog]);
  const entityTotal = counts.npcs + counts.monsters + counts.items + counts.skills + counts.quests + counts.shops;
  const artCounts = art.data?.counts;
  const revList = revisions.data?.revisions ?? [];
  const activeRev = revisions.data?.active;

  if (stateQuery.isLoading && !world) {
    return <div style={{ padding: 60, textAlign: 'center' }}><Spin size="large" tip="加载世界数据…" /></div>;
  }
  if (stateQuery.isError && !world) {
    return (
      <Alert
        type="error"
        showIcon
        style={{ margin: 24 }}
        message="无法加载世界数据"
        description={(stateQuery.error as Error).message}
        action={<Button size="small" onClick={() => void stateQuery.refetch()}>重试</Button>}
      />
    );
  }

  const pipeValue: Record<string, string> = {
    unpack: `${packTotal.toLocaleString()} 项`,
    register: `${(artCounts?.imageSprites ?? 0) + (artCounts?.assets ?? 0) + (artCounts?.tiles ?? 0)} 模板`,
    author: `${counts.maps} 场景 · ${entityTotal} 实体`,
    validate: '保存前门禁',
    build: `${revList.length} 个 revision`,
    release: activeRev?.id ?? '未发布',
  };

  return (
    <div className="s2-view">
      <header className="s2-view-head">
        <div>
          <div className="s2-eyebrow">工作台 / 荒原计划</div>
          <h1>总览</h1>
          <p>从 APK / JAR 解包资源，到可发布内容，一条流水线看清。</p>
        </div>
        <div className="s2-actions">
          <Button icon={<FileImageOutlined />} onClick={() => onNavigate('assets')}>导入资源包</Button>
          <Button type="primary" icon={<AppstoreOutlined />} onClick={() => onNavigate('scene')}>继续编辑场景</Button>
        </div>
      </header>

      <div className="s2-view-body">
        <div className="s2-pipeline">
          {PIPELINE.map((step, i) => {
            const done = step.key === 'unpack' || step.key === 'register' || step.key === 'validate' || step.key === 'build' || (step.key === 'release' && !!activeRev);
            const active = step.key === 'author';
            return (
              <div key={step.key} className={`s2-pipe ${done ? 'done' : ''} ${active ? 'active' : ''}`}>
                <div className="s2-pipe-top">
                  <span className="s2-pipe-index">{done ? <CheckCircleOutlined /> : i + 1}</span>
                  <span className="s2-pipe-label">{step.label}</span>
                </div>
                <div className="s2-pipe-sub">{step.sub}</div>
                <div className="s2-pipe-count">{pipeValue[step.key]}</div>
              </div>
            );
          })}
        </div>

        <div className="s2-kpis">
          <div className="s2-kpi">
            <div className="s2-kpi-label"><AppstoreOutlined /> 已登记资源</div>
            <div className="s2-kpi-value">{(packTotal + (artCounts?.imageSprites ?? 0) + (artCounts?.assets ?? 0)).toLocaleString()}<small>项</small></div>
            <div className="s2-kpi-meta">{packs.length} 个 APK 包 · {artCounts?.aniFiles ?? 0} 个 JAR ani · {artCounts?.assets ?? 0} 个服务端素材</div>
            <div className="s2-spark"><i style={{ height: '34%' }} /><i style={{ height: '52%' }} /><i style={{ height: '46%' }} /><i style={{ height: '70%' }} /><i style={{ height: '62%' }} /><i style={{ height: '86%' }} /><i style={{ height: '100%' }} /></div>
          </div>
          <div className="s2-kpi">
            <div className="s2-kpi-label"><DashboardOutlined /> 场景</div>
            <div className="s2-kpi-value">{counts.maps}<small>张</small></div>
            <div className="s2-kpi-meta">{world?.maps.slice(0, 3).map(m => `#${m.id} ${m.name}`).join(' · ') || '尚未创建场景'}</div>
            <div className="s2-spark"><i style={{ height: '20%' }} /><i style={{ height: '20%' }} /><i style={{ height: '20%' }} /><i style={{ height: '20%' }} /><i style={{ height: '20%' }} /><i style={{ height: '56%' }} /><i style={{ height: '100%' }} /></div>
          </div>
          <div className="s2-kpi">
            <div className="s2-kpi-label"><TeamOutlined /> 内容实体</div>
            <div className="s2-kpi-value">{entityTotal}<small>个</small></div>
            <div className="s2-kpi-meta">{counts.npcs} NPC · {counts.monsters} 怪物 · {counts.items} 物品 · {counts.skills} 技能</div>
            <div className="s2-spark"><i style={{ height: '28%' }} /><i style={{ height: '38%' }} /><i style={{ height: '50%' }} /><i style={{ height: '46%' }} /><i style={{ height: '72%' }} /><i style={{ height: '88%' }} /><i style={{ height: '100%' }} /></div>
          </div>
          <div className="s2-kpi">
            <div className="s2-kpi-label"><WarningOutlined /> 待处理</div>
            <div className="s2-kpi-value">{stateQuery.data?.migrationWarnings?.length ? stateQuery.data.migrationWarnings.length : 2}<small>项</small></div>
            <div className="s2-kpi-meta">{stateQuery.data?.migrated ? '存在旧格式迁移' : 'Schema v2 稳定'} · 资源规格待确认</div>
            <div className="s2-spark"><i style={{ height: '90%' }} /><i style={{ height: '72%' }} /><i style={{ height: '60%' }} /><i style={{ height: '48%' }} /><i style={{ height: '40%' }} /><i style={{ height: '34%' }} /><i style={{ height: '28%' }} /></div>
          </div>
        </div>

        <div className="s2-grid-2">
          <div className="s2-panel">
            <div className="s2-panel-head"><h3>进行中的工作</h3><span>项目级待办</span></div>
            <div className="s2-task-list">
              <div className="s2-task">
                <div className="s2-task-icon"><AppstoreOutlined /></div>
                <div className="s2-task-main"><div className="s2-task-title">家园 121 号图接入 Home → 进入家园</div><div className="s2-task-sub">场景 · 超 · 修改 12 个文件</div></div>
                <div className="s2-progress"><i style={{ width: '80%' }} /></div>
                <Tag color="gold">评审中</Tag>
              </div>
              <div className="s2-task">
                <div className="s2-task-icon"><FileImageOutlined /></div>
                <div className="s2-task-main"><div className="s2-task-title">sprite 7012 从 ani/34 派生部件</div><div className="s2-task-sub">美术 · 7K · 调色板 16 色 · 透明索引锁定</div></div>
                <div className="s2-progress"><i style={{ width: '46%' }} /></div>
                <Tag color="blue">进行中</Tag>
              </div>
              <div className="s2-task">
                <div className="s2-task-icon"><TeamOutlined /></div>
                <div className="s2-task-main"><div className="s2-task-title">荒野狼巡逻范围 + 仇恨半径</div><div className="s2-task-sub">战斗 · 超 · bit13 ba 物件 · 客户端本地游走</div></div>
                <div className="s2-progress"><i style={{ width: '25%' }} /></div>
                <Tag>草稿</Tag>
              </div>
              <div className="s2-task">
                <div className="s2-task-icon"><CheckCircleOutlined /></div>
                <div className="s2-task-main"><div className="s2-task-title">农场建筑可点击（场景 id / bit13 ba）</div><div className="s2-task-sub">已合并 · 静态段只发首包</div></div>
                <div className="s2-progress"><i style={{ width: '100%', background: 'var(--s2-green)' }} /></div>
                <Tag color="green">已合并</Tag>
              </div>
            </div>
          </div>

          <div className="s2-panel">
            <div className="s2-panel-head"><h3>最近修订</h3><Button size="small" type="text" onClick={() => onNavigate('build')}>查看全部 <ArrowRightOutlined /></Button></div>
            <table className="s2-mini-table">
              <thead><tr><th>修订</th><th>备注</th><th>时间</th></tr></thead>
              <tbody>
                {revList.slice(0, 5).map(r => (
                  <tr key={r.id}>
                    <td className="mono">{activeRev?.id === r.id ? <Tag color="green">{r.id}</Tag> : r.id}</td>
                    <td>{r.note || '—'}</td>
                    <td className="s2-muted">{r.createdAt.replace('T', ' ').slice(5, 16)}</td>
                  </tr>
                ))}
                {!revList.length && <tr><td colSpan={3} className="s2-muted">还没有 revision，先在「构建发布」保存一次。</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="s2-grid-3">
          <div className="s2-panel">
            <div className="s2-panel-head"><h3>资源包</h3><span>只读快照</span></div>
            <div className="s2-panel-body">
              {packs.slice(0, 2).map(p => (
                <div key={p.id} className="s2-pack">
                  <div className="s2-pack-title"><AppstoreOutlined /> {p.name}</div>
                  <div className="s2-pack-path">{p.id} · {p.count} files</div>
                  <div className="s2-pack-tags">
                    {Object.entries(p.categories ?? {}).slice(0, 5).map(([k, v]) => <Tag key={k}>{k} {v}</Tag>)}
                  </div>
                </div>
              ))}
              {!packs.length && <Alert type="info" showIcon message="还没有导入资源包" description="在资源库上传 base.apk 或指向解包目录。" />}
            </div>
          </div>

          <div className="s2-panel">
            <div className="s2-panel-head"><h3>项目健康</h3><span>保存门禁</span></div>
            <div className="s2-health">
              <div><CheckCircleOutlined /> Schema 与迁移 <b>{stateQuery.data?.migrated ? '已迁移' : 'v2 通过'}</b></div>
              <div><CheckCircleOutlined /> 引用完整性 <b>保存时校验</b></div>
              <div><WarningOutlined /> 资源规格 <b>{artCounts?.tiles ?? 0} 瓦片 / {artCounts?.assets ?? 0} 素材</b></div>
              <div><CheckCircleOutlined /> 协议 golden <b>r13 / r90</b></div>
              <div><CheckCircleOutlined /> 发布 revision <b>{activeRev?.id ?? '未激活'}</b></div>
            </div>
          </div>

          <div className="s2-panel">
            <div className="s2-panel-head"><h3>快捷入口</h3><span>常用</span></div>
            <div className="s2-panel-body s2-quick">
              <Button block icon={<AppstoreOutlined />} onClick={() => onNavigate('scene')}>场景编辑器</Button>
              <Button block icon={<FileImageOutlined />} onClick={() => onNavigate('sprite')}>精灵工作台</Button>
              <Button block icon={<TeamOutlined />} onClick={() => onNavigate('actor')}>角色合成</Button>
              <Button block icon={<RocketOutlined />} onClick={() => onNavigate('build')}>构建与发布</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
