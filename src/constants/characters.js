import { publicUrl } from "../lib/publicUrl.js";

export const RIVE_SRC = publicUrl("/1-4.riv");
export const STATE_MACHINE = "State Machine 1";

/**
 * facesRight: 아트보드 기본 시선/짠 방향이 오른쪽인지
 * (한국·미국만 오른쪽을 봄)
 */
const ALL = {
  KOR: { id: "KOR", label: "한국", flag: "🇰🇷", facesRight: true },
  JAP: { id: "JAP", label: "일본", flag: "🇯🇵", facesRight: false },
  RUS: { id: "RUS", label: "러시아", flag: "🇷🇺", facesRight: false },
  USA: { id: "USA", label: "미국", flag: "🇺🇸", facesRight: true },
  GBR: { id: "GBR", label: "영국", flag: "🇬🇧", facesRight: false },
  THA: { id: "THA", label: "태국", flag: "🇹🇭", facesRight: false },
  DEU: { id: "DEU", label: "독일", flag: "🇩🇪", facesRight: false },
};

export const DRUNK_LEVEL_LABELS = {
  normal: "맨정신",
  tipsy: "알딸딸",
  drunk: "만취",
};

export const CHARACTERS_BY_ID = ALL;

/** 자리 우선순위 (왼쪽 → 오른쪽 후보 순) */
export const SEAT_PRIORITY = [
  "KOR",
  "JAP",
  "RUS",
  "USA",
  "GBR",
  "THA",
  "DEU",
];

export const CHARACTERS = Object.values(ALL);

export const DRUNK_LEVELS = ["normal", "tipsy", "drunk"];

/**
 * Rive animation export 순서
 * 0 = normal (맨정신)
 * 1 = tipsy (알딸딸)
 * 2 = drunk (만취)
 */
export const DRUNK_LEVEL_INDEX = {
  normal: 0,
  tipsy: 1,
  drunk: 2,
};

/** 맨 왼쪽만 오른쪽 짠, 나머지는 왼쪽 짠 */
export function getCheersFacing(seatIndex, _seatCount) {
  return seatIndex === 0 ? "right" : "left";
}

/** 기본 시선과 짠 방향이 다르면 좌우반전 */
export function needsFacingFlip(character, cheersFacing) {
  const wantsRight = cheersFacing === "right";
  return Boolean(character.facesRight) !== wantsRight;
}
