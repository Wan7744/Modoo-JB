"""data/ 의 CSV를 앱이 읽는 assets/data.js, assets/shops.js 로 변환한다.

사용법: python3 tools/build_data.py
"""
import csv
import json
import math
import zlib
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOURISM = ROOT / "data" / "tourism_original.csv"
RESTAURANT = ROOT / "data" / "restraunt original.csv"
OUT = ROOT / "assets" / "data.js"
SHOPS_OUT = ROOT / "assets" / "shops.js"  # 추천 기능이 고르는 가게

REGIONS = {"전주": "jeonju", "군산": "gunsan", "익산": "iksan"}
PER_GROUP = 6  # 관광지마다 식사·카페를 각각 몇 곳 담을지
PER_TYPE = 6  # 추천용: 관광지마다 업종별로 몇 곳 담을지
MAX_METERS = 5000

SNACK = {"카페", "빵/도넛", "떡/한과", "아이스크림/빙수", "토스트/샌드위치/샐러드"}
# 주점과 일반 방문이 어려운 구내식당은 여행 추천에서 뺀다
EXCLUDE = {"요리 주점", "생맥주 전문", "일반 유흥 주점", "무도 유흥 주점", "구내식당"}


def read_csv(path):
    raw = path.read_bytes()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("cp949")
    return [{k: (v or "").strip() for k, v in row.items()} for row in csv.DictReader(text.splitlines())]


def meters(lat1, lng1, lat2, lng2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = (math.sin((p2 - p1) / 2) ** 2
         + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lng2 - lng1) / 2) ** 2)
    return 2 * 6371000 * math.asin(math.sqrt(a))


def full_name(row):
    name, branch = row["상호명"], row["지점명"]
    return name if not branch or branch in name else f"{name} {branch}"


def main():
    shops, seen = [], set()
    for r in read_csv(RESTAURANT):
        name = full_name(r)
        key = (name, r["도로명주소"])
        if r["상권업종소분류명"] in EXCLUDE or r["상호명"] == "업소명없음" or key in seen:
            continue
        seen.add(key)
        shops.append({
            "name": name,
            "type": r["상권업종소분류명"],
            "addr": r["도로명주소"].replace("전북특별자치도 ", ""),
            "lat": float(r["위도"]),
            "lng": float(r["경도"]),
            "region": next((v for k, v in REGIONS.items() if r["시군구명"].startswith(k)), None),
        })

    out = {v: [] for v in REGIONS.values()}
    picks = {}
    for r in read_csv(TOURISM):
        region = REGIONS[r["소재지"]]
        lat, lng = float(r["위도"]), float(r["경도"])
        near = sorted(
            ({**{k: s[k] for k in ("name", "type", "addr")},
              "lat": round(s["lat"], 6), "lng": round(s["lng"], 6),
              "m": round(meters(lat, lng, s["lat"], s["lng"]))}
             for s in shops if s["region"] == region),
            key=lambda s: s["m"])
        spot_id = f"{zlib.crc32(r['관광지명'].encode()):08x}"
        picks[spot_id], per_type = [], Counter()
        for s in near:
            if s["m"] <= MAX_METERS and per_type[s["type"]] < PER_TYPE:
                per_type[s["type"]] += 1
                picks[spot_id].append(s)
        out[region].append({
            # QR 주소에 쓰는 번호. 이름으로 만들어 CSV 순서가 바뀌어도 그대로다
            "id": spot_id,
            "name": r["관광지명"],
            "addr": r["도로명 주소"].replace("전북특별자치도 ", ""),
            "lat": lat, "lng": lng,
            "hours": "" if r["운영시간"] == "X" else r["운영시간"],
            "parking": r["주차장 유무"] == "O",
            "toilet": r["화장실 유무"] == "O",
            "desc": r["관광지 설명"],
            "tel": r["전화번호"],
            "meals": [s for s in near if s["type"] not in SNACK][:PER_GROUP],
            "snacks": [s for s in near if s["type"] in SNACK][:PER_GROUP],
        })

    OUT.write_text(
        "// tools/build_data.py 가 만든 파일입니다. 직접 고치지 마세요.\n"
        f"window.SPOTS = {json.dumps(out, ensure_ascii=False, indent=1)};\n", encoding="utf-8")
    SHOPS_OUT.write_text(
        "// tools/build_data.py 가 만든 파일입니다. 직접 고치지 마세요.\nwindow.SHOPS = {\n"
        + ",\n".join(f'"{k}": [\n' + ",\n".join(json.dumps(s, ensure_ascii=False) for s in v) + "\n]"
                     for k, v in picks.items())
        + "\n};\n", encoding="utf-8")
    for region, spots in out.items():
        for s in spots:
            print(region, s["name"], [(x["name"], x["m"]) for x in s["meals"][:2] + s["snacks"][:1]])


if __name__ == "__main__":
    main()
