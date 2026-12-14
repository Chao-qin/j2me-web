import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  App, Button, Empty, Input, InputNumber, Modal, Segmented, Spin,
} from 'antd';
import {
  AppstoreOutlined, CopyOutlined, FileImageOutlined, FolderOpenOutlined,
  PictureOutlined, ReloadOutlined, SearchOutlined,
} from '@ant-design/icons';
import type { ResourceEntry } from '@empire/studio-shared';
import { api, artUrls } from '@/api/client';
import {
  useArtRegistryQuery, useAssetsQuery, useResourceEntriesQuery, useResourcesQuery,
  useReusePropMutation, useReuseTileMutation,
} from '@/hooks/queries';
import type { PageKey } from '@/navigation';

interface Props {
  onNavigate: (page: PageKey) => void;
}

type Source = 'pack' | 'art' | 'server';
const PAGE_SIZE = 120;

const KIND_LABEL: Record<string, string> = {
  sprite: '精灵', description: '动画描述', file: 'JAR 文件', asset: '服务端素材', tile: '地图瓦片',
};

function isImage(file: string): boolean {
  return /\.(png|jpe?g|webp|gif)$/i.test(file);
}
function humanBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}
function folderOf(name: string): string {
  return name.includes('/') ? name.split('/')[0] : '(root)';
}

