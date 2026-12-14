#!/usr/bin/env python3
"""从原作标题画派生出「烬野」配色的底图（二创的第一步：重涂）。

原作的 `jar/title/title.png` 与 `jar/icon.png` 只用于兼容性研究，体积大且不入库；
本脚本把它们重涂成余烬夕阳色，输出到 `branding/assets/source/`，之后由
`branding/assets/*.svg` 叠加新字标并交给 `render-assets.mjs` 渲染。

重涂规则（方向 A「余烬夕阳」）：
  - 红 / 橙 / 肤色 / 金色：保留，只做轻微暖色平衡；
  - 黄绿 / 绿 / 青 / 蓝：统一压到琥珀—赤铜区间；
  - 降低一点饱和度、提一点对比，让原画的笔触与高光保留下来。

标题画顶部 108px 是原作字标，会被新匾额覆盖；脚本直接裁掉这一段，
只输出匾额以下的角色画（240×212），避免原作商标进入仓库。

用法：
  python3 branding/derive-original-assets.py
  python3 branding/derive-original-assets.py --title path/to/title.png --icon path/to/icon.png
"""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageEnhance

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
SOURCE = HERE / "assets" / "source"

# 标题图顶部会被新匾额完全覆盖；直接裁掉，避免原作字标跟着底图进入仓库。
TITLE_HERO_CROP = (0, 108, 240, 320)


def _hue_lut() -> list[int]:
    """把 HSV 的色相通道重映射成余烬色系（PIL 的 H 通道是 0-255）。"""
    lut: list[int] = []
    for i in range(256):
        deg = i * 360 / 256
        if deg < 55:                    # 红 / 橙 / 肤色 / 金
            target = deg
        elif deg < 72:                  # 黄 -> 琥珀
            target = 30 + (deg - 55) / 17 * 4
        elif deg < 120:                 # 黄绿 / 绿 -> 焦琥珀
            target = 34 + (deg - 72) / 48 * 6
        elif deg < 205:                 # 青 / 蓝 -> 深赤
            target = 353 + (deg - 120) / 85 * 8
        else:                           # 紫 / 品红 -> 暖红
            target = 350
        lut.append(max(0, min(255, round((target % 360) * 256 / 360))))
    return lut


def recolor(image: Image.Image) -> Image.Image:
    hsv = image.convert("HSV")
    h, s, v = hsv.split()
    h = h.point(_hue_lut())
    s = ImageEnhance.Brightness(s).enhance(0.92)
    v = ImageEnhance.Contrast(v).enhance(1.05)
    out = Image.merge("HSV", (h, s, v)).convert("RGB")
    r, g, b = out.split()
    # 暖色平衡：加一点红、收一点蓝，接近夕照下的余烬。
    r = r.point(lambda x: min(255, int(x * 1.06 + 3)))
    g = g.point(lambda x: min(255, int(x * 0.98)))
    b = b.point(lambda x: min(255, int(x * 0.90)))
    return Image.merge("RGB", (r, g, b))


def derive(src: Path, out: Path, size: tuple[int, int] | None = None,
           crop: tuple[int, int, int, int] | None = None) -> None:
    if not src.exists():
        raise SystemExit(
            f"找不到原作素材：{src}\n"
            "这些文件来自逆向研究目录（jar/ 已 gitignore）。"
            "请先放回原包，或用 --title/--icon 指定路径。"
        )
    image = Image.open(src).convert("RGB")
    if size and image.size != size:
        raise SystemExit(f"{src} 尺寸 {image.size}，预期 {size}")
    if crop:
        image = image.crop(crop)
    out.parent.mkdir(parents=True, exist_ok=True)
    recolor(image).save(out)
    print(f"✓ {out.relative_to(REPO)}  ({image.width}×{image.height})")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--title", type=Path, default=REPO / "jar" / "title" / "title.png")
    parser.add_argument("--icon", type=Path, default=REPO / "jar" / "icon.png")
    args = parser.parse_args()

    derive(args.title, SOURCE / "title-art.png", (240, 320), crop=TITLE_HERO_CROP)
    derive(args.icon, SOURCE / "icon-art.png", (48, 48))
    print("\n底图已输出。接下来运行：node branding/render-assets.mjs")


if __name__ == "__main__":
    main()