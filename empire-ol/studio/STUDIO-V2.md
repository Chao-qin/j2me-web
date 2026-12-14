# 创作台 v2：从 CRUD 页面到资产 / 创作 / 发布三层

> 设计原型：`studio/design/index.html`（可直接双击打开）。
> 本文记录正式迁移后的信息架构、精灵的真实使用方式、开源项目调研结论，以及还没做完的缺口。

## 1. 为什么要重做

旧版把数据表直接拆成 11 个导航页：地图、角色、实体、战斗、任务、等级、物品、技能、静态资源、美术、发布。
问题不在页面数量，而在：

1. **没有资产层**：解包出来的 3,347 个 APK 文件、43 个 JAR ani、59 个服务端 PNG 只是“能看”，
   没有稳定 ID、规格、来源、血缘和“能不能被引擎消费”的判定。
2. **没有统一文档模型**：每个页面各改一份数据，靠 `world.json` 兜底；选择、撤销、图层、检查器
   不共享，做不了连续创作。
3. **没有构建/发布闭环**：编辑、校验、构建产物、revision、reload、冒烟、回滚散在不同页面。

v2 把导航收敛成 7 个工作区：

```
总览 → 资源库 → 场景 → 精灵 → 角色 → 内容 → 构建发布
```

它们对应三层：

| 层 | 工作区 | 职责 |
|---|---|---|
| 资产层 | 总览 / 资源库 | 解包、登记、规格、缩略图、血缘、复用为装饰/瓦片 |
| 创作层 | 场景 / 精灵 / 角色 / 内容 | 同一份 V2 文档上的地图、索引色精灵、Actor、catalogs |
| 发布层 | 构建发布 | 校验 → 保存 → revision → reload → r13/r90 golden → 回滚 |

## 2. 正式 studio 里已经接上的真实能力

不是把 HTML 原型搬进 React，而是复用已经被测试覆盖的链路：

- **场景**：`SceneEditorPage` + `MapCanvas` + `worldStore`，画布优先：左侧缩略资产盘、中间全幅画布、
  右侧只在选中时出现检查器；场景属性/图块组收进「场景设置」抽屉。包含地形笔刷、自动拼贴、碰撞笔刷、
  装饰/角色/传送门摆放、图层、缩放/平移、撤销/重做、PG 反向导入。
- **精灵**：`SpriteEditor`，索引色像素编辑、模板锁定、硬 linter、草稿、导出资产包、JAR 注入。
- **角色**：`ActorPage` + `/art/desc.png` 预览；外观只维护 `descId / face / partCode`。
- **部件换装**：`PartPreview` + `/art/parts`，直接按 `ar.a()` 规则渲染 16 格矩阵。
- **人物合成**：`PlayerComposer` + `/art/player/bases`，基础体 200/300/500/600、face 2 bit。
- **发布**：`PublishPage` + `api.revisions`，保存、发布、reload、golden、diff、回滚、测试、重启。

新增的两条只读 API：

```
GET /studio/api/resources/:id/entries?category=&q=&offset=&limit=
GET /studio/api/resources/:id/file/:file
```

前者按 manifest 分页列条目（默认 200 / 最多 500），后者只服务 manifest 内的文件，
文件名必须命中白名单，避免路径穿越。资源库的缩略图、规格和“登记为装饰/瓦片”都走这两条。

## 3. 精灵到底怎么用（这次补上的关键认知）

### 3.1 `/ani` 不是“帧动画图集”

JAR 里的 `/ani/<id>` 是**索引色 PNG + 二进制动画描述**：

- PNG 是 sprite 部件图集，画布尺寸/位深/PLTE/tRNS 都被模板锁定；
- 动画描述是 `[首字节条数][每条 5 字节帧记录]`，帧切分由描述决定；
- 编辑器不能靠“看图片猜 3×2 网格”，否则导出的帧和客户端 `ar.a()` 对不上。

`SpriteEditor` 右侧的「帧记录（引擎切图依据）」就是描述里的 `key/sx/sy/sw/sh`，
`读取/保存` 都围绕这条契约，而不是围绕视觉网格。