export function AssetsPage({ onNavigate }: Props) {
  const { message } = App.useApp();
  const resources = useResourcesQuery();
  const art = useArtRegistryQuery();
  const serverAssets = useAssetsQuery();
  const reuseProp = useReusePropMutation();
  const reuseTile = useReuseTileMutation();

  const packs = resources.data?.packs ?? [];
  const [source, setSource] = useState<Source>('pack');
  const [packId, setPackId] = useState<string | null>(null);
  const [category, setCategory] = useState('sprite');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [tileTarget, setTileTarget] = useState<{ packId: string; file: string; name: string } | null>(null);
  const [tileId, setTileId] = useState(500);

  useEffect(() => {
    if (!packId && packs.length) setPackId(packs[0].id);
  }, [packs, packId]);
  useEffect(() => { setOffset(0); setSelected(null); }, [source, packId, category]);
  useEffect(() => { setOffset(0); }, [deferredQuery]);

  const pack = packs.find(p => p.id === packId) ?? null;
  const entries = useResourceEntriesQuery(
    source === 'pack' ? packId : null,
    { category, q: deferredQuery, offset, limit: PAGE_SIZE },
    source === 'pack',
  );

  const artTemplates = art.data?.templates ?? [];
  const artCategories = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of artTemplates) m.set(t.kind, (m.get(t.kind) ?? 0) + 1);
    return [
      { key: 'all', label: '全部美术', count: artTemplates.length },
      ...Array.from(m.entries()).map(([key, count]) => ({ key, label: KIND_LABEL[key] ?? key, count })),
    ];
  }, [artTemplates]);

  const serverList = serverAssets.data?.server ?? [];
  const serverCategories = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of serverList) m.set(folderOf(a.name), (m.get(folderOf(a.name)) ?? 0) + 1);
    return [
      { key: 'all', label: '全部素材', count: serverList.length },
      ...Array.from(m.entries()).map(([key, count]) => ({ key, label: key, count })),
    ];
  }, [serverList]);

  const artFiltered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return artTemplates.filter(t => {
      if (category !== 'all' && t.kind !== category) return false;
      if (q && !(`${t.id} ${t.name} ${t.source}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [artTemplates, category, deferredQuery]);

  const serverFiltered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return serverList.filter(a => {
      if (category !== 'all' && folderOf(a.name) !== category) return false;
      if (q && !a.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [serverList, category, deferredQuery]);

  const packCategories = useMemo(() => {
    const cats = pack?.categories ?? {};
    return [
      { key: 'all', label: '全部', count: pack?.count ?? 0 },
      ...Object.entries(cats).map(([key, count]) => ({ key, label: key, count: Number(count) })),
    ];
  }, [pack]);

  const categories = source === 'pack' ? packCategories : source === 'art' ? artCategories : serverCategories;
  const total = source === 'pack' ? (entries.data?.total ?? 0) : source === 'art' ? artFiltered.length : serverFiltered.length;
  const shown = source === 'pack' ? (entries.data?.entries.length ?? 0) : source === 'art' ? artFiltered.length : serverFiltered.length;

  useEffect(() => {
    const packHas = !!entries.data?.entries.some(e => e.file === selected);
    const artHas = artFiltered.some(t => t.id === selected);
    const serverHas = serverFiltered.some(a => a.name === selected);
    if (source === 'pack' ? packHas : source === 'art' ? artHas : serverHas) return;
    if (source === 'pack' && entries.data?.entries.length) setSelected(entries.data.entries[0].file);
    else if (source === 'art' && artFiltered.length) setSelected(artFiltered[0].id);
    else if (source === 'server' && serverFiltered.length) setSelected(serverFiltered[0].name);
    else setSelected(null);
  }, [source, selected, entries.data, artFiltered, serverFiltered]);

  const selectedPackEntry = useMemo(
    () => (entries.data?.entries ?? []).find(e => e.file === selected) ?? null,
    [entries.data, selected],
  );
  const selectedArt = useMemo(() => artTemplates.find(t => t.id === selected) ?? null, [artTemplates, selected]);
  const selectedServer = useMemo(() => serverList.find(a => a.name === selected) ?? null, [serverList, selected]);

  const copy = async (text: string, label = '已复制') => {
    try { await navigator.clipboard.writeText(text); message.success(label); }
    catch { message.warning(text); }
  };

  const doReuseProp = async (entry: ResourceEntry) => {
    if (!packId) return;
    try {
      const r = await reuseProp.mutateAsync({ packId, file: entry.file });
      message.success(`已登记为装饰：${r.reused?.id ?? entry.file}`);
    } catch (e) { message.error(`登记失败：${(e as Error).message}`); }
  };

  const doReuseTile = async () => {
    if (!tileTarget) return;
    try {
      const r = await reuseTile.mutateAsync({ packId: tileTarget.packId, file: tileTarget.file, tileId });
      message.success(`已登记为瓦片：${r.resource?.id ?? tileId}`);
      setTileTarget(null);
    } catch (e) { message.error(`登记失败：${(e as Error).message}`); }
  };

  const openSprite = (id: string) => {
    try { sessionStorage.setItem('studio.sprite.template', id); } catch { /* ignore */ }
    onNavigate('sprite');
  };

  return (
    <div className="s2-view">
      <header className="s2-view-head">
        <div>
          <div className="s2-eyebrow">资产层 / Asset Registry</div>
          <h1>资源库</h1>
          <p>每个解包资源都有稳定 ID、规格、来源与血缘；不是一堆散落文件。</p>
        </div>
        <div className="s2-actions">
          <Button icon={<ReloadOutlined />} onClick={() => { void resources.refetch(); message.success('已刷新资源包列表'); }}>刷新</Button>
          <Button type="primary" icon={<FileImageOutlined />} onClick={() => message.info('上传 APK / 指向解包目录：后端已提供 /resources/import 与 /resources/import-upload')}>导入资源包</Button>
        </div>
      </header>

      <div className="s2-view-body s2-view-fill">
        <div className="lib-workspace">
          <aside className="lib-side">
            <div className="lib-side-scroll">
              <div className="lib-section">来源</div>
              <div className="lib-seg">
                <Segmented
                  block
                  value={source}
                  onChange={v => { const next = v as Source; setSource(next); setCategory(next === 'pack' ? 'sprite' : 'all'); setQuery(''); }}
                  options={[
                    { value: 'pack', label: 'APK' },
                    { value: 'art', label: 'JAR' },
                    { value: 'server', label: '服务端' },
                  ]}
                />
              </div>

              {source === 'pack' && (
                <>
                  <div className="lib-section">资源包 <span>{packs.length}</span></div>
                  {packs.map(p => (
                    <button
                      key={p.id}
                      className={`lib-filter ${packId === p.id ? 'active' : ''}`}
                      onClick={() => setPackId(p.id)}
                      title={p.id}
                    >
                      <AppstoreOutlined />
                      <span className="lib-filter-label">{p.name}</span>
                      <span className="lib-filter-count">{p.count}</span>
                    </button>
                  ))}
                  {!packs.length && <div className="lib-empty">还没有导入 APK 资源包</div>}
                </>
              )}

              <div className="lib-section">类型 <span>{total.toLocaleString()}</span></div>
              {categories.map(c => (
                <button
                  key={c.key}
                  className={`lib-filter ${category === c.key ? 'active' : ''}`}
                  onClick={() => setCategory(c.key)}
                >
                  <FolderOpenOutlined />
                  <span className="lib-filter-label">{c.label}</span>
                  <span className="lib-filter-count">{Number(c.count).toLocaleString()}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="lib-center">
            <div className="lib-toolbar">
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="按名称、ID、来源路径过滤…"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              <span className="lib-result">{shown.toLocaleString()} / {total.toLocaleString()}</span>
            </div>

            <div className="lib-scroll">
              {source === 'pack' && (
                entries.isLoading ? <div className="lib-loading"><Spin /></div> :
                  entries.isError ? <Empty description={(entries.error as Error).message} /> :
                    !entries.data?.entries.length ? <Empty description="没有匹配的资源" /> : (
                      <div className="lib-grid">
                        {entries.data.entries.map(e => (
                          <button
                            key={e.file}
                            className={`lib-card ${selected === e.file ? 'active' : ''}`}
                            onClick={() => setSelected(e.file)}
                            title={e.path}
                          >
                            <div className="lib-thumb">
                              {isImage(e.file)
                                ? <img src={packId ? api.resourceFileUrl(packId, e.file) : ''} alt="" loading="lazy" />
                                : <FileImageOutlined />}
                              <span className="lib-kind">{e.category}</span>
                            </div>
                            <div className="lib-meta">
                              <div className="lib-name">{e.file.replace(/^\d+-/, '')}</div>
                              <div className="lib-sub">{e.width && e.height ? `${e.width}×${e.height}` : humanBytes(e.bytes)}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )
              )}

              {source === 'art' && (
                art.isLoading ? <div className="lib-loading"><Spin /></div> :
                  <div className="lib-grid">
                    {artFiltered.map(t => (
                      <button
                        key={t.id}
                        className={`lib-card ${selected === t.id ? 'active' : ''}`}
                        onClick={() => setSelected(t.id)}
                        title={t.source}
                      >
                        <div className="lib-thumb">
                          {t.kind === 'description'
                            ? <PictureOutlined />
                            : <img src={artUrls.preview(t.id)} alt="" loading="lazy" />}
                          <span className="lib-kind">{KIND_LABEL[t.kind] ?? t.kind}</span>
                        </div>
                        <div className="lib-meta">
                          <div className="lib-name">{t.id}</div>
                          <div className="lib-sub">{t.width ? `${t.width}×${t.height}` : `${t.frameCount ?? 0} 帧`}</div>
                        </div>
                      </button>
                    ))}
                    {!artFiltered.length && <Empty description="没有匹配的美术模板" />}
                  </div>
              )}

              {source === 'server' && (
                serverAssets.isLoading ? <div className="lib-loading"><Spin /></div> :
                  <div className="lib-grid">
                    {serverFiltered.map(a => (
                      <button
                        key={a.name}
                        className={`lib-card ${selected === a.name ? 'active' : ''}`}
                        onClick={() => setSelected(a.name)}
                        title={a.name}
                      >
                        <div className="lib-thumb"><img src={a.url} alt="" loading="lazy" /><span className="lib-kind">{folderOf(a.name)}</span></div>
                        <div className="lib-meta">
                          <div className="lib-name">{a.name.split('/').pop()}</div>
                          <div className="lib-sub">{humanBytes(a.bytes)}</div>
                        </div>
                      </button>
                    ))}
                  </div>
              )}
            </div>

            {source === 'pack' && (
              <div className="lib-pager">
                <Button size="small" disabled={offset <= 0} onClick={() => setOffset(o => Math.max(0, o - PAGE_SIZE))}>上一页</Button>
                <span>{offset + 1}–{Math.min(offset + PAGE_SIZE, total)} / {total.toLocaleString()}</span>
                <Button size="small" disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(o => o + PAGE_SIZE)}>下一页</Button>
              </div>
            )}
          </div>

          <aside className="lib-inspector">
            {source === 'pack' && selectedPackEntry && packId && (
              <>
                <div className="lib-hero">
                  {isImage(selectedPackEntry.file)
                    ? <img src={api.resourceFileUrl(packId, selectedPackEntry.file)} alt="" />
                    : <FileImageOutlined />}
                </div>
                <div className="lib-inspector-title">
                  <h2>{selectedPackEntry.file.replace(/^\d+-/, '')}</h2>
                  <div className="mono">{selectedPackEntry.path}</div>
                </div>
                <div className="lib-inspector-body">
                  <div className="lib-spec-grid">
                    <div><label>类型</label><span>{selectedPackEntry.category}</span></div>
                    <div><label>大小</label><span>{humanBytes(selectedPackEntry.bytes)}</span></div>
                    <div><label>尺寸</label><span>{selectedPackEntry.width && selectedPackEntry.height ? `${selectedPackEntry.width}×${selectedPackEntry.height}` : '—'}</span></div>
                    <div><label>包</label><span>{pack?.id}</span></div>
                  </div>
                  <div className="lib-group">来源与血缘</div>
                  <div className="lib-lineage">
                    <div>{pack?.name ?? 'APK'}</div>
                    <div>{selectedPackEntry.path}</div>
                    <div>{selectedPackEntry.file}</div>
                  </div>
                  <div className="lib-actions">
                    {isImage(selectedPackEntry.file) && (
                      <>
                        <Button size="small" onClick={() => void doReuseProp(selectedPackEntry)}>登记为装饰</Button>
                        <Button size="small" onClick={() => setTileTarget({ packId, file: selectedPackEntry.file, name: selectedPackEntry.file })}>登记为瓦片</Button>
                      </>
                    )}
                    <Button size="small" icon={<CopyOutlined />} onClick={() => void copy(selectedPackEntry.path, '已复制原始路径')}>复制路径</Button>
                  </div>
                </div>
              </>
            )}

            {source === 'art' && selectedArt && (
              <>
                <div className="lib-hero">
                  {selectedArt.kind === 'description' ? <PictureOutlined /> : <img src={artUrls.preview(selectedArt.id)} alt="" />}
                </div>
                <div className="lib-inspector-title">
                  <h2>{selectedArt.id}</h2>
                  <div className="mono">{selectedArt.source}</div>
                </div>
                <div className="lib-inspector-body">
                  <div className="lib-spec-grid">
                    <div><label>类型</label><span>{KIND_LABEL[selectedArt.kind] ?? selectedArt.kind}</span></div>
                    <div><label>尺寸</label><span>{selectedArt.width ? `${selectedArt.width}×${selectedArt.height}` : '—'}</span></div>
                    <div><label>位深</label><span>{selectedArt.bitDepth ?? '—'}</span></div>
                    <div><label>帧 / 层</label><span>{selectedArt.frameCount ?? selectedArt.layerCount ?? '—'}</span></div>
                    <div><label>PLTE</label><span>{selectedArt.paletteSize ?? '—'}</span></div>
                    <div><label>tRNS</label><span>{selectedArt.trnsSize ?? '—'}</span></div>
                  </div>
                  <div className="lib-group">说明</div>
                  <div className="lib-note">{selectedArt.note ?? selectedArt.readonlyReason ?? '—'}</div>
                  <div className="lib-actions">
                    {selectedArt.kind === 'sprite' && selectedArt.editable && (
                      <Button size="small" type="primary" onClick={() => openSprite(selectedArt.id)}>打开精灵工作台</Button>
                    )}
                    <Button size="small" icon={<CopyOutlined />} onClick={() => void copy(selectedArt.id, '已复制模板 ID')}>复制 ID</Button>
                  </div>
                </div>
              </>
            )}

            {source === 'server' && selectedServer && (
              <>
                <div className="lib-hero"><img src={selectedServer.url} alt="" /></div>
                <div className="lib-inspector-title">
                  <h2>{selectedServer.name.split('/').pop()}</h2>
                  <div className="mono">{selectedServer.name}</div>
                </div>
                <div className="lib-inspector-body">
                  <div className="lib-spec-grid">
                    <div><label>文件</label><span>{selectedServer.name}</span></div>
                    <div><label>大小</label><span>{humanBytes(selectedServer.bytes)}</span></div>
                  </div>
                  <div className="lib-actions">
                    <Button size="small" icon={<CopyOutlined />} onClick={() => void copy(selectedServer.name, '已复制路径')}>复制路径</Button>
                  </div>
                </div>
              </>
            )}

            {!((source === 'pack' && selectedPackEntry) || (source === 'art' && selectedArt) || (source === 'server' && selectedServer)) && (
              <div className="lib-inspector-empty">
                <PictureOutlined />
                <p>选择左侧资源查看规格、来源与可用操作。</p>
              </div>
            )}
          </aside>
        </div>
      </div>

      <Modal
        title="登记为地图瓦片"
        open={!!tileTarget}
        onCancel={() => setTileTarget(null)}
        onOk={() => void doReuseTile()}
        okText="登记"
        confirmLoading={reuseTile.isPending}
      >
        <p className="s2-muted" style={{ marginTop: 0 }}>{tileTarget?.file}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span>tile id</span>
          <InputNumber min={1} max={65535} value={tileId} onChange={v => setTileId(Number(v ?? 500))} />
          <span className="s2-muted">建议 500 / 510 等自定义段，避免覆盖 /m/6k 原 id。</span>
        </div>
      </Modal>
    </div>
  );
}
