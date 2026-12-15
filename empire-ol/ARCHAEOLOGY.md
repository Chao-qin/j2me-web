# 原版资产 / 服务端考古记录

目标：为 r=83 国家等级/声望、r=90 世界地图 PNG、竞拍税找原版证据。
结论：**公开渠道与本地包中都没有原版服务端/素材**；以下为可复现的检索结果。

## 1. 本地包检查

```bash
# J2ME 包内所有 PNG 尺寸（最大 130×130，没有世界地图大图）
unzip -oq build/empire-final.jar '*.png' '*/p3'
python3 - <<'PY'
import glob,struct
for f in glob.glob('**/*.png', recursive=True):
    b=open(f,'rb').read()
    if b[:8]==b'\x89PNG\r\n\x1a\n':
        print(f, *struct.unpack('>II', b[16:24]), len(b))
PY
```
结果：`a.png 9×6`、`BG.png 130×130`、`common/*` 最长 120×60、`logo/*` 120×63。
→ 客户端 jar 里没有世界地图背景（该图由服务端 r=90 下发）。

```bash
find apk/assets -maxdepth 2 -type d
find apk/frames -type f | wc -l      # 196 帧动画
grep -iE "world|map|ditu|global" apk/frames/manifest.json   # 无
```
→ Android 壳只有 `assets/ani` 与 `frames/ani` 动画帧，没有地图素材。

## 2. 原服域名 / 接口

```bash
strings apk/classes.dex | grep -oE "https?://[^\"'<> ]+" | sort -u
```
关键地址：
- `http://acc1.lakoo.net:8081/login.do`
- `https://www.fooapp.com/empire/api/version.json`
- `https://www.fooapp.com/empire/library`

探测：
```bash
nslookup acc1.lakoo.net          # 198.18.2.197（DNS sinkhole）
curl -m 5 -I http://acc1.lakoo.net:8081/login.do   # timeout
curl -I https://www.fooapp.com/empire/library      # 404
```
→ 原服/资源站均已下线。

## 3. 公开代码搜索

GitHub code search（unique 字符串，均 0 命中）：
```text
xfarmguarder
xcountryacceptinvite
"r=83&type="
```
→ 没有公开的原服源码/模拟器。

Web 搜索（Lakoo Empire Online 服务端/源码/私有服）只找到官方宣传页、
Gamezebo 新手攻略和 APK 下载页，没有服务端文件或国家等级/声望公式。

## 4. 可注入原版素材的入口（拿到文件后无需改码）

```bash
EMPIRE_WORLD_MAP_PNG=/path/world.png
EMPIRE_WORLD_MAP_ICON_PNG=/path/icon.png
```
`worldMapImage.js` 会校验 PNG 签名/IHDR，合法则原样随 r=90 下发；
非法/缺失回退到生成的 720×480 背景 + 24×24 图标。

## 5. 仍缺原版才能证明的项

| 项 | 当前实现 | 原版证据需要 |
|---|---|---|
| r=83 level/rep | 持久化 + 后台 `/api/admin/nation/meta` | 原服 DB 字段/事件代码，或带非零 D/t 的 r=83 抓包 |
| r=90 背景/图标 | 生成 PNG，可 env 覆盖 | 原服世界地图 PNG/图标原件 |
| 竞拍税 | 出价即付税、超价连税退 | 原服竞价代码或抓包（客户端无竞价请求） |
| wappay 到账 | 外部依赖 | 支付网关回调协议/密钥 |