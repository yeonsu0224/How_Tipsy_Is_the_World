import alcoholByCountry from "../../data/processed/alcohol_by_country_year.json";
import timelineData from "../../data/processed/timeline.json";

/** ISO(JPN) → Rive 아트보드(JAP) */
export const ISO_TO_ARTBOARD = {
  KOR: "KOR",
  JPN: "JAP",
  JAP: "JAP",
  RUS: "RUS",
  USA: "USA",
  GBR: "GBR",
  THA: "THA",
  DEU: "DEU",
};

export const TIMELINE = timelineData;

const FIRST_YEAR = 1990;
const LAST_YEAR = 2022;

const eventByYear = new Map(TIMELINE.map((entry) => [entry.year, entry]));

const alcoholByYear = new Map();
for (const [iso, rows] of Object.entries(alcoholByCountry)) {
  for (const row of rows) {
    if (!alcoholByYear.has(row.year)) alcoholByYear.set(row.year, {});
    alcoholByYear.get(row.year)[iso] = {
      alcohol: row.alcohol,
      source: row.source,
      unit: row.unit,
    };
  }
}

/** 1990–2022. 큰 이슈가 있는 해만 event가 있고 major가 참이다. */
export const YEAR_ENTRIES = [];
for (let year = FIRST_YEAR; year <= LAST_YEAR; year += 1) {
  const eventEntry = eventByYear.get(year);
  YEAR_ENTRIES.push({
    year,
    event: eventEntry?.event ?? null,
    data: eventEntry?.data ?? alcoholByYear.get(year) ?? {},
    major: Boolean(eventEntry),
  });
}

export const TIMELINE_YEARS = YEAR_ENTRIES.map((entry) => entry.year);

export function getTimelineEntry(year) {
  return YEAR_ENTRIES.find((entry) => entry.year === year) ?? null;
}