### 3.2 sprite 索引段才是换装开关

`ar.a(byte model, int partCode, boolean gender)` 按 sprite 索引段做替换：

| 段 | 受控位 | 含义 |
|---|---|---|
| 7000–7999 | `partCode & 3` | 同部位换款/换色，4 档 |
| 8000–8999 | `(partCode >> 2) & 3` | 显隐/偏移，4 档；8044 恒显 |
| 3000–3999 | 同上 | 仅 model 6/7 的专用段 |

`partCode` 只有 8 bit，所以最多 **4×4=16** 种组合；线上编码是
`bz = (partCode << 8) | baseModel`。超出 16 格只能扩充 ani 的 sprite 索引段，
不能靠“多加几层”。

### 3.3 预览必须走服务端规则

正式 studio 的角色/部件预览全部走：

```
/art/actor.png?model=&gender=&partCode=&frame=
/art/desc.png?desc=&face=&partCode=&frame=
/art/actor/meta
/art/desc/meta
/art/parts
```

这些接口内部调用 `ar.a()` 的同一套渲染，返回图层替换明细（原 sprite → 段 → 替换为/隐藏）。
所以「所见即协议」，不是把整张 PNG 当立绘贴上去。

### 3.4 资源消费路径：HTTP 还是 JAR

| 资源 | 客户端从哪里取 | 服务端发什么 | 新增/修改后要重出 JAR 吗 |
|---|---|---|---|
| 地图地形 / 装饰 PNG | 运行时 HTTP | r13 bit19/20 的资源路径/段 | **不用** |
| 角色 / 怪物帧图 `/ani` | 客户端自己的 JAR | `descId` / `model` / `bz` / `partCode` / `face` | **要** |
| 动画描述（5 字节帧记录） | JAR | 只发描述 id | **要** |
| sprite 索引段（7000/8000/3000） | JAR | `partCode` 8 bit | **要** |
| 地图摆放 / NPC / 商店 / 任务 | world.json → 协议 | 实体 id 与坐标 | **不用** |

所以“后端数据发给客户端，客户端取碎片合并”这句话**只对了一半**：

- 服务端确实只发选择器（id / partCode / face / 坐标），不发角色 PNG；
- 但角色碎片不在服务端，而是在客户端 JAR 里。客户端用 JAR 里的 `/ani` 按描述合成；
- Studio 里的 `/art/desc.png`、`/art/actor.png` 是**服务端复刻同一套合成规则做预览**，
  不代表游戏客户端会去请求它；
- 只有地图瓦片/装饰走 HTTP，所以它们不需要重出 JAR。

结论：**只改数据 → 不用 JAR；改像素/帧/sprite 段 → 必须重出 JAR。**

### 3.5 产出物链路

```
模板派生 → 索引色编辑 → linter（尺寸/位深/PLTE/tRNS/越界索引）
  → 草稿 → 导出资产包（ani/<id> + anim/<id>.bin + manifest.json）
  → 需要新角色帧时注入 JAR → r13/r90 冒烟
```

地图瓦片/装饰走 HTTP（r13 bit19/bit20），不需要重出 JAR；角色帧图和 sprite 索引段要重出 JAR。

## 4. 开源项目调研与采用

