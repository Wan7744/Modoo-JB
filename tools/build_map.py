"""통계청 2018 시군구 경계(GeoJSON)에서 전북 14개 시군만 뽑아 assets/map.js 를 만든다.

사용법: pip install shapely && python3 tools/build_map.py <skorea-municipalities-2018-geo.json>
원본: https://github.com/southkorea/southkorea-maps (kostat/2018/json)
"""
import json
import math
import sys
from pathlib import Path

import shapely
from shapely.geometry import shape
from shapely.ops import unary_union

OUT = Path(__file__).resolve().parent.parent / "assets" / "map.js"
IDS = {
    "전주": "jeonju", "군산": "gunsan", "익산": "iksan", "정읍": "jeongeup", "남원": "namwon",
    "김제": "gimje", "완주": "wanju", "진안": "jinan", "무주": "muju", "장수": "jangsu",
    "임실": "imsil", "순창": "sunchang", "고창": "gochang", "부안": "buan",
}
KX = round(1000 * math.cos(math.radians(35.75)), 2)
KY = 1000


def main():
    data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    parts = {}
    for f in data["features"]:
        if f["properties"]["code"].startswith("35"):
            parts.setdefault(IDS[f["properties"]["name"][:2]], []).append(shape(f["geometry"]).buffer(0))
    # 전주는 완산구와 덕진구를 합친다
    ids = sorted(parts)
    merged = shapely.coverage_simplify([unary_union(parts[i]) for i in ids], 0.0012)
    shapes = {}
    for i, g in zip(ids, merged):
        if i == "gunsan":  # 새만금 방조제처럼 가는 선은 지운다
            g = g.buffer(-0.004).buffer(0.006).intersection(g)
        polys = [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon"]
        big = max(p.area for p in polys)
        # 지도가 작아지지 않게 먼바다의 섬과 아주 작은 조각은 뺀다
        shapes[i] = [p for p in polys if p.area == big or (p.area > big * 0.02 and p.centroid.x > 126.42)]
    x0, _, _, y1 = unary_union([p for ps in shapes.values() for p in ps]).bounds
    px = lambda x, y: (round((x - x0) * KX, 1), round((y1 - y) * KY, 1))
    out, w, h = {}, 0, 0
    for i, ps in shapes.items():
        d = ""
        for p in ps:
            for ring in [p.exterior, *p.interiors]:
                pts = [px(*c) for c in ring.coords[:-1]]
                w, h = max(w, *(a for a, _ in pts)), max(h, *(b for _, b in pts))
                d += "M" + "L".join(f"{a:g} {b:g}" for a, b in pts) + "Z"
        c = shapely.maximum_inscribed_circle(max(ps, key=lambda p: p.area), tolerance=0.002).coords[0]
        out[i] = {"d": d, "at": px(*c)}
    # 세 지역의 도장 표시가 휴대폰에서 겹치지 않게 서로 조금 벌린다
    for i, (dx, dy) in {"gunsan": (-65, 20), "iksan": (5, -45), "jeonju": (0, 25)}.items():
        x, y = out[i]["at"]
        out[i]["at"] = (round(x + dx, 1), round(y + dy, 1))
    result = {"w": w, "h": h, "x0": round(x0, 6), "y1": round(y1, 6), "kx": KX, "ky": KY, "shapes": out}
    OUT.write_text("// tools/build_map.py 가 만든 파일입니다. 직접 고치지 마세요. 경계: 통계청 2018\n"
                   f"window.MAP = {json.dumps(result)};\n", encoding="utf-8")
    print(w, h, {k: v["at"] for k, v in out.items()})


if __name__ == "__main__":
    main()
