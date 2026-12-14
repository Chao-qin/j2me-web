#!/usr/bin/env python3
"""把地图里的「斑驳草地/石板」替换成真正无缝的底图。

背景：/m/6k 的 399(7x2 草地) 与 491(4x2 石板) 是变化图集，每个 24x24 单元
都自带暗边；客户端 co 场景只是 1:1 drawRegion，不会做边缘混合，整片铺会看到方格。

JAR 里其实已经有原生无缝素材：
  398  /m/6k#18  48x48 草地（2x2 格，整块旋转平铺几乎无接缝）
  401  /m/6k#21  48x48 沙地（2x2 格，原生无缝）
  448  /m/6k#26  48x48 浅色地面（2x2 格，原生无缝）
石板没有原生无缝块，沿用 tools/make-seamless-tile.py 生成的 601。

迁移规则：
  - 399/600（以及已有的 398）草地格 → 398 的 2x2 图案：base + (y%2)*2 + (x%2)
  - 491（以及已有的 601）石板格 → 601 单格
  - 移除已经不再使用的 600 组与 seamless_grass 资源
可重复执行（幂等）。

用法：
  python3 tools/migrate-seamless-ground.py server/.data/world.json \
      server/content/world.v2.json
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

GRASS_OLD = {399, 600, 398}
GRASS_NEW = 398
STONE_OLD = {491, 601}
STONE_NEW = 601
GRASS_GROUP = {"id": GRASS_NEW, "cols": 2, "rows": 2, "kind": "grass",
               "desc": "无缝草地（48×48 原生）"}
STONE_GROUP = {"id": STONE_NEW, "cols": 1, "rows": 1, "kind": "road",
               "desc": "无缝石板路（服务端 PNG）"}


def ranges(tiles: list[dict]) -> dict[int, tuple[int, int]]:
    out: dict[int, tuple[int, int]] = {}
    base = 0
    for t in tiles:
        count = max(1, int(t.get("cols", 1)) * int(t.get("rows", 1)))
        out[int(t["id"])] = (base, count)
        base += count
    return out


def migrate_map(m: dict) -> dict:
    tiles = m.setdefault("tiles", [])
    resources = m.setdefault("resources", [])
    before = ranges(tiles)

    # 只有出现过这些组的图才需要迁移
    if not any(g in before for g in (GRASS_OLD | STONE_OLD)):
        return {"changed": 0, "added": []}

    # 先移除不再使用的 600 组/资源（它只是上一版生成的临时草地）
    tiles[:] = [t for t in tiles if int(t["id"]) != 600]
    resources[:] = [r for r in resources if int(r["id"]) != 600]

    added: list[str] = []
    ids = {int(t["id"]) for t in tiles}
    need_grass = any(g in before for g in GRASS_OLD)
    need_stone = any(g in before for g in STONE_OLD)
    if need_grass and GRASS_NEW not in ids:
        tiles.append(dict(GRASS_GROUP))
        added.append(str(GRASS_NEW))
    if need_stone and STONE_NEW not in ids:
        tiles.append(dict(STONE_GROUP))
        added.append(str(STONE_NEW))
    if need_stone and not any(int(r.get("id", -1)) == STONE_NEW for r in resources):
        resources.append({"id": STONE_NEW, "file": "seamless_stone.png"})

    after = ranges(tiles)
    changed = 0
    for y, row in enumerate(m.get("grid", [])):
        for x, idx in enumerate(row):
            old_id = next((tid for tid, (b, c) in before.items() if b <= idx < b + c), None)
            if old_id in GRASS_OLD:
                new_idx = after[GRASS_NEW][0] + (y % 2) * 2 + (x % 2)
            elif old_id in STONE_OLD:
                new_idx = after[STONE_NEW][0]
            else:
                continue
            if idx != new_idx:
                row[x] = new_idx
                changed += 1
    return {"changed": changed, "added": added}


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for arg in sys.argv[1:]:
        p = Path(arg)
        data = json.loads(p.read_text())
        total = 0
        notes = []
        for m in data.get("maps", []):
            r = migrate_map(m)
            total += r["changed"]
            if r["added"]:
                notes.append(f"map {m.get('id')} +组 {','.join(r['added'])}")
        p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
        print(f"{p}: 重映射 {total} 格" + (f"；{'; '.join(notes)}" if notes else ""))


if __name__ == "__main__":
    main()
