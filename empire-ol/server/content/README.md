# 内容包目录

`world.v2.json` 是 V2 内容模型的一个完整起点，所有玩法数据都在这里：

| 字段 | 说明 |
|---|---|
| `catalogs.tiles` | 地面图块组（id/cols/rows/walk） |
| `catalogs.props` | 装饰/建筑资源（9000+，files 是多帧 PNG） |
| `catalogs.npcs` | NPC 定义（模型/对话/商店/任务/活动） |
| `catalogs.objects` | 可交互 ba 物件（宝箱/传送门/采集物） |
| `catalogs.monsters` | 怪物定义（战斗模型/15 个 short/掉落） |
| `catalogs.monsterGroups` | 怪物组（地图 ba 的 `p[0]` 引用） |
| `catalogs.items` / `equipment` | 物品/装备模板 |
| `catalogs.skills` | 完整 GameSkill 字段（攻击类型/蓝耗/词条/需求等级/冷却） |
| `catalogs.quests` | 任务（类型/目标/计数/奖励/前置/等级/任务链/NPC） |
| `catalogs.activities` | 活动（r91 窗口条目 + 时间窗 + action + 奖励） |
| `catalogs.shops` | 商店（物品/价格/库存/补货/货币/回收率） |
| `catalogs.portals` | 传送门定义 |
| `maps[]` | 地形 + `placements`（NPC/物件/怪物/装饰/传送门摆放） |
| `playerDefaults` | 新角色初始背包/装备/仓库/技能/自动接取任务 |

## 流程

```bash
cd server
npm run content:check -- content/world.v2.json   # 校验引用
# 改内容……
npm run content:check -- content/world.v2.json
EMPIRE_CONTENT_FILE=content/world.v2.json npm run dev
```

修改后重启服务端即可；J2ME 客户端重新进图/打开面板会拉到新数据。

## 常用编辑点

- **加怪**：`catalogs.monsters` 加定义（id 避开 9000-9999）→
  `catalogs.monsterGroups` 加组 → 地图 `placements.mobs` 摆位置。
- **加任务**：`catalogs.quests` 加定义（奖励物品/技能必须存在）→
  NPC `questIds` 关联（可选）→ 新角色自动接取用 `playerDefaults.quests`。
- **加活动**：`catalogs.activities` 加定义；**id 必须 >= 10000**
  （客户端 `ai.n()` 阈值），否则活动窗只会显示 Event Details。
  `action.command` 仅作展示/扩展，客户端「Enter event map」发的是
  `ce type4`，服务端按行里的目标 id 执行；`reward` 支持经验/金币/物品/技能。
- **加商店**：`catalogs.items` 先有物品 → `catalogs.shops.items` 引用，
  `stock/restockSec` 控制限购补货。
- **加地图**：复制一张 map，改 `id/name/grid/world/placements`，再配 portal。

详细字段与校验规则见仓库根目录 `CONTENT.md`。
