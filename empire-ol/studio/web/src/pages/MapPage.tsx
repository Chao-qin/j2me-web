import { useEffect, useMemo, useState } from 'react';
import {
  Alert, App, Button, Checkbox, Col, Empty, Form, Input, InputNumber, List, Row, Segmented,
  Select, Space, Switch, Table, Tabs, Tag, Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CopyOutlined, DeleteOutlined, PlusOutlined,
} from '@ant-design/icons';
import type {
  ContentCatalog, GameMapV2, MobPlacement, ObjectPlacement, PlaceKind, PortalPlacement,
  PropPlacementV2,
} from '@empire/studio-shared';
import { bakeAutotile, canAutotile, M6K_TILE_INDEX } from '@empire/studio-shared';
import { Panel } from '@/components/Panel';
import { InlineHint, NumCell, SelectCell } from '@/components/cells';
import { api } from '@/api/client';
import { MapCanvas, DEFAULT_LAYERS, type MapLayers, type MapTool } from '@/components/MapCanvas';
import { MapOverview } from '@/components/MapOverview';
import { useCurrentMap, useMapList, useWorldStore } from '@/store/worldStore';
import { TILE_KIND_COLORS } from '@/theme/tokens';

const PLACE_LABEL: Record<PlaceKind, string> = {
  npc: 'NPC', object: '物件', mob: '怪物组', prop: '装饰', portal: '传送门',
};

function assetUrl(file: string): string {
  return '/studio/assets/server/' + file.split('/').map(encodeURIComponent).join('/');
}

function resizeMap(map: GameMapV2, key: 'width' | 'height', value: number): void {
  const size = Math.max(5, Math.min(64, Math.round(value)));
  map[key] = size;
  map.grid = Array.from({ length: map.height }, (_, y) =>
    Array.from({ length: map.width }, (_, x) => map.grid[y]?.[x] ?? 0));
  if (map.walk) {
    map.walk = Array.from({ length: map.height }, (_, y) =>
      Array.from({ length: map.width }, (_, x) => map.walk?.[y]?.[x] ?? true));
  }
  map.placements.objects = map.placements.objects.filter(o => o.x < map.width && o.y < map.height);
  map.placements.mobs = map.placements.mobs.filter(o => o.x < map.width && o.y < map.height);
  map.placements.props = map.placements.props.filter(o => o.gx < map.width && o.gy < map.height);
  map.placements.portals = map.placements.portals.filter(o => o.x < map.width && o.y < map.height);
}

