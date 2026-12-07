#!/usr/bin/env python3
"""Download WHO alcohol per-capita consumption datasets (official CSV/API)."""

from __future__ import annotations

import csv
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"

TOTAL_APC_URL = (
    "https://srhdpeuwpubsa.blob.core.windows.net/whdh/DATADOT/INDICATOR/"
    "EE6F72A_ALL_LATEST.csv"
)

# GHO OData API (Athena HTML legacy portal is deprecated)
RECORDED_ODATA_BASE = "https://ghoapi.azureedge.net/api/SA_0000001400"

COUNTRY_CODES = ["KOR", "RUS", "THA", "USA", "JPN", "DEU", "GBR"]
RECORDED_YEAR_START = 1990
RECORDED_YEAR_END = 1999

USER_AGENT = "HowTipsyIsTheWorld/0.1 (course project; WHO open data)"
MAX_RETRIES = 3
RETRY_DELAY_SEC = 2.0


def download(url: str, timeout: int = 120) -> bytes:
    last_error: Exception | None = None
    for attempt in range(1, MAX_RETRIES + 1):
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "application/json,text/csv,*/*",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error = exc
            print(
                f"  attempt {attempt}/{MAX_RETRIES} failed: {exc}",
                file=sys.stderr,
            )
            if attempt < MAX_RETRIES:
                time.sleep(RETRY_DELAY_SEC * attempt)
    raise RuntimeError(f"Failed to download {url}") from last_error


def fetch_total_apc(dest: Path) -> None:
    print("Downloading Total APC (EE6F72A)…")
    data = download(TOTAL_APC_URL)
    dest.write_bytes(data)
    print(f"  wrote {dest} ({len(data):,} bytes)")


def build_recorded_odata_url() -> str:
    country_clause = " or ".join(f"SpatialDim eq '{c}'" for c in COUNTRY_CODES)
    filt = (
        "SpatialDimType eq 'COUNTRY' "
        "and Dim1Type eq 'ALCOHOLTYPE' "
        "and Dim1 eq 'ALCOHOLTYPE_SA_TOTAL' "
        f"and TimeDim ge {RECORDED_YEAR_START} "
        f"and TimeDim le {RECORDED_YEAR_END} "
        f"and ({country_clause})"
    )
    return RECORDED_ODATA_BASE + "?$filter=" + urllib.parse.quote(filt)


def fetch_recorded_apc(dest: Path) -> None:
    url = build_recorded_odata_url()
    print("Downloading Recorded APC (SA_0000001400, All types via GHO OData)…")
    print(
        f"  years {RECORDED_YEAR_START}–{RECORDED_YEAR_END}, "
        f"countries {','.join(COUNTRY_CODES)}"
    )
    raw = download(url)
    payload = json.loads(raw.decode("utf-8"))
    rows = payload.get("value", [])
    if not rows:
        raise RuntimeError("GHO OData returned 0 recorded APC rows")

    fieldnames = [
        "IndicatorCode",
        "COUNTRY",
        "YEAR",
        "ALCOHOLTYPE",
        "NumericValue",
        "Value",
        "Low",
        "High",
        "ParentLocationCode",
        "DataSourceDim",
        "Date",
    ]
    with dest.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for row in sorted(rows, key=lambda r: (r["SpatialDim"], r["TimeDim"])):
            writer.writerow(
                {
                    "IndicatorCode": row.get("IndicatorCode"),
                    "COUNTRY": row.get("SpatialDim"),
                    "YEAR": row.get("TimeDim"),
                    "ALCOHOLTYPE": row.get("Dim1"),
                    "NumericValue": row.get("NumericValue"),
                    "Value": row.get("Value"),
                    "Low": row.get("Low"),
                    "High": row.get("High"),
                    "ParentLocationCode": row.get("ParentLocationCode"),
                    "DataSourceDim": row.get("DataSourceDim"),
                    "Date": row.get("Date"),
                }
            )

    print(f"  wrote {dest} ({len(rows)} rows)")


def main() -> int:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    total_path = RAW_DIR / "who_total_apc.csv"
    recorded_path = RAW_DIR / "who_recorded_apc.csv"

    try:
        fetch_total_apc(total_path)
        fetch_recorded_apc(recorded_path)
    except Exception as exc:  # noqa: BLE001 — CLI exit path
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print("Done.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
