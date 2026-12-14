# 品牌配置与替换资源

本项目是对原 J2ME 游戏协议的独立重制。**所有面向用户的产品名、Logo、商标、版权文案、客户端标题图和 MIDlet 元信息都集中在这里**，不再散落在服务端 / 创作台 / JAR 补丁脚本中。

> 法务提示：原作的商标、美术、文案仍归其权利方所有。仓库里的 `jar/`、`apk/`、`analysis/` 仅作为兼容性研究和历史证据保留；交付给玩家的产物使用本目录定义的原创品牌版本。

## 1. 当前品牌

| 字段 | 值 |
|---|---|
| 中文名 | 王者帝国 |
| 英文名 | King's Empire |
| 全称 | 王者帝国OL / King's Empire Online |
| 制作商 | xiaochao |
| 创作台 | xiaochao 创作台 / xiaochao Studio |
| 标语 | 王者之路，帝国远征 |
| 主色 | `#d2602e`（余烬橙） |
| 辅色 | `#f0c262`（古金） |
| 版权 | ©2026 xiaochao |

视觉母题是「原作标题画余烬重涂 + 盾徽 / 火焰 / 古金字标」。所有图形都只使用本目录内的重涂底图与原创 SVG，不直接沿用原作的商标字标。

## 2. 文件结构

```
branding/
├── branding.json              # 唯一事实来源（名称/法务/主题/资源/迁移规则）
├── schema.json                # JSON Schema，编辑器可校验
├── derive-original-assets.py  # 原作标题画 / 图标 → 余烬重涂底图
├── render-assets.mjs          # SVG → PNG（无头 Chrome，按精确尺寸截图）
├── assets/
│   ├── source/
│   │   ├── title-art.png          # 原作标题画重涂底图 240×212（旧字标已裁掉）
│   │   └── icon-art.png           # 原作图标重涂底图 48×48
│   ├── logo-mark.svg              # 品牌符号（透明，盾徽 + 火焰）
│   ├── logo-wordmark.svg          # 横版组合标（透明）
│   ├── favicon.svg                # 站点图标
│   ├── title-screen.svg/.png      # J2ME 标题画面 240×320（不透明）
│   ├── client-icon.svg/.png       # MIDlet 图标 48×48（不透明）
│   ├── client-logo.svg/.png       # 竖版客户端 Logo 79×112（透明）
│   ├── client-wordmark.svg/.png   # 横版客户端 Logo 120×63（透明）
│   ├── background.svg/.png        # 客户端 /BG.png 130×130（透明水印）
│   ├── logo-mark-512.png          # 应用商店/文档用大图
│   └── logo-wordmark-720.png      # 文档/横幅用大图
└── preview/
    └── brand-sheet.png            # 全套素材预览（白底/暗底）
```

## 3. 二创与重涂流程

原始素材来自逆向研究目录，体积大且不入库：

- `jar/title/title.png`：原作标题画（240×320，含旧字标）
- `jar/icon.png`：原作 48×48 角色图标

重涂脚本只做两件事：**改颜色、换文字**，不重画角色。

```bash
# 1) 原图 → 余烬色底图（保留皮肤/金饰，把绿/青/蓝压到琥珀—赤铜）
python3 branding/derive-original-assets.py

# 2) 底图 + 新字标 SVG → 全部 PNG
node branding/render-assets.mjs
```

规则：

- 红 / 橙 / 肤色 / 金色保留，只做轻微暖色平衡；
- 黄绿 / 绿 / 青 / 蓝统一压到琥珀—赤铜；
- 标题画顶部 108px 是原作字标，脚本直接裁掉，只输出角色画（240×212），
  再由 `title-screen.svg` 在 `y=108` 处拼接并叠上深色匾额与
  「王者帝国 / KING'S EMPIRE ONLINE」——旧商标不会随底图进入仓库；
- 火焰、盾徽、分隔线、字标均为本目录原创 SVG。

`assets/source/*.png` 已随仓库提交，所以**没有原包也能重新渲染**；只有想换配色或原图时才需要重跑第 1 步。

预览全套效果（白底 / 暗底）：

```bash
open branding/preview/brand-sheet.png
```

## 4. 换品牌要改哪里

只改 `branding/branding.json` 即可，不需要动代码：

- `product.*`：产品名、英文名、标语、默认地图名、服务器显示名、官网/客服邮箱
- `studio.*`：创作台名称与描述
- `legal.*`：版权行、制作商、免责声明
- `theme.*`：余烬橙/古金/暖深色底等主题色（前端用 CSS 变量即时应用；Ant Design 组件的主题色在构建时读取同一份默认值）
- `assets.*`：品牌资源路径（相对仓库根目录）
- `client.*`：JAR 的 `MIDlet-Name` / `MIDlet-Vendor` / `MIDlet-Description`
- `legacy.replacements`：把原作残留文案（`lakoo`、`Empire`、`©2009 拉阔游戏` 等）替换成当前品牌的规则，按数组顺序执行

