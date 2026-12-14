# 资源包全量扫描（JAR / build / APK / 服务端）

> 扫描时间：2026-12-14。只读扫描，不改包内容。
> 范围：`jar/`、`build/*.jar`、`apk/`（解包目录与 `apk/frames`）、
> `server/assets/`、`studio/resources/*`。按 SHA-1 去重后统计。

## 1. 结论

- 全仓去重后约 **3,732 个媒体文件**：3,360 PNG、196 JPG、42 OGG、134 class（class 不是美术）。
- **地图地面容器只有一套**：`/m/5k` 45 个 tile id + `/m/6k` 45 张图，所有 build JAR 的
  `m/5k`、`m/6k` 哈希完全一致，没有第二套地面。
- **角色/动画资源比之前看到的多**：
  - 原始 JAR：43 个 `/ani` 容器、495 个可切精灵、222 条动画描述；
  - `build/empire-zh-latest.jar` 额外 34 张注入精灵（`ani/spr/*.png`）；
  - APK `frames/` 有 5 个动画容器解码出的 **196 帧 + 42 条音频**；
  - APK 资源包 `base.apk` 有 2,967 张 PNG，其中 2,950 张是 Android UI。
- 地面仍然只有 JAR 里那套；**没有更多地面瓦片容器**。完整 45 张清单见
  `analysis/M6K-TILE-CATALOG.md`。

## 2. 按来源

| 来源 | 规模 | 内容 | 当前用途 |
|---|---|---|---|
| `jar/` | 6.3 MB | `/m/5k`+`/m/6k` 45 张地面；`/ani` 43 容器；`common/` 11 PNG；`title/logo`；`p3` | 地面、角色部件、UI |
| `build/*.jar` | 8 个包，975 KB–1.0 MB | 7 个包与原始 JAR 资源一致；`empire-zh-latest/local` 多 34 张 `ani/spr` PNG + 49 个 `.fr/.spr` | 注入 NPC/部件/头像/道具 |
| `apk/` | 74 MB | 3,339 个 `res/*` 文件；`assets/ani` 17 容器；`frames/` 解码帧与音频 | Android UI、动画参考、音频 |
| `server/assets/` | 336 KB | 75 张 PNG：tiles / sprites / characters / injected | 游戏运行时 HTTP 资源 |
| `studio/resources/base-*` | 63 MB | 3,347 条导入记录（2,967 PNG + 324 XML 等） | 资源库的 APK 源 |

## 3. 这次新挖出来、并已接入的资源

### 3.1 注入精灵 34 张

从 `build/empire-zh-latest.jar` 的 `ani/spr/` 解出，复制到
`server/assets/injected/`。包括：

- 人物部件：`11139–11146`（身体/衣服/手脚）、`11071`；
- 头像/半身：`18373/18375/18377/18378/18657/18743/18749/18755/6000/6004`；
- 道具/特效：`513–516` 宝石、`11213` 翅膀、`7164` 法阵、`11163` 建筑部件、
  `11164` 宝箱、`11176` 门、`10090/10110/10140/11008/11086/11133` 技能特效。

它们现在会出现在：

- 资源库「角色 / 装饰」用途；
- 精灵工作台的 `asset:injected/*` 模板；
- `server/assets/injected/` 静态文件。

另外把 JAR 的 UI/标题/logo 参考图复制到 `server/assets/reference/`（18 张）：
`common/*.png`、`title/title.png`、`logo/*.png`、`BG.png`、`icon.png`、`a.png`，
以及从 `common/p3` 剥掉 3 字节头得到的 18×56 索引色 PNG。它们只作 UI 参考，
不参与地图/协议。

### 3.2 APK 解码帧 196 张 + 音频 42 条

`apk/frames/manifest.json` 把 5 个动画容器（20/21/34/36/37）解码成逐帧 PNG/JPG，
另外抽出 42 条 OGG。现在资源库的「动画帧 / 音频」用途会列出它们：

- 帧：`apk-frames/<容器>/<帧名>`，可预览、对照动作；
- 音频：`apk-audio/<name>.ogg`，检查器里可直接试听。

这两类当前只做参考/试听；要进客户端仍需按 JAR 资源规则注入。

### 3.3 45 张地面全部登记

之前 `TILE_CATALOG` 只有 12 个，现在补了 398（原生无缝草地）；其余 33 个在
`analysis/M6K-TILE-CATALOG.md` 里按用途/接缝数值列出，方便后续挑过渡、草边、水岸。

## 4. 未接入/限制

- APK 2,950 张 UI 图：主要在 `studio/resources/base-*`，可浏览/切片，但大多数是
  Android 分辨率适配图，不是 24px 像素素材，不能直接当地图瓦片。
- `apk/assets/ani` 的 17 个容器：已由 `frames` 解码出 5 个；其余容器只在 APK 包里，
  需要时再扩展 `frames` 生成器。
- `jar/common/p3` 已剥头导出为 `server/assets/reference/ui/p3.png`（18×56 索引色），
  用途仍按 UI 参考处理。
- 地图地面没有第二套容器；石板仍无原生无缝块，601 是羽化生成。

## 5. 复现

```bash
# 地面清单
python3 tools/make-seamless-tile.py --container jar/m/6k --index 41 --cx 0 --cy 0 \
  --out server/assets/seamless_stone.png

# 注入精灵
mkdir -p server/assets/injected
unzip -j -o build/empire-zh-latest.jar 'ani/spr/*.png' -d server/assets/injected
```

资源库的用途分组与扫描结果由 `studio/web/src/pages/AssetsPage.tsx` 和
`studio/server/src/routes.ts` 的 `framesManifest()` 提供。