| 项目 | 值得借的点 | 我们怎么用 |
|---|---|---|
| [Tiled](https://github.com/mapeditor/tiled) | 地形层 / 图块集 / 对象层 / Wang 自动拼贴 | 已有 tile group + autotile + placement 对象层；场景工具栏沿用这套心智 |
| [LDtk](https://github.com/deepnight/ldtk) | 实体定义与实例分离、世界/关卡层级、单项目 JSON | 对应 `catalogs` 定义 + `placements` 引用；V2 文档模型已按此组织 |
| [LibreSprite](https://github.com/LibreSprite/LibreSprite) | 索引色像素编辑、帧时间线、调色板锁定 | `SpriteEditor` 的调色板锁定 / 越界索引 lint / 原版对照 |
| [Piskel](https://github.com/piskelapp/piskel) | 浏览器内帧预览、播放、洋葱皮 | 人物合成的播放/帧滑杆；后续可加洋葱皮 |
| [Pixelorama](https://github.com/Orama-Interactive/Pixelorama) | 图层 + 动画时间线 | 部件图层的合成视图参考 |
| [Free Texture Packer](https://github.com/FreeTexPacker/FreeTexPacker) | 图集打包 / JSON 元数据 | 资源包导入后的切片、manifest、复用为装饰/瓦片 |
| [libGDX TexturePacker](https://github.com/libgdx/libgdx) | Java 生态 atlas region 元数据 | 参考 region 组织；游戏侧仍是 J2ME，不直接引入运行时 |
| [Spritesmith](https://github.com/twolfson/spritesmith) | Node 侧 sprite sheet 生成 | 后续批量切片/打包的候选实现 |

**没有直接嵌入这些编辑器**：本项目的硬约束是 J2ME 的 `/ani` 描述和 8-bit partCode，
通用编辑器无法直接产出可被客户端消费的格式。采用它们验证过的数据模型和交互，
导出仍由 `ani.ts` / `export.ts` / `jar.ts` 负责。

## 5. 代码迁移清单

新增：

- `web/src/pages/OverviewPage.tsx` — 真实统计、流水线、修订
- `web/src/pages/AssetsPage.tsx` — APK 包 / JAR 美术 / 服务端素材三源资源库
- `web/src/pages/SceneEditorPage.tsx` — 可视化场景编辑器（复用 MapCanvas 内核）
- `web/src/pages/SpritePage.tsx` — 模板 / 像素编辑 / 人物合成 / 部件换装 / JAR / 使用说明
- `web/src/pages/ActorStudioPage.tsx` — 角色合成壳层；`ActorPage` 改为可视化角色卡（预览 / 引用 / 关键标签，新建角色排在最前）
- `web/src/pages/ContentPage.tsx` — 实体/战斗/任务/等级/物品/技能统一工作区
- `web/src/pages/BuildPage.tsx` — 构建发布壳层 + 真实 PublishPage
- `server/test/resources.test.ts` — 资源库分页/文件白名单测试

修改：

- `web/src/App.tsx` — 新壳层、命令面板（⌘K）、全局保存/撤销、7 工作区路由
- `web/src/navigation.ts` — 7 个工作区
- `web/src/styles.css` — v2 设计令牌与布局（保留旧组件的样式）
- `web/src/api/client.ts`、`web/src/hooks/queries.ts` — 资源条目/文件 URL、revisions
- `server/src/routes.ts` — 资源条目与文件服务

删除：

- `web/src/pages/ArtPage.tsx`（被 SpritePage 取代）
- `web/src/pages/AssetPage.tsx`（被 AssetsPage 取代）

## 6. 自查：还欠缺什么

按优先级：

1. **图集切片器 UI**：后端已有 `resources/prop`、`resources/tile` 复用接口，但“框选图集单元 →
   生成单帧 PNG → catalog 条目”的交互还没做；建筑 kit / 巨龙分件仍需要它。
2. **拖拽资产到场景**：资源库 → 场景的 drag/drop 还没有；现在是“选资产 → 点画布放置”。
3. **场景多选 / 框选 / 对齐**：目前是单对象选择 + 拖动；批量移动/对齐还没做。
4. **资源库列表虚拟化**：3,347 条分页 120 已可用；如果要全量滚动，接 `react-window`。
5. **发布环境分层**：目前是单环境 revision；生产/预发晋级、审批、审计还需要后端表。
6. **权限**：`STUDIO_TOKEN` 已有，但没有角色（作者/审核/发布者）和操作审计。
7. **精灵洋葱皮/导出 GIF**：Piskel 式交互只做到播放/帧滑杆；洋葱皮、GIF/序列导出未做。
8. **资产血缘图**：资源库有 lineage 文本，但还没有可点击的引用图。

## 7. 验证

```bash
cd studio
npm run typecheck
npm run build
npm test
./studio.sh start   # http://127.0.0.1:8920/studio/
```

打开后按 `⌘K`（或点顶部搜索）可以直接跳工作区；`1..7` 切页；`⌘Z` / `⇧⌘Z` 撤销重做。
