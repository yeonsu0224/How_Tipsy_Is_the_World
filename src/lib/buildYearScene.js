import { CHARACTERS_BY_ID, SEAT_PRIORITY } from "../constants/characters.js";
import { ISO_TO_ARTBOARD } from "../constants/timeline.js";

const PARTY_SIZE = 5;

function toArtboardId(isoOrId) {
  return ISO_TO_ARTBOARD[isoOrId] ?? isoOrId;
}

function getAlcohol(data, artboardId) {
  const iso =
    artboardId === "JAP" ? "JPN" : artboardId;
  const value = data?.[iso]?.alcohol ?? data?.[artboardId]?.alcohol;
  return typeof value === "number" ? value : null;
}

function normalizeFocus(focusCountries = []) {
  if (focusCountries.includes("GLOBAL")) {
    return SEAT_PRIORITY.slice();
  }
  return focusCountries
    .map(toArtboardId)
    .filter((id) => CHARACTERS_BY_ID[id]);
}

function rotate(items, offset) {
  const start = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(start), ...items.slice(0, start)];
}

function mixSeed(seed) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [next[index], next[swap]] = [next[swap], next[index]];
  }
  return next;
}

/**
 * 해마다 불참 2명이 통째로 갈린다. 다섯 자리 순서도 그 해 기준으로 다시 섞는다.
 * 사건 당사국은 그 해 테이블에 남긴다. GLOBAL은 특정 국가를 고정하지 않는다.
 */
export function pickPartyAndAbsent(focusCountries, year = 1991) {
  const forced = focusCountries.includes("GLOBAL")
    ? []
    : normalizeFocus(focusCountries);
  const forcedSet = new Set(forced);
  const absentCount = SEAT_PRIORITY.length - PARTY_SIZE;
  const order = rotate(SEAT_PRIORITY, year * absentCount);

  const absentIds = [];
  for (const id of order) {
    if (forcedSet.has(id)) continue;
    absentIds.push(id);
    if (absentIds.length === absentCount) break;
  }
  for (const id of order) {
    if (absentIds.length >= absentCount) break;
    if (absentIds.includes(id)) continue;
    absentIds.push(id);
  }

  const absentSet = new Set(absentIds);
  const seated = order.filter((id) => !absentSet.has(id));
  const partyIds = shuffle(seated, mixSeed(year));

  return {
    party: partyIds.map((id) => CHARACTERS_BY_ID[id]),
    absent: absentIds.map((id) => CHARACTERS_BY_ID[id]),
  };
}

/**
 * 취함 단계:
 * - focus + crisis(1)/lockdown(3) → drunk
 * - focus + celebration(2) → tipsy
 * - 그 외는 해당 연도 알코올 상대 순위
 */
export function buildDrunkLevels({ focusCountries, moodState, data }) {
  const focus = new Set(normalizeFocus(focusCountries));
  const alcohols = SEAT_PRIORITY.map((id) => getAlcohol(data, id)).filter(
    (value) => value != null,
  );
  const min = alcohols.length ? Math.min(...alcohols) : 0;
  const max = alcohols.length ? Math.max(...alcohols) : 1;
  const span = max - min || 1;

  const levels = {};

  for (const id of SEAT_PRIORITY) {
    const alcohol = getAlcohol(data, id);
    const isFocus = focus.has(id);
    let level = "normal";

    if (alcohol != null) {
      const t = (alcohol - min) / span;
      if (t >= 0.7) level = "tipsy";
      else if (t >= 0.4) level = "tipsy";
      else level = "normal";
      // 상위권은 tipsy 유지, 최상위는 drunk에 가깝게
      if (t >= 0.85) level = "drunk";
    }

    if (isFocus) {
      if (moodState === 2) level = "tipsy";
      else level = "drunk";
    } else if (moodState === 3) {
      // 팬데믹: 전원 최소 tipsy
      level = level === "normal" ? "tipsy" : level;
    }

    levels[id] = level;
  }

  return levels;
}

export function buildYearScene(timelineEntry) {
  if (!timelineEntry) {
    return {
      party: SEAT_PRIORITY.slice(0, PARTY_SIZE).map((id) => CHARACTERS_BY_ID[id]),
      absent: SEAT_PRIORITY.slice(PARTY_SIZE).map((id) => CHARACTERS_BY_ID[id]),
      drunkLevels: Object.fromEntries(
        SEAT_PRIORITY.map((id) => [id, "normal"]),
      ),
    };
  }

  const { event, data } = timelineEntry;
  const focusCountries = event?.focusCountries ?? [];
  const moodState = event?.moodState ?? 0;
  const { party, absent } = pickPartyAndAbsent(focusCountries, timelineEntry.year);
  const drunkLevels = buildDrunkLevels({
    focusCountries,
    moodState,
    data,
  });

  return { party, absent, drunkLevels, event, data };
}
