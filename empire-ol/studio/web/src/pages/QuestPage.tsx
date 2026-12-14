import { useMemo } from 'react';
import { Alert, Button, Divider, Input, Select, Space, Switch, Table, Tag } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { QuestDef, QuestType } from '@empire/studio-shared';
import { nextId } from '@empire/studio-shared';
import { Panel } from '@/components/Panel';
import { InlineHint, NumCell, StrCell } from '@/components/cells';
import { useWorldStore } from '@/store/worldStore';

const TYPES: Array<{ value: QuestType; label: string; target: string }> = [
  { value: 'kill', label: '击杀', target: '怪物定义 id' },
  { value: 'collect', label: '收集', target: '物品 id' },
  { value: 'talk', label: '对话', target: 'NPC id' },
  { value: 'visit', label: '到访', target: '地图 id' },
];

/** 与服务端 quests.js BUILTIN 对齐；一键导入后就能在表里改。 */
const BUILTIN_QUESTS: QuestDef[] = [
  {
    id: 1001, name: '初次狩猎', type: 'kill', count: 3,
    desc: '击败 3 只荒野狼/山贼', targetDefIds: [5001, 5002, 5101],
    reward: { exp: 100, gold: 50, items: [{ defId: 20001, count: 2 }] },
  },
  {
    id: 1002, name: '山贼清剿', type: 'kill', count: 2,
    desc: '击败 2 只山贼', targetDefIds: [5101],
    reward: { exp: 150, gold: 80, items: [{ defId: 10090, count: 1 }] },
  },
  {
    id: 1003, name: '备药', type: 'collect', count: 5,
    desc: '收集 5 瓶金创药', targetDefIds: [20001],
    reward: { exp: 80, gold: 120, items: [] },
  },
  {
    id: 1004, name: '野猪威胁', type: 'kill', count: 2,
    desc: '击败 2 只野猪', targetDefIds: [5201, 5202],
    reward: { exp: 200, gold: 100, items: [{ defId: 20002, count: 2 }] },
  },
];

function idsToText(ids: number[] | undefined): string {
  return (ids ?? []).join(', ');
}
function textToIds(text: string): number[] {
  return text.split(/[\s,;]+/).filter(Boolean).map(Number).filter(n => Number.isInteger(n) && n > 0);
}
function rewardItemsText(q: QuestDef): string {
  return (q.reward?.items ?? []).map(i => `${i.defId}:${i.count ?? 1}`).join(', ');
}
function parseRewardItems(text: string): Array<{ defId: number; count: number }> {
  return text.split(/[\s,;]+/).filter(Boolean).flatMap(part => {
    const [a, b] = part.split(':');
    const defId = Number(a);
    const count = Number(b ?? 1);
    return Number.isInteger(defId) && defId > 0 ? [{ defId, count: Number.isInteger(count) && count > 0 ? count : 1 }] : [];
  });
}

