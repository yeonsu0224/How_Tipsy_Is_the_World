# WHO 알코올 소비량 데이터

`code_artifact.md` 주요 사건·국가 기준으로 WHO 공식 공개 데이터를 받아 가공한 폴더입니다.

## 재생성

```bash
python3 scripts/fetch_who_alcohol.py
python3 scripts/build_dataset.py
```

## 지표

| source | 지표 코드 | 설명 | 이 프로젝트에서의 역할 |
|--------|-----------|------|------------------------|
| `total` | EE6F72A / SA_0000001688 | Total alcohol per capita (≥15), litres of pure alcohol (recorded + unrecorded, tourist-adjusted) | **주 지표** (2000–2022) |
| `recorded` | SA_0000001400 (`ALCOHOLTYPE_SA_TOTAL`) | Recorded alcohol per capita (≥15), All types | **1990–1999 보강** (1991, 1997 사건용) |

`total` ≠ `recorded`입니다. Total은 미기록 소비·관광 조정이 포함됩니다. 시계열을 이을 때 `source` 필드를 반드시 구분하세요.

## 출처 URL

- Total APC CSV: [EE6F72A_ALL_LATEST.csv](https://srhdpeuwpubsa.blob.core.windows.net/whdh/DATADOT/INDICATOR/EE6F72A_ALL_LATEST.csv)
- Indicator 페이지: [data.who.int EE6F72A](https://data.who.int/indicators/i/EF38E6A/EE6F72A)
- Recorded APC: [GHO OData `SA_0000001400`](https://ghoapi.azureedge.net/api/SA_0000001400)  
  (구 Athena HTML 엔드포인트는 legacy 페이지를 반환하므로 사용하지 않음)

## 파일

```
raw/
  who_total_apc.csv          # EE6F72A 원본
  who_recorded_apc.csv       # OData에서 All types만 추출한 CSV
processed/
  events.json                # 사건 카탈로그 + 국가 목록
  alcohol_by_country_year.json  # 국가별 연간 시계열
  timeline.json              # 사건 연도 × 전 캐릭터 국가 조인
```

## 커버리지

- 캐릭터 국가: KOR, RUS, THA, USA, JPN, DEU, GBR
- 연도: 1990–2022 (1990–1999 = recorded, 2000–2022 = total 우선)
- 2020 GLOBAL 사건은 국가별 수치를 모두 담고, 별도 세계 집계 값은 아직 넣지 않음
- `drunkLevel`(0–100) 정규화는 다음 단계에서 처리

## 주의

- 연구 인용(Mulia 2014, Pollard 2020 등)은 사건 설명 텍스트에만 두고 WHO 수치와 섞지 않음
- 결측은 `alcohol: null` + `note`로 표시 (임의 보간 없음)
