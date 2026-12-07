import {
  CHARACTERS_BY_ID,
  DRUNK_LEVEL_LABELS,
} from "../constants/characters.js";
import { ISO_TO_ARTBOARD } from "../constants/timeline.js";

const MOOD_LEAD = {
  1: "심각한 경제 침체를 겪었습니다",
  2: "국가적 축제와 승리의 분위기를 맞이했습니다",
  3: "팬데믹 봉쇄와 일상의 단절을 겪었습니다",
};

function toIso(artboardId) {
  return artboardId === "JAP" ? "JPN" : artboardId;
}

function isFocusCountry(artboardId, focusCountries = []) {
  if (focusCountries.includes("GLOBAL")) return true;
  return focusCountries
    .map((code) => ISO_TO_ARTBOARD[code] ?? code)
    .includes(artboardId);
}

function buildLead({ year, focus, moodState, drunkLabel }) {
  if (focus) {
    return `${year} 년도에 해당 국가는 ${MOOD_LEAD[moodState] ?? MOOD_LEAD[1]}.`;
  }
  return `${year} 년도에 해당 국가는 ${drunkLabel} 상태로 세계적 흐름을 함께 지켜보고 있었습니다.`;
}

export function buildCharacterDetail({
  characterId,
  year,
  event,
  data,
  drunkLevel = "normal",
}) {
  const character = CHARACTERS_BY_ID[characterId];
  if (!character) return null;

  const iso = toIso(characterId);
  const alcohol = data?.[iso]?.alcohol ?? data?.[characterId]?.alcohol ?? null;
  const focus = isFocusCountry(characterId, event?.focusCountries);
  const moodState = event?.moodState ?? 1;
  const drunkLabel = DRUNK_LEVEL_LABELS[drunkLevel] ?? drunkLevel;

  const lead = buildLead({ year, focus, moodState, drunkLabel });
  const detailParts = [];

  if (event?.description) {
    detailParts.push(event.description);
  } else if (event?.title) {
    detailParts.push(`그해 주요 사건은 「${event.title}」입니다.`);
  }

  if (typeof alcohol === "number") {
    detailParts.push(
      `1인당 순수 알코올 소비량은 ${alcohol.toFixed(2)}L입니다.`,
    );
  }

  return {
    id: character.id,
    label: character.label,
    flag: character.flag,
    year,
    drunkLevel,
    drunkLabel,
    alcohol,
    focus,
    eventTitle: event?.title ?? null,
    body: [lead, ...detailParts].filter(Boolean).join(" "),
  };
}
