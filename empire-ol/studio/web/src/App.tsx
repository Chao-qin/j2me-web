import { useEffect, useMemo, useState } from 'react';
import { App as AntApp, Button, Input, Modal, Spin, Tag, Tooltip } from 'antd';
import {
  ApartmentOutlined, AppstoreOutlined, EnvironmentOutlined, DashboardOutlined,
  PictureOutlined, RedoOutlined, RocketOutlined, SaveOutlined,
  SearchOutlined, SettingOutlined, TeamOutlined, UndoOutlined,
} from '@ant-design/icons';
import type { ValidationResult, WorldV2 } from '@empire/studio-shared';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OverviewPage } from '@/pages/OverviewPage';
import { AssetsPage } from '@/pages/AssetsPage';
import { ScenePage } from '@/pages/ScenePage';
import { SpritePage } from '@/pages/SpritePage';
import { ActorStudioPage } from '@/pages/ActorStudioPage';
import { ContentPage } from '@/pages/ContentPage';
import { BuildPage } from '@/pages/BuildPage';
import { useBrandingQuery, useMetaQuery, useSaveMutation, useStateQuery } from '@/hooks/queries';
import { useWorldStore } from '@/store/worldStore';
import { PAGE_DESC, PAGE_KEYS, PAGE_MENU, PAGE_TITLES, type PageKey } from '@/navigation';

const PAGE_ICONS: Record<PageKey, React.ReactNode> = {
  overview: <DashboardOutlined />,
  assets: <AppstoreOutlined />,
  scene: <EnvironmentOutlined />,
  sprite: <PictureOutlined />,
  actor: <TeamOutlined />,
  content: <ApartmentOutlined />,
  build: <RocketOutlined />,
};

const WORLD_PAGES: PageKey[] = ['scene', 'actor', 'content', 'build'];

