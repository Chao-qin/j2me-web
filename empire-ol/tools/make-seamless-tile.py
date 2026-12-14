#!/usr/bin/env python3
"""把一张 24x24 瓦片处理成真正可无缝平铺的 24x24 瓦片。

J2ME 客户端只是把每个 24x24 单元 1:1 drawRegion，不会做边缘混合；
而 /m/6k 里的草地/石板 atlas 每个单元都带自己的暗边，直接铺会看到方格。

两种模式：
  feather（默认）— 把图偏移半格，再在接缝处和原图做羽化混合，输出 24x24。
                    保留原纹理走向，不产生镜像对称，适合草地/泥土。
  mirror         — 输出 48x48 的 2x2 镜像块（A / 水平镜像 / 垂直镜像 / 双向），
                    边缘绝对相等，但会看到对称图案，适合石板/砖墙。

用法：
  # 从 JAR 的 /m/6k 容器里取第 19 张图、第 (5,0) 个 24x24 单元
  python3 tools/make-seamless-tile.py --container jar/m/6k --index 19 \
      --cx 5 --cy 0 --out server/assets/seamless_grass.png

  # 或直接给一张 PNG，输出 48x48 镜像块
  python3 tools/make-seamless-tile.py --src /tmp/atlas.png --cx 0 --cy 0 \
      --mode mirror --out server/assets/seamless_stone.png
"""
from __future__ import annotations

import argparse
import io
import struct
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit("需要 Pillow：python3 -m pip install pillow")


def read_m6k(path: Path, index: int) -> Image.Image:
    data = path.read_bytes()
    count = int.from_bytes(data[:2], "big")
    if index < 0 or index >= count:
        raise SystemExit(f"{path} 只有 {count} 张图，index={index} 越界")
    off = 2
    for i in range(count):
        length = int.from_bytes(data[off:off + 2], "big")
        off += 2
        png = data[off:off + length]
        off += length
        if i == index:
            return Image.open(io.BytesIO(png)).convert("RGBA")
    raise SystemExit("没有找到图片")


def mirror_block(src: Image.Image, cx: int, cy: int, cell: int) -> Image.Image:
    if src.width % cell or src.height % cell:
        raise SystemExit(f"图尺寸 {src.width}x{src.height} 不是 {cell} 的整数倍")
    cols, rows = src.width // cell, src.height // cell
    if cx < 0 or cy < 0 or cx >= cols or cy >= rows:
        raise SystemExit(f"单元 ({cx},{cy}) 越界，图是 {cols}x{rows} 格")
    a = src.crop((cx * cell, cy * cell, (cx + 1) * cell, (cy + 1) * cell))
    h = a.transpose(Image.FLIP_LEFT_RIGHT)
    v = a.transpose(Image.FLIP_TOP_BOTTOM)
    hv = h.transpose(Image.FLIP_TOP_BOTTOM)
    out = Image.new("RGBA", (cell * 2, cell * 2))
    out.paste(a, (0, 0))
    out.paste(h, (cell, 0))
    out.paste(v, (0, cell))
    out.paste(hv, (cell, cell))
    return out


def feather_tile(src: Image.Image, cx: int, cy: int, cell: int, blend: int) -> Image.Image:
    """偏移半格 + 接缝羽化，输出单格无缝瓦片。

    偏移后半格的图在四条边上是连续的（原图内部像素），接缝被挪到图中央；
    再在中央十字带用原图交叉淡化，接缝就不会以硬边的形式出现。
    """
    if src.width % cell or src.height % cell:
        raise SystemExit(f"图尺寸 {src.width}x{src.height} 不是 {cell} 的整数倍")
    cols, rows = src.width // cell, src.height // cell
    if cx < 0 or cy < 0 or cx >= cols or cy >= rows:
        raise SystemExit(f"单元 ({cx},{cy}) 越界，图是 {cols}x{rows} 格")
    a = src.crop((cx * cell, cy * cell, (cx + 1) * cell, (cy + 1) * cell)).convert("RGB")
    half = cell // 2
    w = max(1, min(blend, half))
    out = Image.new("RGB", (cell, cell))
    for y in range(cell):
        for x in range(cell):
            # 偏移后的像素：四条边天然连续
            xo, yo = (x + half) % cell, (y + half) % cell
            p1 = a.getpixel((xo, yo))
            p2 = a.getpixel((x, y))
            # 边缘用偏移图（跨格连续）；中央十字用原图（原图内部连续），中间平滑羽化
            dist = max(abs(x - half), abs(y - half))
            t = min(1.0, dist / w)
            weight = t * t * (3 - 2 * t)  # smoothstep，避免线性过渡留下条带
            out.putpixel((x, y), tuple(round(p1[k] * weight + p2[k] * (1 - weight)) for k in range(3)))
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description="生成 2x2 镜像无缝瓦片块")
    ap.add_argument("--container", help="jar/m/6k 这类 [u16 count][u16 len][png] 容器")
    ap.add_argument("--index", type=int, default=0, help="容器内的图片序号")
    ap.add_argument("--src", help="直接指定 PNG 图集（与 --container 二选一）")
    ap.add_argument("--cx", type=int, default=0, help="取第几列单元（24px）")
    ap.add_argument("--cy", type=int, default=0, help="取第几行单元（24px）")
    ap.add_argument("--cell", type=int, default=24)
    ap.add_argument("--mode", choices=("feather", "mirror"), default="feather")
    ap.add_argument("--blend", type=int, default=10, help="feather 模式的羽化带宽（像素）")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    if bool(args.container) == bool(args.src):
        raise SystemExit("--container 和 --src 必须且只能给一个")
    src = read_m6k(Path(args.container), args.index) if args.container else Image.open(args.src)
    src = src.convert("RGBA")
    if args.mode == "mirror":
        out_img = mirror_block(src, args.cx, args.cy, args.cell)
        note = f"2x2 镜像块，{args.cell}px 单元"
    else:
        out_img = feather_tile(src, args.cx, args.cy, args.cell, args.blend)
        note = f"羽化无缝，{args.cell}px 单格，blend={args.blend}"
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out_img.save(out)
    print(f"写入 {out}  {out_img.width}x{out_img.height}（{note}）")


if __name__ == "__main__":
    main()