export function QuestPage() {
  const catalog = useWorldStore(s => s.world?.catalogs);
  const updateCatalog = useWorldStore(s => s.updateCatalog);
  if (!catalog) return null;

  const quests = catalog.quests ?? [];
  const questOptions = useMemo(() => quests.map(q => ({ value: q.id, label: `${q.id} · ${q.name}` })), [quests]);

  const addQuest = () => {
    updateCatalog(c => {
      c.quests = c.quests ?? [];
      c.quests.push({
        id: nextId(c.quests), name: '新任务', type: 'kill', count: 1,
        targetDefIds: [], minLevel: 1, reward: { exp: 10, gold: 10, items: [] },
        desc: '',
      });
    });
  };

  const seedBuiltin = () => {
    updateCatalog(c => {
      c.quests = c.quests ?? [];
      for (const q of BUILTIN_QUESTS) {
        if (!c.quests.some(x => Number(x.id) === q.id)) c.quests.push(structuredClone(q));
      }
      c.quests.sort((a, b) => Number(a.id) - Number(b.id));
    });
  };

  return (
    <div className="studio-page-grid">
      <Alert
        type="info"
        showIcon
        message="任务 / 关卡目标"
        description="catalogs.quests 直接下发给服务端 quests.js 与客户端 r107/任务窗。任务类型、目标、奖励、前置链都在这张表里；NPC 可接任务在下方绑定。"
      />

      <Panel
        title={<Space>任务定义 <Tag>{quests.length} 条</Tag></Space>}
        extra={(
          <Space>
            <Button size="small" onClick={seedBuiltin}>导入内置 4 条</Button>
            <Button size="small" type="primary" icon={<PlusOutlined />} onClick={addQuest}>新增任务</Button>
          </Space>
        )}
      >
        <Table
          size="small"
          rowKey="id"
          pagination={{ pageSize: 12, showSizeChanger: true }}
          dataSource={quests}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: 'id', dataIndex: 'id', width: 90, render: (v, _r, i) => <NumCell value={v} onChange={x => updateCatalog(c => { c.quests[i].id = x; })} /> },
            { title: '名称', dataIndex: 'name', width: 160, render: (v, _r, i) => <StrCell width={150} value={v} onChange={x => updateCatalog(c => { c.quests[i].name = x; })} /> },
            {
              title: '类型', dataIndex: 'type', width: 100,
              render: (v: QuestType | undefined, _r, i) => (
                <Select
                  size="small" style={{ width: 90 }} value={v ?? 'kill'}
                  options={TYPES.map(t => ({ value: t.value, label: t.label }))}
                  onChange={x => updateCatalog(c => { c.quests[i].type = x; })}
                />
              ),
            },
            {
              title: '目标 id', width: 190,
              render: (_v, r, i) => (
                <Input
                  size="small" defaultValue={idsToText(r.targetDefIds)}
                  placeholder={TYPES.find(t => t.value === (r.type ?? 'kill'))?.target ?? 'id,id'}
                  onBlur={e => updateCatalog(c => { c.quests[i].targetDefIds = textToIds(e.target.value); })}
                />
              ),
            },
            { title: '数量', dataIndex: 'count', width: 80, render: (v, _r, i) => <NumCell value={v ?? 1} min={1} onChange={x => updateCatalog(c => { c.quests[i].count = Math.max(1, x); })} /> },
            { title: '最低等级', dataIndex: 'minLevel', width: 96, render: (v, _r, i) => <NumCell value={v ?? 1} min={1} max={255} onChange={x => updateCatalog(c => { c.quests[i].minLevel = Math.max(1, x); })} /> },
            {
              title: '前置任务', width: 180,
              render: (_v, r, i) => (
                <Select
                  mode="multiple" size="small" style={{ minWidth: 160 }} value={r.prerequisites ?? []}
                  options={questOptions.filter(o => o.value !== r.id)}
                  onChange={x => updateCatalog(c => { c.quests[i].prerequisites = x as number[]; })}
                />
              ),
            },
            {
              title: '奖励 exp / gold', width: 170,
              render: (_v, r, i) => (
                <Space size={4}>
                  <NumCell value={r.reward?.exp ?? 0} onChange={x => updateCatalog(c => {
                    c.quests[i].reward = { ...(c.quests[i].reward ?? {}), exp: Math.max(0, x) };
                  })} />
                  <NumCell value={r.reward?.gold ?? 0} onChange={x => updateCatalog(c => {
                    c.quests[i].reward = { ...(c.quests[i].reward ?? {}), gold: Math.max(0, x) };
                  })} />
                </Space>
              ),
            },
            {
              title: '奖励物品（defId:count）', width: 190,
              render: (_v, r, i) => (
                <Input
                  size="small" defaultValue={rewardItemsText(r)} placeholder="20001:2"
                  onBlur={e => updateCatalog(c => {
                    c.quests[i].reward = { ...(c.quests[i].reward ?? {}), items: parseRewardItems(e.target.value) };
                  })}
                />
              ),
            },
            {
              title: '自动接', dataIndex: 'autoAccept', width: 70,
              render: (v, _r, i) => <Switch size="small" checked={!!v} onChange={x => updateCatalog(c => { c.quests[i].autoAccept = x; })} />,
            },
            {
              title: '可重复', dataIndex: 'repeatable', width: 70,
              render: (v, _r, i) => <Switch size="small" checked={!!v} onChange={x => updateCatalog(c => { c.quests[i].repeatable = x; })} />,
            },
            {
              title: '链下一条', width: 180,
              render: (_v, r, i) => (
                <Select
                  size="small" style={{ width: 160 }} allowClear value={r.chainNextId ?? undefined}
                  options={questOptions.filter(o => o.value !== r.id)}
                  onChange={x => updateCatalog(c => { c.quests[i].chainNextId = x ?? undefined; })}
                />
              ),
            },
            {
              title: '', width: 60,
              render: (_v, _r, i) => (
                <Button size="small" type="link" danger onClick={() => updateCatalog(c => { c.quests.splice(i, 1); })}>删</Button>
              ),
            },
          ]}
        />
        <InlineHint>
          击杀任务的目标是怪物定义 id（catalogs.monsters），收集是物品 id，对话是 NPC id，到访是地图 id；
          前置任务按 claimed 状态判断，chainNextId 用于任务链校验。
        </InlineHint>
      </Panel>

      <Panel title="NPC 可接 / 可交任务" size="small">
        <Table
          size="small"
          rowKey="id"
          pagination={false}
          dataSource={catalog.npcs}
          columns={[
            { title: 'NPC', width: 200, render: (_v, n) => <span>{n.id} · {n.name}</span> },
            {
              title: 'questIds', render: (_v, n) => (
                <Select
                  mode="multiple" size="small" style={{ minWidth: 320 }}
                  value={n.questIds ?? []}
                  options={questOptions}
                  onChange={x => updateCatalog(c => {
                    const npc = c.npcs.find(z => Number(z.id) === Number(n.id));
                    if (npc) npc.questIds = x as number[];
                  })}
                />
              ),
            },
            { title: '活动', render: (_v, n) => <span className="mono">{(n.activityIds ?? []).join(', ') || '—'}</span> },
          ]}
        />
        <Divider style={{ margin: '10px 0' }} />
        <InlineHint>NPC 的 questIds 会进 r91 任务列表和 ba 菜单；发布后客户端靠近 NPC 就能接/交。</InlineHint>
      </Panel>
    </div>
  );
}