改完名称/配色后，同步跑一遍 `node branding/render-assets.mjs`（字标文字写在各 SVG 里），再按第 7 节校验。

常用字段还可以用环境变量临时覆盖（部署时很方便）：

```bash
BRAND_PRODUCT_NAME="王者帝国" \
BRAND_PRODUCT_NAME_EN="King's Empire" \
BRAND_STUDIO_NAME="xiaochao 创作台" \
BRAND_COPYRIGHT="©2028 xiaochao" \
node server/src/index.js
```

完整环境变量见 `server/src/branding.js` 的 `ENV_OVERRIDES`。也可以用 `BRAND_CONFIG=/path/to/branding.json` 指向另一份完整配置。

## 5. 各端如何使用

### 游戏服务端

`server/src/branding.js` 启动时加载配置：

- `world.js` / `protocol.js` 的默认地图名
- `handlers.js` 的服务器列表显示名、t4/t5 文案出口层替换
- `index.js` 启动日志
- `jar-service.js` 生成客户端 JAR 时调用 `tools/apply-branding.mjs`

### 创作台

- 后端 `GET /studio/api/branding` 返回公开字段与资源 URL
- 前端侧边栏 Logo、产品名、浏览器标题、favicon、主题色都由该接口驱动
- 资源通过 `/studio/branding/*` 静态托管

### 客户端 JAR

`tools/apply-branding.mjs` 在 `localize` 之后、URL patch 之前执行，替换：

1. `META-INF/MANIFEST.MF`：MIDlet 名称/厂商/描述；删除原厂付费与推广地址
2. `t1/t2/t4/t5` 文案表：逐条应用 `legacy.replacements`
3. class 常量池：UI 文案中的 `Empire` / `lakoo` / `©2009` / 旧支付域名 / `lkt/bbs`
4. 图片：`title/title.png`、`icon.png`、`logo/0.png`、`logo/1.png`、`BG.png`

> **站点部署也必须走这条流水线。** `tools/e2e.sh` 在 patch 前强制执行
> `apply-branding.mjs`；曾经漏掉这一步，导致 `games/jar/帝国OL-local-*.jar`
> 仍是 `lakoo.cn` / “Powered by Lakoo” 的原始包。

单独运行：

```bash
node tools/apply-branding.mjs build/empire-zh-local.jar /tmp/kingsempire.jar
```

输出前会做**品牌残留检查**：`lakoo`、`拉阔`、`©2009`、`©2011`、`Pinoyden`、
`HUI 2.02`、`More Handler App`、`dzebb`、`mzoneph`、`ykhandler`、
`211.147.250.193`、`gmp.i139.cn`、`lkt/bbs`、以及**不属于当前品牌词**的
`Empire` / `帝国` 任一命中都会报错并拒绝产出 JAR。

因为当前品牌名本身就含「帝国 / Empire」，检查前会先剥掉 `王者帝国`、
`王者帝国OL`、`King's Empire` 等当前品牌词，再扫描剩余文本；所以这些词不会
误报，而裸的「帝国」「Empire」仍会被拦下。替换函数同样先保护当前品牌词，
重复执行不会出现「王者王者帝国」或「King's King's Empire」。

## 6. 新增一条替换规则

例如发现新的原作文案「Lakoo Games」：

```json
{ "find": "Lakoo Games", "replace": "xiaochao" }
```

规则是**纯字符串替换、区分大小写**，按数组顺序执行。长词放前面（`lakoo.cn` 必须放在 `lakoo` 前），避免把域名拆坏。当前品牌词会被自动保护，不会被后续规则二次替换。

## 7. 校验

```bash
cd server && npm test            # 含 branding.test.js：配置/覆盖/幂等/迁移/资源尺寸
cd studio && npm test            # 含创作台 branding API 视图
```

`server/test/branding.test.js` 会检查五个客户端 PNG（含 `BG.png` 130×130）的尺寸是否与 JAR 槽位一致，
并验证 `MIDlet-Name` 不再包含 `HandlerUI`、旧支付/渠道域名会被替换、品牌替换幂等。改图后如果尺寸不对会直接失败。

站点交付前建议再跑一次：

```bash
EMPIRE_SERVER_PORT=18790 bash tools/e2e.sh host.docker.internal
# 解包 games/jar/kingsempire-local-*.jar，确认 MANIFEST 是 King's Empire、无 lakoo 残留
```

## 8. 有意保留的内部标识

以下名称不会展示给玩家，保留是为了不破坏现有脚本/部署，不属于产品品牌：

- `EMPIRE_*` 环境变量与 `empire-ol/` 目录名
- `@empire/studio-*` workspace 包名
- 协议文档里对原作 `Empire Online` / `lakoo` 的历史引用（用于说明兼容目标和证据来源）
- `jar/`、`apk/`、`analysis/` 里的逆向研究素材

如果要做一次彻底的技术重命名，建议单独开 PR 用 `codemod` 处理，避免和品牌交付混在一起。