export function MapPage() {
  const { modal, message, notification } = App.useApp();
  const map = useCurrentMap();
  const maps = useMapList();
  const catalog = useWorldStore(s => s.world?.catalogs);
  const mapIndex = useWorldStore(s => s.mapIndex);
  const brush = useWorldStore(s => s.brush);
  const erase = useWorldStore(s => s.erase);
  const place = useWorldStore(s => s.place);
  const placeRef = useWorldStore(s => s.placeRef);
  const selection = useWorldStore(s => s.selection);
  const { selectMap, updateMap, addMap, duplicateMap, deleteMap, setBrush, setErase, setPlace, setSelection, applyPgImport } = useWorldStore();
  const [importing, setImporting] = useState(false);
  const [view, setView] = useState<'overview' | 'edit'>('edit');
  const [tool, setTool] = useState<MapTool>('select');
  const [realTiles, setRealTiles] = useState(true);
  const [autoTile, setAutoTile] = useState(true);
  const [layers, setLayers] = useState<MapLayers>(DEFAULT_LAYERS);
  const [placementTab, setPlacementTab] = useState('objects');
  const [leftW, setLeftW] = useState(() => {
    const n = Number(localStorage.getItem('studio.map.left'));
    return Number.isFinite(n) && n > 0 ? Math.max(170, Math.min(420, n)) : 220;
  });
  const [rightW, setRightW] = useState(() => {
    const n = Number(localStorage.getItem('studio.map.right'));
    return Number.isFinite(n) && n > 0 ? Math.max(250, Math.min(560, n)) : 330;
  });

  const startResize = (side: 'left' | 'right') => (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const start = side === 'left' ? leftW : rightW;
    let next = start;
    const onMove = (ev: PointerEvent) => {
      const delta = ev.clientX - startX;
      next = side === 'left'
        ? Math.max(170, Math.min(420, start + delta))
        : Math.max(250, Math.min(560, start - delta));
      if (side === 'left') setLeftW(next); else setRightW(next);
    };
    const onUp = () => {
      localStorage.setItem(side === 'left' ? 'studio.map.left' : 'studio.map.right', String(Math.round(next)));
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const brushOptions = useMemo(() => {
    if (!map) return [];
    let base = 0;
    return (map.tiles ?? []).flatMap(t => {
      const count = Math.max(1, (t.cols || 1) * (t.rows || 1));
      const options = Array.from({ length: count }, (_, i) => ({
        value: base + i,
        label: `#${base + i} · ${t.desc || t.kind || t.id}`,
      }));
      base += count;
      return options;
    });
  }, [map]);

  const refOptions = useMemo(() => {
    if (!catalog || !place) return [];
    switch (place) {
      case 'npc': return catalog.npcs.map(n => ({ value: n.id, label: `${n.id} · ${n.name}` }));
      case 'object': return catalog.objects.map(n => ({ value: n.id, label: `${n.id} · ${n.name}` }));
      case 'mob': return catalog.monsterGroups.map(g => ({ value: g.id, label: `组 ${g.id}（${g.members.length} 只）` }));
      case 'prop': return catalog.props.filter(p => p.files.length && !p.unsupported).map(p => ({ value: p.id, label: `${p.id} · ${p.desc}` }));
      case 'portal': return catalog.portals.map(p => ({ value: p.id, label: `${p.id} · ${p.name}` }));
      default: return [];
    }
  }, [catalog, place]);

  const setPlaceRef = (ref: number) => {
    if (place) setPlace(place, ref);
  };

  if (!map || !catalog) return <Empty description="还没有地图，请新建一张" />;

  if (view === 'overview') {
    return (
      <>
        <Space style={{ marginBottom: 12 }}>
          <Button onClick={() => setView('edit')}>← 返回地图编辑</Button>
          <Tag color="blue">全部地图预览</Tag>
          <span className="inline-hint">点击任意地图卡片或世界总览里的地图进入编辑；虚线表示传送门连通关系。</span>
        </Space>
        <MapOverview
          maps={maps}
          catalog={catalog}
          currentIndex={mapIndex}
          onEdit={i => { selectMap(i); setView('edit'); }}
          onDuplicate={i => { selectMap(i); duplicateMap(i); }}
          onDelete={i => confirmDelete(i)}
        />
      </>
    );
  }

  const maxIndex = Math.max(0, (map.tiles ?? []).reduce((n, t) => n + (t.cols || 1) * (t.rows || 1), 0) - 1);

  const paint = (x: number, y: number) => {
    updateMap(m => {
      m.grid[y][x] = erase ? 0 : Math.min(brush, maxIndex);
      if (autoTile) bakeAutotile(m);
    }, 'paint');
  };

  const defaultWalkable = (m: NonNullable<typeof map>, x: number, y: number): boolean => {
    const idx = m.grid?.[y]?.[x];
    if (idx == null) return false;
    let base = 0;
    for (const t of m.tiles ?? []) {
      const count = Math.max(1, (t.cols || 1) * (t.rows || 1));
      if (idx >= base && idx < base + count) return t.walk !== false;
      base += count;
    }
    return true;
  };

  const toggleCollision = (x: number, y: number) => {
    updateMap(m => {
      if (!m.walk) {
        m.walk = Array.from({ length: m.height }, (_, yy) =>
          Array.from({ length: m.width }, (_, xx) => defaultWalkable(m, xx, yy)));
      }
      const row = m.walk[y];
      if (!row) return;
      row[x] = row[x] === false;
    }, 'collision');
  };

  const resetCollision = () => updateMap(m => { delete m.walk; });

  const blockedCount = map.walk
    ? map.walk.reduce((n, row) => n + row.filter(v => v === false).length, 0)
    : 0;

  const usedProps = (map.placements.props ?? []).map(p => ({
    p,
    def: catalog.props.find(x => Number(x.id) === Number(p.propId)),
  })).filter(x => x.def?.files?.[0]);
  const unsupportedProps = (map.placements.props ?? []).map(p => ({
    p,
    def: catalog.props.find(x => Number(x.id) === Number(p.propId)),
  })).filter(x => x.def && (!x.def.files.length || x.def.unsupported));

  const importFromPg = () => {
    modal.confirm({
      title: '从游戏端 PG / 内存反向导入地图？',
      content: '会用导入的地图替换当前地图草稿；游戏端有、创作台缺失的 NPC/怪物组/传送门定义会按 id 补入（已有的不覆盖）。导入后仍需保存/发布。',
      okText: '导入',
      onOk: async () => {
        setImporting(true);
        try {
          const r = await api.importPgMaps();
          if (!r.ok || !r.maps.length) {
            message.error(r.errors?.[0] || '没有可导入的地图');
            return;
          }
          applyPgImport(r.maps, r.catalogPatch);
          message.success(
            `已导入 ${r.maps.length} 张地图（${r.source === 'pg' ? 'PG' : '内存'}）`
            + (r.catalogAdded ? `，补入 ${r.catalogAdded} 条目录定义` : ''),
          );
          if (r.warnings.length) {
            notification.warning({
              message: `导入有 ${r.warnings.length} 条提示`,
              description: <div className="mono">{r.warnings.slice(0, 12).map((w, i) => <div key={`${i}-${w}`}>{w}</div>)}</div>,
              duration: 10,
            });
          }
        } catch (e) {
          message.error(`导入失败：${(e as Error).message}`);
        } finally {
          setImporting(false);
        }
      },
    });
  };

  const placeAt = (x: number, y: number, keep: boolean) => {
    if (!place) return;
    const ref = placeRef ?? refOptions[0]?.value;
    if (ref == null) return;
    updateMap(m => {
      const pl = m.placements;
      if (place === 'npc' || place === 'object') {
        const instanceId = Math.max(500000, ...pl.objects.map(o => o.instanceId ?? 0)) + 1;
        pl.objects.push({ kind: place, refId: Number(ref), x, y, instanceId });
      } else if (place === 'mob') {
        const g = catalog.monsterGroups.find(x => Number(x.id) === Number(ref));
        const d = g ? catalog.monsters.find(x => Number(x.id) === Number(g.members?.[0]?.id)) : null;
        const instanceId = Math.max(0, ...pl.mobs.map(o => o.instanceId)) + 1;
        pl.mobs.push({
          instanceId, groupId: Number(ref), x, y, range: 1, w: 1,
          model: d?.bz ?? 401, level: d?.level ?? 1,
        });
      } else if (place === 'prop') {
        pl.props.push({ propId: Number(ref), gx: x, gy: y, frame: 1, anim: true });
      } else if (place === 'portal') {
        const target = maps.find(m2 => m2.id !== m.id) ?? m;
        pl.portals.push({
          portalId: Number(ref), x, y,
          targetMapId: target.id, targetX: target.entry.x, targetY: target.entry.y,
        });
        const def = catalog.portals.find(p => Number(p.id) === Number(ref));
        if (def) {
          const exists = pl.props.some(p => Number(p.propId) === Number(def.gatePropId)
            && p.gx === x && p.gy === y);
          if (!exists) pl.props.push({ propId: def.gatePropId, gx: x, gy: y, frame: 1, anim: def.animation === 'pulse' });
        }
      }
    });
    if (!keep) setPlace(null);
    if (place) setPlacementTab(place === 'npc' || place === 'object' ? 'objects' : `${place}s`);
  };

  const fill = () => {
    updateMap(m => {
      m.grid = m.grid.map(row => row.map(() => (erase ? 0 : Math.min(brush, maxIndex))));
      if (autoTile) bakeAutotile(m);
    });
  };

  const applyAutotile = () => {
    let changed = 0;
    let added = false;
    updateMap(m => {
      const r = bakeAutotile(m);
      changed = r.changed;
      added = r.transitionGroupAdded;
    }, 'autotile');
    message.success(`自动拼贴完成：更新 ${changed} 格${added ? '，新增过渡图块组 400' : ''}`);
  };

  const confirmDelete = (index: number) => {
    const target = maps[index];
    modal.confirm({
      title: `删除地图「${target?.name || target?.id}」？`,
      content: '地图上的摆放与传送门会一起删除；全局实体定义不受影响。',
      okButtonProps: { danger: true },
      onOk: () => deleteMap(index),
    });
  };

  const objectColumns: ColumnsType<ObjectPlacement> = [
    {
      title: '类型', dataIndex: 'kind', width: 90,
      render: (v, _r, i) => (
        <SelectCell
          value={v}
          options={[{ value: 'npc', label: 'NPC' }, { value: 'object', label: '物件' }]}
          onChange={(x: 'npc' | 'object') => updateMap(m => {
            const pool = x === 'npc' ? catalog.npcs : catalog.objects;
            m.placements.objects[i].kind = x;
            m.placements.objects[i].refId = pool[0]?.id ?? 0;
          })}
        />
      ),
    },
    {
      title: '引用定义', width: 220,
      render: (_v, r, i) => {
        const pool = r.kind === 'npc' ? catalog.npcs : catalog.objects;
        return (
          <SelectCell
            width={200}
            value={r.refId}
            options={pool.map((n: { id: number; name?: string }) => ({ value: n.id, label: `${n.id} · ${n.name ?? ''}` }))}
            onChange={v => updateMap(m => { m.placements.objects[i].refId = Number(v); })}
          />
        );
      },
    },
    { title: 'x', dataIndex: 'x', width: 70, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.objects[i].x = x; })} /> },
    { title: 'y', dataIndex: 'y', width: 70, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.objects[i].y = x; })} /> },
    {
      title: '', width: 50,
      render: (_v, _r, i) => (
        <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => updateMap(m => { m.placements.objects.splice(i, 1); })} />
      ),
    },
  ];

  const mobColumns: ColumnsType<MobPlacement> = [
    { title: '实例 id', dataIndex: 'instanceId', width: 90, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.mobs[i].instanceId = x; })} /> },
    {
      title: '怪物组', width: 170,
      render: (_v, r, i) => (
        <SelectCell
          width={150}
          value={r.groupId}
          options={catalog.monsterGroups.map(g => ({ value: g.id, label: `组 ${g.id}` }))}
          onChange={x => updateMap(m => { m.placements.mobs[i].groupId = x; })}
        />
      ),
    },
    { title: '地图模型', dataIndex: 'model', width: 100, render: (v, _r, i) => <NumCell value={v ?? 0} onChange={x => updateMap(m => { m.placements.mobs[i].model = x; })} /> },
    { title: '等级', dataIndex: 'level', width: 80, render: (v, _r, i) => <NumCell value={v ?? 1} onChange={x => updateMap(m => { m.placements.mobs[i].level = x; })} /> },
    { title: 'x', dataIndex: 'x', width: 70, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.mobs[i].x = x; })} /> },
    { title: 'y', dataIndex: 'y', width: 70, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.mobs[i].y = x; })} /> },
    { title: '游走', dataIndex: 'range', width: 76, render: (v, _r, i) => <NumCell value={v} min={0} max={9} onChange={x => updateMap(m => { m.placements.mobs[i].range = x; })} /> },
    { title: 'w', dataIndex: 'w', width: 64, render: (v, _r, i) => <NumCell value={v ?? 1} onChange={x => updateMap(m => { m.placements.mobs[i].w = x; })} /> },
    {
      title: '', width: 50,
      render: (_v, _r, i) => (
        <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => updateMap(m => { m.placements.mobs.splice(i, 1); })} />
      ),
    },
  ];

  const propColumns: ColumnsType<PropPlacementV2> = [
    {
      title: '资源', width: 280,
      render: (_v, r, i) => (
        <SelectCell
          width={260}
          value={r.propId}
          options={catalog.props.filter(p => p.files.length && !p.unsupported).map(p => ({ value: p.id, label: `${p.id} · ${p.desc}` }))}
          onChange={x => updateMap(m => { m.placements.props[i].propId = x; })}
        />
      ),
    },
    { title: 'gx', dataIndex: 'gx', width: 70, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.props[i].gx = x; })} /> },
    { title: 'gy', dataIndex: 'gy', width: 70, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.props[i].gy = x; })} /> },
    { title: '帧', dataIndex: 'frame', width: 70, render: (v, _r, i) => <NumCell value={v ?? 1} onChange={x => updateMap(m => { m.placements.props[i].frame = x; })} /> },
    {
      title: '动画', dataIndex: 'anim', width: 70,
      render: (v, _r, i) => (
        <SelectCell
          value={v ? 1 : 0}
          width={64}
          options={[{ value: 0, label: '否' }, { value: 1, label: '是' }]}
          onChange={x => updateMap(m => { m.placements.props[i].anim = x === 1; })}
        />
      ),
    },
    {
      title: '', width: 50,
      render: (_v, _r, i) => (
        <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => updateMap(m => { m.placements.props.splice(i, 1); })} />
      ),
    },
  ];

  const portalColumns: ColumnsType<PortalPlacement> = [
    {
      title: '传送门定义', width: 180,
      render: (_v, r, i) => (
        <SelectCell
          width={160}
          value={r.portalId}
          options={catalog.portals.map(p => ({ value: p.id, label: `${p.id} · ${p.name}` }))}
          onChange={x => updateMap(m => { m.placements.portals[i].portalId = x; })}
        />
      ),
    },
    { title: 'x', dataIndex: 'x', width: 70, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.portals[i].x = x; })} /> },
    { title: 'y', dataIndex: 'y', width: 70, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.portals[i].y = x; })} /> },
    {
      title: '目标地图', width: 150,
      render: (_v, r, i) => (
        <SelectCell
          width={130}
          value={r.targetMapId}
          options={maps.map(m2 => ({ value: m2.id, label: `#${m2.id} ${m2.name}` }))}
          onChange={x => updateMap(m => {
            const target = maps.find(m2 => m2.id === Number(x));
            m.placements.portals[i].targetMapId = Number(x);
            if (target) {
              m.placements.portals[i].targetX = target.entry.x;
              m.placements.portals[i].targetY = target.entry.y;
            }
          })}
        />
      ),
    },
    { title: '落点 X', dataIndex: 'targetX', width: 90, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.portals[i].targetX = x; })} /> },
    { title: '落点 Y', dataIndex: 'targetY', width: 90, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.portals[i].targetY = x; })} /> },
    {
      title: '', width: 50,
      render: (_v, _r, i) => (
        <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => updateMap(m => { m.placements.portals.splice(i, 1); })} />
      ),
    },
  ];

  const removeSelection = () => {
    if (!selection) return;
    updateMap(m => {
      if (selection.kind === 'object') m.placements.objects.splice(selection.index, 1);
      else if (selection.kind === 'npc') m.placements.npcs.splice(selection.index, 1);
      else if (selection.kind === 'mob') m.placements.mobs.splice(selection.index, 1);
      else if (selection.kind === 'prop') m.placements.props.splice(selection.index, 1);
      else if (selection.kind === 'portal') {
        const portal = m.placements.portals[selection.index];
        const def = portal ? catalog.portals.find(p => Number(p.id) === Number(portal.portalId)) : null;
        if (portal && def) {
          m.placements.props = m.placements.props.filter(p =>
            !(Number(p.propId) === Number(def.gatePropId) && p.gx === portal.x && p.gy === portal.y));
        }
        m.placements.portals.splice(selection.index, 1);
      }
    });
    setSelection(null);
  };

  // Delete 删除当前选中摆放（输入框内不拦截）。
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (!selection) return;
      e.preventDefault();
      removeSelection();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selection]);

  const renderInspector = () => {
    if (!selection) return null;
    const { kind, index } = selection;
    if (kind === 'object') {
      const o = map.placements.objects[index];
      if (!o) return null;
      const pool = o.kind === 'npc' ? catalog.npcs : catalog.objects;
      return (
        <Panel
          title={<Space>选中的{ o.kind === 'npc' ? 'NPC' : '物件' } <Tag>{o.refId}</Tag></Space>}
          extra={<Button size="small" danger onClick={removeSelection}>删除</Button>}
          bodyStyle={{ padding: 8 }}
        >
          <Form layout="vertical" size="small">
            <Form.Item label="类型" style={{ marginBottom: 6 }}>
              <Select
                value={o.kind}
                options={[{ value: 'npc', label: 'NPC' }, { value: 'object', label: '物件' }]}
                onChange={v => updateMap(m => { m.placements.objects[index].kind = v; })}
              />
            </Form.Item>
            <Form.Item label="引用定义" style={{ marginBottom: 6 }}>
              <Select
                value={o.refId}
                options={pool.map((n: { id: number; name?: string }) => ({ value: n.id, label: `${n.id} · ${n.name ?? ''}` }))}
                onChange={v => updateMap(m => { m.placements.objects[index].refId = Number(v); })}
              />
            </Form.Item>
            <Space.Compact block>
              <InputNumber addonBefore="x" value={o.x} onChange={v => updateMap(m => { m.placements.objects[index].x = Number(v ?? 0); })} />
              <InputNumber addonBefore="y" value={o.y} onChange={v => updateMap(m => { m.placements.objects[index].y = Number(v ?? 0); })} />
            </Space.Compact>
          </Form>
          {o.kind === 'npc' && <NpcFacts def={catalog.npcs.find(n => Number(n.id) === Number(o.refId))} />}
        </Panel>
      );
    }
    if (kind === 'npc') {
      const p = map.placements.npcs[index];
      if (!p) return null;
      const def = catalog.npcs.find(n => Number(n.id) === Number(p.npcId));
      return (
        <Panel
          title={<Space>选中的场景 NPC <Tag>{p.npcId}</Tag></Space>}
          extra={<Button size="small" danger onClick={removeSelection}>删除</Button>}
          bodyStyle={{ padding: 8 }}
        >
          <Form layout="vertical" size="small">
            <Form.Item label="引用定义" style={{ marginBottom: 6 }}>
              <Select
                value={p.npcId}
                options={catalog.npcs.map(n => ({ value: n.id, label: `${n.id} · ${n.name}` }))}
                onChange={v => updateMap(m => { m.placements.npcs[index].npcId = Number(v); })}
              />
            </Form.Item>
            <Space.Compact block>
              <InputNumber addonBefore="x" value={p.x} onChange={v => updateMap(m => { m.placements.npcs[index].x = Number(v ?? 0); })} />
              <InputNumber addonBefore="y" value={p.y} onChange={v => updateMap(m => { m.placements.npcs[index].y = Number(v ?? 0); })} />
            </Space.Compact>
          </Form>
          <NpcFacts def={def} />
        </Panel>
      );
    }
    if (kind === 'mob') {
      const o = map.placements.mobs[index];
      if (!o) return null;
      return (
        <Panel
          title={<Space>选中的怪物 <Tag>组 {o.groupId}</Tag></Space>}
          extra={<Button size="small" danger onClick={removeSelection}>删除</Button>}
          bodyStyle={{ padding: 8 }}
        >
          <Form layout="vertical" size="small">
            <Form.Item label="怪物组" style={{ marginBottom: 6 }}>
              <Select
                value={o.groupId}
                options={catalog.monsterGroups.map(g => ({ value: g.id, label: `组 ${g.id}` }))}
                onChange={v => updateMap(m => { m.placements.mobs[index].groupId = Number(v); })}
              />
            </Form.Item>
            <Space.Compact block>
              <InputNumber addonBefore="x" value={o.x} onChange={v => updateMap(m => { m.placements.mobs[index].x = Number(v ?? 0); })} />
              <InputNumber addonBefore="y" value={o.y} onChange={v => updateMap(m => { m.placements.mobs[index].y = Number(v ?? 0); })} />
            </Space.Compact>
            <Space.Compact block style={{ marginTop: 6 }}>
              <InputNumber addonBefore="模型" value={o.model ?? 0} onChange={v => updateMap(m => { m.placements.mobs[index].model = Number(v ?? 0); })} />
              <InputNumber addonBefore="游走" min={0} max={9} value={o.range} onChange={v => updateMap(m => { m.placements.mobs[index].range = Number(v ?? 0); })} />
            </Space.Compact>
          </Form>
        </Panel>
      );
    }
    if (kind === 'prop') {
      const o = map.placements.props[index];
      if (!o) return null;
      return (
        <Panel
          title="选中的装饰"
          extra={<Button size="small" danger onClick={removeSelection}>删除</Button>}
          bodyStyle={{ padding: 8 }}
        >
          <Form layout="vertical" size="small">
            <Form.Item label="资源" style={{ marginBottom: 6 }}>
              <Select
                value={o.propId}
                options={catalog.props.filter(p => p.files.length && !p.unsupported).map(p => ({ value: p.id, label: `${p.id} · ${p.desc}` }))}
                onChange={v => updateMap(m => { m.placements.props[index].propId = Number(v); })}
              />
            </Form.Item>
            <Space.Compact block>
              <InputNumber addonBefore="x" value={o.gx} onChange={v => updateMap(m => { m.placements.props[index].gx = Number(v ?? 0); })} />
              <InputNumber addonBefore="y" value={o.gy} onChange={v => updateMap(m => { m.placements.props[index].gy = Number(v ?? 0); })} />
            </Space.Compact>
            <Space style={{ marginTop: 6 }}>
              <span className="inline-hint">动画</span>
              <Switch size="small" checked={!!o.anim} onChange={v => updateMap(m => { m.placements.props[index].anim = v; })} />
            </Space>
          </Form>
        </Panel>
      );
    }
    const o = map.placements.portals[index];
    if (!o) return null;
    return (
      <Panel
        title={<Space>选中的传送门 <Tag>→ {o.targetMapId}</Tag></Space>}
        extra={<Button size="small" danger onClick={removeSelection}>删除</Button>}
        bodyStyle={{ padding: 8 }}
      >
        <Form layout="vertical" size="small">
          <Form.Item label="传送门定义" style={{ marginBottom: 6 }}>
            <Select
              value={o.portalId}
              options={catalog.portals.map(p => ({ value: p.id, label: `${p.id} · ${p.name}` }))}
              onChange={v => updateMap(m => {
                const portal = m.placements.portals[index];
                const oldDef = catalog.portals.find(p => Number(p.id) === Number(portal.portalId));
                const newDef = catalog.portals.find(p => Number(p.id) === Number(v));
                if (oldDef) {
                  m.placements.props = m.placements.props.filter(p =>
                    !(Number(p.propId) === Number(oldDef.gatePropId) && p.gx === portal.x && p.gy === portal.y));
                }
                portal.portalId = Number(v);
                if (newDef && !m.placements.props.some(p =>
                  Number(p.propId) === Number(newDef.gatePropId) && p.gx === portal.x && p.gy === portal.y)) {
                  m.placements.props.push({
                    propId: newDef.gatePropId, gx: portal.x, gy: portal.y,
                    frame: 1, anim: newDef.animation === 'pulse',
                  });
                }
              })}
            />
          </Form.Item>
          <Form.Item label="目标地图" style={{ marginBottom: 6 }}>
            <Select
              value={o.targetMapId}
              options={maps.map(m2 => ({ value: m2.id, label: `#${m2.id} ${m2.name}` }))}
              onChange={v => updateMap(m => {
                const t = maps.find(m2 => m2.id === Number(v));
                m.placements.portals[index].targetMapId = Number(v);
                if (t) {
                  m.placements.portals[index].targetX = t.entry.x;
                  m.placements.portals[index].targetY = t.entry.y;
                }
              })}
            />
          </Form.Item>
          <Space.Compact block>
            <InputNumber addonBefore="x" value={o.x} onChange={v => updateMap(m => { m.placements.portals[index].x = Number(v ?? 0); })} />
            <InputNumber addonBefore="y" value={o.y} onChange={v => updateMap(m => { m.placements.portals[index].y = Number(v ?? 0); })} />
          </Space.Compact>
          <Space.Compact block style={{ marginTop: 6 }}>
            <InputNumber addonBefore="落点X" value={o.targetX} onChange={v => updateMap(m => { m.placements.portals[index].targetX = Number(v ?? 0); })} />
            <InputNumber addonBefore="落点Y" value={o.targetY} onChange={v => updateMap(m => { m.placements.portals[index].targetY = Number(v ?? 0); })} />
          </Space.Compact>
        </Form>
      </Panel>
    );
  };

  return (
    <>
      <div
        className="studio-page-grid map-layout"
        style={{ gridTemplateColumns: `${leftW}px 4px minmax(0, 1fr) 4px ${rightW}px` }}
      >
        <Panel
          title="资产 / 层级"
          extra={<Button size="small" icon={<PlusOutlined />} onClick={addMap}>新建</Button>}
          bodyStyle={{ padding: 8 }}
        >
          <Tabs
            size="small"
            defaultActiveKey={new URLSearchParams(window.location.search).get('left') ?? 'maps'}
            items={[
              {
                key: 'maps',
                label: `地图 ${maps.length}`,
                children: (
                  <List
                    size="small"
                    dataSource={maps}
                    renderItem={(m, i) => (
                      <List.Item
                        onClick={() => { selectMap(i); setView('edit'); }}
                        style={{
                          cursor: 'pointer', padding: '6px 8px', borderRadius: 6,
                          background: i === mapIndex ? '#243049' : undefined,
                        }}
                        actions={[
                          <Tooltip key="copy" title="复制">
                            <Button
                              type="text" size="small" icon={<CopyOutlined />}
                              onClick={e => { e.stopPropagation(); selectMap(i); duplicateMap(i); }}
                            />
                          </Tooltip>,
                          <Tooltip key="del" title="删除">
                            <Button
                              type="text" size="small" danger icon={<DeleteOutlined />}
                              disabled={maps.length <= 1}
                              onClick={e => { e.stopPropagation(); confirmDelete(i); }}
                            />
                          </Tooltip>,
                        ]}
                      >
                        <List.Item.Meta
                          title={<span style={{ fontSize: 13 }}>{m.name || '未命名'}</span>}
                          description={<span style={{ fontSize: 11 }}>#{m.id} · {m.width}×{m.height}</span>}
                        />
                      </List.Item>
                    )}
                  />
                ),
              },
              {
                key: 'tiles',
                label: '图块',
                children: (
                  <TilePalette
                    map={map}
                    brush={brush}
                    onPick={i => { setBrush(i); setTool('terrain'); }}
                  />
                ),
              },
              {
                key: 'props',
                label: '装饰',
                children: (
                  <PropPalette
                    catalog={catalog}
                    onPick={id => { setPlace('prop', id); setTool('place'); }}
                  />
                ),
              },
            ]}
          />
        </Panel>

        <div className="col-resizer" onPointerDown={startResize('left')} title="拖动调整资产面板宽度" />

        <Panel
          title={<Space>地图编辑器 <Tag>{map.width}×{map.height}</Tag></Space>}
          extra={(
            <Space wrap>
              <Tooltip title="从游戏端 PG/内存拉回运行时地图，转成 V2 草稿">
                <Button size="small" loading={importing} onClick={importFromPg}>从 PG 导入</Button>
              </Tooltip>
              <Segmented
                size="small"
                value={view}
                options={[{ value: 'edit', label: '编辑' }, { value: 'overview', label: '全部地图' }]}
                onChange={v => setView(v as 'edit' | 'overview')}
              />
              <Space size={4}>
                <span className="inline-hint">真实瓦片</span>
                <Switch size="small" checked={realTiles} onChange={setRealTiles} />
              </Space>
              <Space size={4}>
                <span className="inline-hint">网格</span>
                <Switch
                  size="small"
                  checked={layers.grid}
                  onChange={v => setLayers(l => ({ ...l, grid: v }))}
                />
              </Space>
              <Tooltip title="按草地/沙地邻接关系重算 4×3 过渡图块（id 400），写入 grid，游戏内一致">
                <Button size="small" disabled={!canAutotile(map)} onClick={applyAutotile}>无缝拼贴</Button>
              </Tooltip>
            </Space>
          )}
        >
          <Space wrap style={{ marginBottom: 8 }}>
            <Segmented
              size="small"
              value={tool}
              options={[
                { value: 'select', label: '选择/移动' },
                { value: 'pan', label: '抓手' },
                { value: 'terrain', label: '地形笔刷' },
                { value: 'place', label: '放置' },
                { value: 'collision', label: '碰撞笔刷' },
              ]}
              onChange={v => setTool(v as MapTool)}
            />
            {tool === 'terrain' && (
              <>
                <Select
                  size="small" style={{ width: 200 }} value={brush} options={brushOptions}
                  onChange={setBrush} showSearch optionFilterProp="label"
                />
                <Tooltip title="擦除为 0 号图块">
                  <Space size={4}>
                    <span className="inline-hint">橡皮</span>
                    <Switch size="small" checked={erase} onChange={setErase} />
                  </Space>
                </Tooltip>
                <Button size="small" onClick={fill}>填充</Button>
                <Tooltip title="按草地/沙地邻接关系自动选择 4×3 过渡图块（id 400），并写入 grid">
                  <Button
                    size="small"
                    disabled={!canAutotile(map)}
                    onClick={applyAutotile}
                  >
                    自动拼贴
                  </Button>
                </Tooltip>
                <Tooltip title="画地形时自动重算草地/沙地过渡">
                  <Space size={4}>
                    <span className="inline-hint">无缝</span>
                    <Switch size="small" checked={autoTile} onChange={setAutoTile} />
                  </Space>
                </Tooltip>
              </>
            )}
            {tool === 'collision' && (
              <>
                <Tag color="red">红色 X = 不可走</Tag>
                <span className="inline-hint">当前覆盖 {blockedCount} 格</span>
                <Button size="small" onClick={resetCollision}>重置到图块组</Button>
                <span className="inline-hint">碰撞会同时写进服务端 isWalkable 与 r13 co 场景字节。</span>
              </>
            )}
            {tool === 'place' && (
              <>
                <Select
                  size="small" style={{ width: 110 }} placeholder="放置类型"
                  value={place ?? undefined}
                  options={(Object.keys(PLACE_LABEL) as PlaceKind[]).map(k => ({ value: k, label: PLACE_LABEL[k] }))}
                  onChange={v => setPlace(v, null)}
                  allowClear
                />
                {place && (
                  <Select
                    size="small" style={{ minWidth: 260 }}
                    value={placeRef ?? refOptions[0]?.value}
                    options={refOptions}
                    onChange={setPlaceRef}
                    showSearch
                    optionFilterProp="label"
                  />
                )}
              </>
            )}
            {tool === 'select' && (
              <span className="inline-hint">点击地图上的实体选中，拖动可移动；右侧检查器可改属性。</span>
            )}
          </Space>
          {tool === 'place' && place && (
            <Alert
              type="info" showIcon style={{ marginBottom: 8 }}
              message={`放置${PLACE_LABEL[place]}：点击格子放置，按住 Shift 连续放置`}
            />
          )}
          <div className="map-canvas-wrap">
            <MapCanvas
              map={map}
              catalog={catalog}
              tool={tool}
              place={place}
              selected={selection}
              realTiles={realTiles}
              layers={layers}
              onPaint={paint}
              onCollision={toggleCollision}
              onPlace={placeAt}
              onSelect={setSelection}
              onMove={(sel, x, y) => {
                updateMap(m => {
                  if (sel.kind === 'object') {
                    const o = m.placements.objects[sel.index];
                    if (o) { o.x = x; o.y = y; }
                  } else if (sel.kind === 'npc') {
                    const o = m.placements.npcs[sel.index];
                    if (o) { o.x = x * 24; o.y = y * 24; }
                  } else if (sel.kind === 'mob') {
                    const o = m.placements.mobs[sel.index];
                    if (o) { o.x = x; o.y = y; }
                  } else if (sel.kind === 'prop') {
                    const o = m.placements.props[sel.index];
                    if (o) { o.gx = x; o.gy = y; }
                  } else if (sel.kind === 'portal') {
                    const o = m.placements.portals[sel.index];
                    if (o) {
                      const def = catalog.portals.find(p => Number(p.id) === Number(o.portalId));
                      const gate = def ? m.placements.props.find(p => Number(p.propId) === Number(def.gatePropId)
                        && p.gx === o.x && p.gy === o.y) : null;
                      if (gate) { gate.gx = x; gate.gy = y; }
                      o.x = x; o.y = y;
                    }
                  }
                }, 'move');
              }}
            />
          </div>
          <div className="tile-legend">
            {Object.entries(TILE_KIND_COLORS).filter(([k]) => ['grass', 'water', 'road', 'sand', 'sandstone', 'brick'].includes(k)).map(([kind, color]) => (
              <span key={kind} className="inline-hint"><span className="tile-swatch" style={{ background: color }} />{kind}</span>
            ))}
            <InlineHint>绿框 = 出生点；金框 = 传送门（real_gate 动画）</InlineHint>
          </div>
          {unsupportedProps.length > 0 && (
            <Alert
              style={{ marginTop: 8 }}
              type="warning"
              showIcon
              message={`本图有 ${unsupportedProps.length} 个未切片的图集资产`}
              description={(
                <div className="mono">
                  {unsupportedProps.map(({ p, def }) => (
                    <div key={`${p.propId}-${p.gx}-${p.gy}`}>
                      {p.propId}（{def?.desc}）@ {p.gx},{p.gy} — {def?.unsupported ?? '没有单帧文件'}
                    </div>
                  ))}
                  <Button
                    size="small"
                    style={{ marginTop: 6 }}
                    onClick={() => updateMap(m => {
                      m.placements.props = m.placements.props.filter(p => {
                        const d = catalog.props.find(x => Number(x.id) === Number(p.propId));
                        return !!d && d.files.length > 0 && !d.unsupported;
                      });
                    })}
                  >
                    移除本图未切片摆放
                  </Button>
                </div>
              )}
            />
          )}
          {usedProps.length > 0 && (
            <div style={{ marginTop: 10 }}>
              <div className="inline-hint" style={{ marginBottom: 4 }}>本图装饰实际出图（服务端 assets，r13 bit19）</div>
              <div className="asset-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))' }}>
                {usedProps.map(({ p, def }) => (
                  <div className="asset-cell" key={`${p.propId}-${p.gx}-${p.gy}`} title={`${def!.desc} @ (${p.gx},${p.gy})`}>
                    <img src={assetUrl(def!.files[0])} alt="" loading="lazy" />
                    <span>{p.propId} · {p.gx},{p.gy}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>

        <div className="col-resizer" onPointerDown={startResize('right')} title="拖动调整检查器宽度" />

        <div className="map-right-panels">
        <Panel title="图层 / 可见性" bodyStyle={{ padding: 10 }}>
          <Space wrap size={[12, 6]}>
            {([
              ['terrain', '地形'],
              ['props', '装饰'],
              ['actors', '角色/怪物'],
              ['portals', '传送门'],
              ['collision', '碰撞'],
              ['grid', '网格'],
            ] as Array<[keyof MapLayers, string]>).map(([key, label]) => (
              <Checkbox
                key={key}
                checked={layers[key]}
                onChange={e => setLayers(l => ({ ...l, [key]: e.target.checked }))}
              >
                {label}
              </Checkbox>
            ))}
          </Space>
        </Panel>

        <Panel title="地图属性">
          {renderInspector()}
          <Form layout="vertical" size="small">
            <Form.Item label="名称" style={{ marginBottom: 8 }}>
              <Input value={map.name} onChange={e => updateMap(m => { m.name = e.target.value; })} />
            </Form.Item>
            <Row gutter={8}>
              <Col span={12}>
                <Form.Item label="宽（格）" style={{ marginBottom: 8 }}>
                  <InputNumber min={5} max={64} style={{ width: '100%' }} value={map.width}
                    onChange={v => updateMap(m => resizeMap(m, 'width', Number(v ?? 5)))} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="高（格）" style={{ marginBottom: 8 }}>
                  <InputNumber min={5} max={64} style={{ width: '100%' }} value={map.height}
                    onChange={v => updateMap(m => resizeMap(m, 'height', Number(v ?? 5)))} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={8}>
              <Col span={12}>
                <Form.Item label="世界地图 X" style={{ marginBottom: 8 }}>
                  <InputNumber style={{ width: '100%' }} value={map.world.x}
                    onChange={v => updateMap(m => { m.world.x = Number(v ?? 0); })} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="世界地图 Y" style={{ marginBottom: 8 }}>
                  <InputNumber style={{ width: '100%' }} value={map.world.y}
                    onChange={v => updateMap(m => { m.world.y = Number(v ?? 0); })} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={8}>
              <Col span={12}>
                <Form.Item label="最低等级" style={{ marginBottom: 8 }}>
                  <InputNumber min={1} max={255} style={{ width: '100%' }} value={map.world.levelMin}
                    onChange={v => updateMap(m => { m.world.levelMin = Number(v ?? 1); })} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="最高等级" style={{ marginBottom: 8 }}>
                  <InputNumber min={1} max={255} style={{ width: '100%' }} value={map.world.levelMax}
                    onChange={v => updateMap(m => { m.world.levelMax = Number(v ?? 10); })} />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item label="出生点（像素，1 格 = 24px）" style={{ marginBottom: 8 }}>
              <Space.Compact block>
                <InputNumber min={0} style={{ width: '33%' }} value={map.entry.x}
                  onChange={v => updateMap(m => { m.entry.x = Number(v ?? 0); m.spawn = { ...m.entry }; })} />
                <InputNumber min={0} style={{ width: '33%' }} value={map.entry.y}
                  onChange={v => updateMap(m => { m.entry.y = Number(v ?? 0); m.spawn = { ...m.entry }; })} />
                <InputNumber min={0} max={3} style={{ width: '34%' }} value={map.entry.dir}
                  onChange={v => updateMap(m => { m.entry.dir = Number(v ?? 0); m.spawn = { ...m.entry }; })} />
              </Space.Compact>
            </Form.Item>
          </Form>

          <Panel
            title="图块组"
            extra={<Button size="small" icon={<PlusOutlined />} onClick={() => updateMap(m => m.tiles.push({ id: 399, cols: 7, rows: 2, kind: 'grass', desc: '新图块组' }))}>添加</Button>}
            bodyStyle={{ padding: 0 }}
          >
            <List
              size="small"
              dataSource={map.tiles}
              renderItem={(t, i) => (
                <List.Item style={{ padding: '8px 0', display: 'block' }}>
                  <Space size={4} style={{ width: '100%' }}>
                    <InputNumber size="small" style={{ width: 62 }} value={t.id} onChange={v => updateMap(m => { m.tiles[i].id = Number(v ?? 0); })} />
                    <Input size="small" style={{ width: 128 }} value={t.desc ?? ''} placeholder="说明" onChange={e => updateMap(m => { m.tiles[i].desc = e.target.value; })} />
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => updateMap(m => { m.tiles.splice(i, 1); })} />
                  </Space>
                  <Space size={6} style={{ marginTop: 4 }}>
                    <span className="inline-hint">cols</span>
                    <InputNumber size="small" style={{ width: 56 }} min={1} max={15} value={t.cols} onChange={v => updateMap(m => { m.tiles[i].cols = Number(v ?? 1); })} />
                    <span className="inline-hint">rows</span>
                    <InputNumber size="small" style={{ width: 56 }} min={1} max={15} value={t.rows} onChange={v => updateMap(m => { m.tiles[i].rows = Number(v ?? 1); })} />
                    <Tooltip title="可走">
                      <Space size={4}>
                        <span className="inline-hint">可走</span>
                        <Switch size="small" checked={t.walk !== false} onChange={v => updateMap(m => { m.tiles[i].walk = v; })} />
                      </Space>
                    </Tooltip>
                  </Space>
                </List.Item>
              )}
            />
            <InlineHint>索引 = 图块组按顺序展开后的下标；水面等阻挡组请关闭「可走」。</InlineHint>
          </Panel>
        </Panel>
        </div>
      </div>

      <Panel
        title={`${map.name} · 本图摆放（引用全局实体）`}
        extra={<Tag>{map.placements.objects.length} 物件 / {map.placements.mobs.length} 怪 / {map.placements.props.length} 装饰 / {map.placements.portals.length} 门</Tag>}
        bodyStyle={{ padding: 12 }}
      >
        <Tabs
          activeKey={placementTab}
          onChange={setPlacementTab}
          items={[
            {
              key: 'objects', label: `NPC / 物件 (${map.placements.objects.length})`,
              children: (
                <>
                  <Space style={{ marginBottom: 8 }}>
                    <Button size="small" icon={<PlusOutlined />} onClick={() => setPlace('npc', catalog.npcs[0]?.id ?? null)}>放置 NPC</Button>
                    <Button size="small" icon={<PlusOutlined />} onClick={() => setPlace('object', catalog.objects[0]?.id ?? null)}>放置物件</Button>
                  </Space>
                  <Table size="small" rowKey={(r, i) => `${r.refId}-${i}`} pagination={false} dataSource={map.placements.objects} columns={objectColumns} />
                </>
              ),
            },
            {
              key: 'mobs', label: `怪物 (${map.placements.mobs.length})`,
              children: (
                <>
                  <Space style={{ marginBottom: 8 }}>
                    <Button size="small" icon={<PlusOutlined />} onClick={() => setPlace('mob', catalog.monsterGroups[0]?.id ?? null)}>放置怪物组</Button>
                  </Space>
                  <Table size="small" rowKey="instanceId" pagination={false} scroll={{ x: 'max-content' }} dataSource={map.placements.mobs} columns={mobColumns} />
                </>
              ),
            },
            {
              key: 'props', label: `装饰 (${map.placements.props.length})`,
              children: (
                <>
                  <Space style={{ marginBottom: 8 }}>
                    <Button size="small" icon={<PlusOutlined />} onClick={() => setPlace('prop', catalog.props[0]?.id ?? null)}>放置装饰</Button>
                  </Space>
                  <Table size="small" rowKey={(_r, i) => String(i)} pagination={false} scroll={{ x: 'max-content' }} dataSource={map.placements.props} columns={propColumns} />
                </>
              ),
            },
            {
              key: 'portals', label: `传送门 (${map.placements.portals.length})`,
              children: (
                <>
                  <Space style={{ marginBottom: 8 }}>
                    <Button size="small" icon={<PlusOutlined />} onClick={() => setPlace('portal', catalog.portals[0]?.id ?? null)}>放置传送门</Button>
                    <InlineHint>传送门会自动使用 real_gate 的 4 帧脉冲动画；踩上去后下一次 r13 切换地图。</InlineHint>
                  </Space>
                  <Table size="small" rowKey={(_r, i) => String(i)} pagination={false} scroll={{ x: 'max-content' }} dataSource={map.placements.portals} columns={portalColumns} />
                </>
              ),
            },
            {
              key: 'npcs', label: `场景 NPC (${map.placements.npcs.length})`,
              children: (
                <Table
                  size="small" rowKey={(_r, i) => String(i)} pagination={false}
                  dataSource={map.placements.npcs}
                  columns={[
                    {
                      title: 'NPC 定义', width: 220,
                      render: (_v, r, i) => (
                        <SelectCell
                          width={200}
                          value={r.npcId}
                          options={catalog.npcs.map(n => ({ value: n.id, label: `${n.id} · ${n.name}` }))}
                          onChange={v => updateMap(m => { m.placements.npcs[i].npcId = Number(v); })}
                        />
                      ),
                    },
                    { title: 'x', dataIndex: 'x', width: 90, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.npcs[i].x = x; })} /> },
                    { title: 'y', dataIndex: 'y', width: 90, render: (v, _r, i) => <NumCell value={v} onChange={x => updateMap(m => { m.placements.npcs[i].y = x; })} /> },
                    {
                      title: '', width: 50,
                      render: (_v, _r, i) => (
                        <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => updateMap(m => { m.placements.npcs.splice(i, 1); })} />
                      ),
                    },
                  ]}
                />
              ),
            },
          ]}
        />
      </Panel>
    </>
  );
}

