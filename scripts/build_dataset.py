#!/usr/bin/env python3
"""Build processed JSON datasets from WHO raw CSVs + event catalog."""

from __future__ import annotations

import csv
import json
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
OUT_DIR = ROOT / "data" / "processed"

UNIT = "litres_pure_alcohol_15plus"

# WHO GEO_NAME_SHORT / Athena display → ISO3
NAME_TO_ISO = {
    "Republic of Korea": "KOR",
    "Russian Federation": "RUS",
    "Thailand": "THA",
    "United States of America": "USA",
    "Japan": "JPN",
    "Germany": "DEU",
    "United Kingdom of Great Britain and Northern Ireland": "GBR",
    "United Kingdom": "GBR",
    "France": "FRA",
}

# M49 numeric codes used in EE6F72A CSV
M49_TO_ISO = {
    "410": "KOR",  # Republic of Korea
    "643": "RUS",  # Russian Federation
    "764": "THA",  # Thailand
    "840": "USA",  # United States of America
    "392": "JPN",  # Japan
    "276": "DEU",  # Germany
    "826": "GBR",  # United Kingdom
}

ISO_TO_NAME = {
    "KOR": "Republic of Korea",
    "RUS": "Russian Federation",
    "THA": "Thailand",
    "USA": "United States of America",
    "JPN": "Japan",
    "DEU": "Germany",
    "GBR": "United Kingdom of Great Britain and Northern Ireland",
}

CHARACTER_COUNTRIES = ["KOR", "RUS", "THA", "USA", "JPN", "DEU", "GBR"]

# From code_artifact.md §2 — moodState: 0 Normal, 1 Crisis, 2 Celebration, 3 Lockdown
EVENTS: list[dict[str, Any]] = [
    {
        "year": 1991,
        "title": "소련 해체 및 경제 혼란",
        "titleEn": "Collapse of the Soviet Union",
        "focusCountries": ["RUS"],
        "moodState": 1,
        "description": "체제 전환기 사회적 불안과 실직률 급증으로 인한 알코올 소비 폭발",
        "riveNote": "스트레스 지수 최고조. 엎드려 아예 쓰러져 자는 떡실신 상태 모션",
    },
    {
        "year": 1997,
        "title": "아시아 금융 위기 (IMF)",
        "titleEn": "Asian Financial Crisis (IMF)",
        "focusCountries": ["KOR", "THA"],
        "moodState": 1,
        "description": "부도 사태와 무급 휴직, 경제적 손실로 불황형 음주 급증",
        "riveNote": "캐릭터가 땀을 흘리며 소주병을 들이키는 초조한 모션",
    },
    {
        "year": 2008,
        "title": "서브프라임 모기지 & 글로벌 금융위기",
        "titleEn": "Global Financial Crisis",
        "focusCountries": ["USA"],
        "moodState": 1,
        "description": "주택 압류, 저축/퇴직금 손실로 인한 중장년층 음주율 40~70% 급증 (Mulia et al., 2014)",
        "riveNote": "양손에 술잔을 들고 눈이 붉어진 채 헛기침하는 만취 상태",
    },
    {
        "year": 2011,
        "title": "동일본 대지진 & 원전 사고",
        "titleEn": "Great East Japan Earthquake & Nuclear Accident",
        "focusCountries": ["JPN"],
        "moodState": 1,
        "description": "대형 재난 이후 스트레스 및 재난 후 유구적인 음주 행동 변화",
        "riveNote": "멍한 표정으로 잔을 쥐고 홀짝이는 고독한 음주 모션",
    },
    {
        "year": 2014,
        "title": "FIFA 월드컵 우승 & 축제 시즌",
        "titleEn": "FIFA World Cup win & festival season",
        "focusCountries": ["DEU"],
        "moodState": 2,
        "description": "국가적 경사 및 문화적 축제 기간에 따른 승리 음주",
        "riveNote": "짠(Cheering)을 하며 춤추고 깃발을 흔드는 열광적인 파티 모션",
    },
    {
        "year": 2020,
        "title": "COVID-19 팬데믹 & 봉쇄 (Lockdown)",
        "titleEn": "COVID-19 Global Pandemic & Lockdowns",
        "focusCountries": ["GLOBAL"],
        "moodState": 3,
        "description": "외출 제한 및 홈술/혼술 증가, 과음 횟수 약 3배 증가 (Pollard et al., 2020)",
        "riveNote": "파자마 차림으로 방구석에서 캔맥주 박스를 쌓아두고 마시는 모션",
    },
    {
        "year": 2022,
        "title": "러-우 전쟁발 에너지 위기 & 초인플레이션",
        "titleEn": "Energy crisis & cost of living crisis",
        "focusCountries": ["GBR"],
        "moodState": 1,
        "description": "생계비 위기(Cost of Living Crisis)로 인한 스트레스 음주",
        "riveNote": "빈 주머니를 털어 싼 술을 마시며 한숨 쉬는 모션",
    },
]


def parse_float(value: str | None) -> float | None:
    if value is None:
        return None
    text = value.strip().replace(",", "")
    if not text or text.upper() in {"NA", "N/A", "NULL", "."}:
        return None
    try:
        return float(text)
    except ValueError:
        return None


def load_total_apc(path: Path) -> dict[str, dict[int, float]]:
    """ISO → year → alcohol (Total APC)."""
    out: dict[str, dict[int, float]] = defaultdict(dict)
    with path.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            if row.get("DIM_GEO_CODE_TYPE") != "COUNTRY":
                continue
            if row.get("DIM_SEX", "TOTAL") != "TOTAL":
                continue
            iso = M49_TO_ISO.get(str(row.get("DIM_GEO_CODE_M49", "")).strip())
            if not iso:
                name = (row.get("GEO_NAME_SHORT") or "").strip()
                iso = NAME_TO_ISO.get(name)
            if iso not in CHARACTER_COUNTRIES:
                continue
            year = int(row["DIM_TIME"])
            value = parse_float(row.get("RATE_PER_CAPITA_N"))
            if value is None:
                continue
            out[iso][year] = value
    return out