function parsePage(): PageKey {
  const key = window.location.hash.replace(/^#\/?/, '').split('/')[0] as PageKey;
  return PAGE_KEYS.includes(key) ? key : 'overview';
}

interface CmdItem {
  key: string;
  group: '跳转' | '动作';
  label: string;
  desc: string;
  icon: React.ReactNode;
  run: () => void;
}

export default function App() {
  const { message, notification } = AntApp.useApp();
  const stateQuery = useStateQuery();
  const brandingQuery = useBrandingQuery();
  const brand = brandingQuery.data;
  useMetaQuery();

  const world = useWorldStore(s => s.world);
  const dirty = useWorldStore(s => s.dirty);
  const init = useWorldStore(s => s.init);
  const markSaved = useWorldStore(s => s.markSaved);
  const save = useSaveMutation();
  const undo = useWorldStore(s => s.undo);
  const redo = useWorldStore(s => s.redo);
  const canUndo = useWorldStore(s => s.past.length > 0);
  const canRedo = useWorldStore(s => s.future.length > 0);

  const [page, setPage] = useState<PageKey>(() => parsePage());
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);

  const go = (key: PageKey) => {
    setPage(key);
    if (window.location.hash !== `#/${key}`) window.location.hash = `/${key}`;
  };

  useEffect(() => {
    const onHash = () => {
      const key = parsePage();
      setPage(key);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (stateQuery.data && !useWorldStore.getState().world) init(stateQuery.data.state);
  }, [stateQuery.data, init]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  // 品牌配置 → CSS 变量 / 标题 / favicon。
  useEffect(() => {
    if (!brand?.theme) return;
    const root = document.documentElement;
    const map: Record<string, string | undefined> = {
      '--brand-primary': brand.theme.primary,
      '--brand-accent': brand.theme.accent,
      '--brand-bg': brand.theme.background,
      '--brand-surface': brand.theme.surface,
      '--brand-text': brand.theme.text,
      '--brand-muted': brand.theme.muted,
    };
    for (const [key, value] of Object.entries(map)) if (value) root.style.setProperty(key, value);
  }, [brand]);

  useEffect(() => {
    if (!brand) return;
    document.title = `${brand.studio.name} · ${brand.product.fullName}`;
    const href = brand.assets.favicon;
    if (!href) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = href;
  }, [brand]);

  const showValidation = (r: ValidationResult) => {
    notification.warning({
      message: `保存被拒绝：${r.errors.length} 个错误`,
      description: (
        <div>
          {r.errors.slice(0, 6).map(e => <div key={`${e.path}-${e.msg}`}>{e.path} — {e.msg}</div>)}
          {r.errors.length > 6 && <div>…共 {r.errors.length} 条，去「构建发布」查看全部</div>}
        </div>
      ),
      duration: 8,
    });
  };

  const onSave = async () => {
    if (!world) { message.warning('世界数据还没加载'); return; }
    try {
      const r = await save.mutateAsync(world as WorldV2);
      if (r.saved) {
        markSaved();
        message.success(`已保存${r.backup ? `，备份 ${r.backup}` : ''}`);
      } else {
        showValidation(r);
      }
    } catch (e) {
      const data = (e as { data?: ValidationResult }).data;
      if (data?.errors) showValidation(data);
      else message.error(`保存失败：${(e as Error).message}`);
    }
  };

  const cmdItems = useMemo<CmdItem[]>(() => {
    const jumps: CmdItem[] = PAGE_KEYS.map(k => ({
      key: `go:${k}`,
      group: '跳转',
      label: PAGE_TITLES[k],
      desc: PAGE_DESC[k],
      icon: PAGE_ICONS[k],
      run: () => go(k),
    }));
    const actions: CmdItem[] = [
      {
        key: 'act:save', group: '动作', label: '保存世界数据', desc: '校验 → 备份 → 原子写入 world.json',
        icon: <SaveOutlined />, run: () => void onSave(),
      },
      {
        key: 'act:refresh', group: '动作', label: '刷新世界数据', desc: '重新读取 world.json 与迁移结果',
        icon: <UndoOutlined />, run: () => void stateQuery.refetch(),
      },
      {
        key: 'act:build', group: '动作', label: '打开构建发布', desc: 'revision / reload / 冒烟 / 回滚',
        icon: <RocketOutlined />, run: () => go('build'),
      },
    ];
    return [...jumps, ...actions];
  }, [stateQuery, world]);

  const filteredCmd = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return cmdItems;
    return cmdItems.filter(i => `${i.label} ${i.desc}`.toLowerCase().includes(q));
  }, [cmdItems, cmdQuery]);

  const openCmd = () => {
    setCmdQuery('');
    setCmdIndex(0);
    setCmdOpen(true);
  };
  const runCmd = (item?: CmdItem) => {
    if (!item) return;
    setCmdOpen(false);
    item.run();
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT' || target?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(open => !open);
        return;
      }
      if (cmdOpen) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (typing) return;
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
      }
      if (typing) return;
      if (/^[1-7]$/.test(e.key)) go(PAGE_KEYS[Number(e.key) - 1]);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [cmdOpen, undo, redo]);

  const needsWorld = WORLD_PAGES.includes(page);
  const worldLoading = needsWorld && (stateQuery.isLoading || !world);
  const worldError = needsWorld && stateQuery.isError && !world;

  const content = () => {
    if (worldError) {
      return (
        <div className="s2-center-state">
          <Tag color="red">世界数据加载失败</Tag>
          <p>{(stateQuery.error as Error).message}</p>
          <Button onClick={() => void stateQuery.refetch()}>重试</Button>
        </div>
      );
    }
    if (worldLoading) {
      return <div className="s2-center-state"><Spin size="large" /><p>加载 world.json…</p></div>;
    }
    switch (page) {
      case 'overview': return <OverviewPage onNavigate={go} />;
      case 'assets': return <AssetsPage onNavigate={go} />;
      case 'scene': return <ScenePage />;
      case 'sprite': return <SpritePage />;
      case 'actor': return <ActorStudioPage onNavigate={go} />;
      case 'content': return <ContentPage onNavigate={go} />;
      case 'build': return <BuildPage />;
      default: return null;
    }
  };

  const pageHint = page === 'sprite'
    ? '美术草稿在页内保存'
    : dirty
      ? '有未保存改动'
      : '数据已同步';

  return (
    <div className="s2-app">
      <header className="s2-topbar">
        <button className="s2-brand" onClick={() => go('overview')} title="创作台首页">
          <img src={brand?.assets.logoMark ?? '/studio/branding/logo-mark.svg'} alt="" />
          <span className="s2-brand-name">{brand?.product.name ?? '王者帝国'}</span>
          <span className="s2-brand-sub">创作台</span>
        </button>

        <button className="s2-project" onClick={openCmd} title="项目切换 / 命令面板">
          <span>荒原计划</span>
          <span className="s2-mono">v0.9.3</span>
        </button>
        <span className="s2-env">预发 PRE</span>

        <button className="s2-search" onClick={openCmd}>
          <SearchOutlined />
          <span className="s2-search-text">搜索资源、场景、命令…</span>
          <kbd>⌘K</kbd>
        </button>

        <div className="s2-top-right">
          <span className={`s2-sync ${dirty ? 'warn' : 'ok'}`}><i />{pageHint}</span>
          <Tooltip title="撤销 (⌘Z)">
            <Button size="small" type="text" icon={<UndoOutlined />} disabled={!canUndo} onClick={undo} />
          </Tooltip>
          <Tooltip title="重做 (⇧⌘Z)">
            <Button size="small" type="text" icon={<RedoOutlined />} disabled={!canRedo} onClick={redo} />
          </Tooltip>
          <Button size="small" type="primary" icon={<SaveOutlined />} loading={save.isPending} onClick={() => void onSave()}>
            保存
          </Button>
          <div className="s2-avatar" title="超 · 发布者">超</div>
        </div>
      </header>

      <div className="s2-shell">
        <nav className="s2-rail">
          {PAGE_KEYS.map(k => (
            <button
              key={k}
              className={`s2-rail-btn ${page === k ? 'active' : ''}`}
              onClick={() => go(k)}
              title={PAGE_TITLES[k]}
            >
              {PAGE_ICONS[k]}
              <span>{PAGE_MENU[k]}</span>
            </button>
          ))}
          <div className="s2-rail-spacer" />
          <button className="s2-rail-btn" title="工作区设置" onClick={() => message.info('设置：资源目录 / 团队成员 / 发布权限')}>
            <SettingOutlined />
            <span>设置</span>
          </button>
        </nav>

        <main className="s2-main">
          <ErrorBoundary key={page}>{content()}</ErrorBoundary>
        </main>
      </div>

      <Modal
        open={cmdOpen}
        onCancel={() => setCmdOpen(false)}
        footer={null}
        width={640}
        closable={false}
        destroyOnClose
        className="s2-cmd-modal"
        styles={{ body: { padding: 0 } }}
      >
        <div className="s2-cmd-input">
          <SearchOutlined />
          <Input
            variant="borderless"
            autoFocus
            placeholder="输入命令、场景或资源…"
            value={cmdQuery}
            onChange={e => { setCmdQuery(e.target.value); setCmdIndex(0); }}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setCmdIndex(i => Math.min(filteredCmd.length - 1, i + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setCmdIndex(i => Math.max(0, i - 1)); }
              if (e.key === 'Enter') { e.preventDefault(); runCmd(filteredCmd[cmdIndex]); }
              if (e.key === 'Escape') setCmdOpen(false);
            }}
          />
          <kbd>ESC</kbd>
        </div>
        <div className="s2-cmd-list">
          {filteredCmd.map((item, i) => (
            <button
              key={item.key}
              className={`s2-cmd-item ${i === cmdIndex ? 'active' : ''}`}
              onMouseEnter={() => setCmdIndex(i)}
              onClick={() => runCmd(item)}
            >
              <span className="s2-cmd-icon">{item.icon}</span>
              <span className="s2-cmd-main">
                <span className="s2-cmd-label">{item.label}</span>
                <span className="s2-cmd-desc">{item.desc}</span>
              </span>
              <span className="s2-cmd-group">{item.group}</span>
            </button>
          ))}
          {!filteredCmd.length && <div className="s2-cmd-empty">没有匹配的命令</div>}
        </div>
        <div className="s2-cmd-foot">
          <span>↑↓ 选择</span><span>↵ 执行</span><span>ESC 关闭</span>
          <span className="s2-mono">当前 {PAGE_TITLES[page]}</span>
        </div>
      </Modal>
    </div>
  );
}