function tileImageUrl(map: GameMapV2, id: number): string {
  const res = (map.resources ?? []).find(r => Number(r.id) === Number(id));
  if (res?.file) return assetUrl(res.file);
  const idx = M6K_TILE_INDEX[Number(id)];
  return idx === undefined ? '' : `/studio/api/art/preview?template=tile:${idx}`;
}

function TilePalette({ map, brush, onPick }: {
  map: GameMapV2;
  brush: number;
  onPick: (index: number) => void;
}) {
  let base = 0;
  return (
    <div className="tile-palette">
      {(map.tiles ?? []).map(t => {
        const cols = Math.max(1, t.cols || 1);
        const rows = Math.max(1, t.rows || 1);
        const start = base;
        base += cols * rows;
        const url = tileImageUrl(map, Number(t.id));
        return (
          <div key={`${t.id}-${start}`} className="tile-palette-group">
            <div className="tile-palette-label">
              <span>{t.desc || t.kind || `图块 ${t.id}`}</span>
              <span className="mono">id {t.id} · {cols}×{rows}</span>
            </div>
            <div className="tile-palette-grid">
              {Array.from({ length: cols * rows }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  title={`${t.desc || t.id} · 变体 ${i}（索引 ${start + i}）`}
                  className={`tile-palette-cell${brush === start + i ? ' selected' : ''}`}
                  style={url ? {
                    backgroundImage: `url(${url})`,
                    backgroundSize: `${cols * 30}px ${rows * 30}px`,
                    backgroundPosition: `-${(i % cols) * 30}px -${Math.floor(i / cols) * 30}px`,
                  } : { background: TILE_KIND_COLORS[t.kind ?? ''] ?? '#3a3a3a' }}
                  onClick={() => onPick(start + i)}
                />
              ))}
            </div>
          </div>
        );
      })}
      <InlineHint>点击任意变体即切换地形笔刷；索引与 grid 中的展开下标一致。</InlineHint>
    </div>
  );
}