def load_recorded_apc(path: Path) -> dict[str, dict[int, float]]:
    """ISO → year → alcohol (Recorded APC, All types from GHO OData export)."""
    out: dict[str, dict[int, float]] = defaultdict(dict)
    with path.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            iso = (row.get("COUNTRY") or "").strip()
            if iso not in CHARACTER_COUNTRIES:
                continue

            year_raw = (row.get("YEAR") or "").strip()
            if not year_raw:
                continue
            year = int(float(year_raw))

            alcohol_code = (row.get("ALCOHOLTYPE") or "").strip().upper()
            if alcohol_code and "TOTAL" not in alcohol_code:
                continue

            value = parse_float(row.get("NumericValue"))
            if value is None:
                value = parse_float(row.get("Value"))
            if value is None:
                continue
            out[iso][year] = value
    return out


def merge_series(
    total: dict[str, dict[int, float]],
    recorded: dict[str, dict[int, float]],
) -> dict[str, list[dict[str, Any]]]:
    """Prefer Total APC for 2000+; use Recorded for earlier years."""
    result: dict[str, list[dict[str, Any]]] = {}
    for iso in CHARACTER_COUNTRIES:
        years = set(total.get(iso, {})) | set(recorded.get(iso, {}))
        entries: list[dict[str, Any]] = []
        for year in sorted(years):
            if year >= 2000 and year in total.get(iso, {}):
                entries.append(
                    {
                        "year": year,
                        "alcohol": round(total[iso][year], 6),
                        "source": "total",
                        "unit": UNIT,
                    }
                )
            elif year in recorded.get(iso, {}):
                entries.append(
                    {
                        "year": year,
                        "alcohol": round(recorded[iso][year], 6),
                        "source": "recorded",
                        "unit": UNIT,
                    }
                )
            elif year in total.get(iso, {}):
                entries.append(
                    {
                        "year": year,
                        "alcohol": round(total[iso][year], 6),
                        "source": "total",
                        "unit": UNIT,
                    }
                )
        result[iso] = entries
    return result


def lookup(
    series: dict[str, list[dict[str, Any]]], iso: str, year: int
) -> dict[str, Any]:
    for entry in series.get(iso, []):
        if entry["year"] == year:
            return {
                "alcohol": entry["alcohol"],
                "source": entry["source"],
                "unit": entry["unit"],
            }
    return {
        "alcohol": None,
        "source": None,
        "unit": UNIT,
        "note": f"No WHO value for {iso} in {year}",
    }


def build_timeline(series: dict[str, list[dict[str, Any]]]) -> list[dict[str, Any]]:
    timeline: list[dict[str, Any]] = []
    for event in EVENTS:
        year = event["year"]
        data = {iso: lookup(series, iso, year) for iso in CHARACTER_COUNTRIES}
        timeline.append(
            {
                "year": year,
                "event": {
                    "title": event["title"],
                    "titleEn": event["titleEn"],
                    "focusCountries": event["focusCountries"],
                    "moodState": event["moodState"],
                    "description": event["description"],
                    "riveNote": event["riveNote"],
                },
                "data": data,
            }
        )
    return timeline


def write_json(path: Path, payload: Any) -> None:
    path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"  wrote {path}")


def main() -> int:
    total_path = RAW_DIR / "who_total_apc.csv"
    recorded_path = RAW_DIR / "who_recorded_apc.csv"

    if not total_path.exists():
        print(f"ERROR: missing {total_path}. Run fetch_who_alcohol.py first.", file=sys.stderr)
        return 1
    if not recorded_path.exists():
        print(
            f"ERROR: missing {recorded_path}. Run fetch_who_alcohol.py first.",
            file=sys.stderr,
        )
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    print("Loading Total APC…")
    total = load_total_apc(total_path)
    print("Loading Recorded APC…")
    recorded = load_recorded_apc(recorded_path)

    series = merge_series(total, recorded)
    for iso in CHARACTER_COUNTRIES:
        years = [e["year"] for e in series[iso]]
        if years:
            print(f"  {iso}: {years[0]}–{years[-1]} ({len(years)} years)")
        else:
            print(f"  {iso}: NO DATA", file=sys.stderr)

    events_payload = {
        "countries": [
            {"iso": iso, "name": ISO_TO_NAME[iso]} for iso in CHARACTER_COUNTRIES
        ],
        "events": EVENTS,
        "sources": {
            "total": {
                "indicator": "EE6F72A / SA_0000001688",
                "name": "Total alcohol per capita (>=15) consumption",
            },
            "recorded": {
                "indicator": "SA_0000001400",
                "name": "Alcohol, recorded per capita (15+) consumption, All types",
            },
        },
    }

    write_json(OUT_DIR / "events.json", events_payload)
    write_json(OUT_DIR / "alcohol_by_country_year.json", series)
    write_json(OUT_DIR / "timeline.json", build_timeline(series))

    # Quick sanity: flag missing focus-country values on event years
    timeline = build_timeline(series)
    missing = []
    for item in timeline:
        year = item["year"]
        for focus in item["event"]["focusCountries"]:
            if focus == "GLOBAL":
                continue
            if item["data"].get(focus, {}).get("alcohol") is None:
                missing.append(f"{year} {focus}")
    if missing:
        print("WARNING: missing focus-country values:", ", ".join(missing), file=sys.stderr)
    else:
        print("All focus-country event years have values (GLOBAL excluded).")

    print("Done.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