function PropPalette({ catalog, onPick }: {
  catalog: ContentCatalog;
  onPick: (id: number) => void;
}) {
  const usable = catalog.props.filter(p => p.files.length && !p.unsupported);
  const unsupported = catalog.props.filter(p => !p.files.length || p.unsupported);
  return (
    <div className="prop-palette">
      {usable.map(p => (
        <button key={p.id} type="button" className="prop-palette-cell" title={`${p.desc}（id ${p.id}）`} onClick={() => onPick(p.id)}>
          {p.files[0] ? <img src={assetUrl(p.files[0])} alt="" loading="lazy" /> : <span className="prop-palette-empty">无图</span>}
          <span>{p.desc || p.kind}</span>
        </button>
      ))}
      <InlineHint>
        点击装饰后进入放置模式，再点地图格子；Shift 连续放置。
        {unsupported.length ? ` 另有 ${unsupported.length} 个图集资产（${unsupported.map(p => p.id).join('/')}）未切片，已从素材面板隐藏。` : ''}
      </InlineHint>
    </div>
  );
}

function NpcFacts({ def }: {
  def?: {
    id: number; name: string; sprite?: number; modelId?: number; shopId?: number;
    questIds?: number[]; activityIds?: number[];
    dialogue?: Record<string, unknown>;
  };
}) {
  if (!def) return <InlineHint>引用定义不存在（NPC id 可能被删了）。</InlineHint>;
  const d = def.dialogue ?? {};
  return (
    <div style={{ marginTop: 8, borderTop: '1px solid #382c22', paddingTop: 8 }}>
      <Space wrap size={4} style={{ marginBottom: 6 }}>
        <Tag>sprite {def.sprite ?? '—'}</Tag>
        <Tag>modelId {def.modelId ?? '—'}</Tag>
        {def.shopId ? <Tag color="gold">商店 {def.shopId}</Tag> : null}
        {def.questIds?.length ? <Tag color="green">任务 {def.questIds.join(', ')}</Tag> : null}
        {def.activityIds?.length ? <Tag color="blue">活动 {def.activityIds.join(', ')}</Tag> : null}
      </Space>
      <div className="mono" style={{ lineHeight: 1.7 }}>
        <div>开场 g：{String(d.g ?? '—')}</div>
        <div>菜单 e：{String(d.e ?? '—')}</div>
        <div>正文 f：{String(d.f ?? '—')}</div>
        <div>标记 d：{String(d.d ?? '—')}</div>
      </div>
      <a href="#/entity" style={{ fontSize: 12 }}>去实体库编辑这个 NPC 定义 →</a>
    </div>
  );
}
