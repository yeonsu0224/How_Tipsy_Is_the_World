import { publicUrl } from "../lib/publicUrl.js";

export const DRINKS_SRC = publicUrl("/drinks.riv");
export const DRINKS_ARTBOARD = "EmptyDrinks";

/**
 * drinks.riv 선형 애니메이션 순서.
 * 파일에 적힌 이름 순서는 soju, beer, cup 이고
 * 각 종류 안에서 normal, tipsy, drunk 다.
 * 런타임이 이름을 비워 돌려줘서 인덱스로 재생한다.
 */
export const DRINK_ANIMATION_INDEX = {
  soju: { normal: 0, tipsy: 1, drunk: 2 },
  beer: { normal: 3, tipsy: 4, drunk: 5 },
  cup: { normal: 6, tipsy: 7, drunk: 8 },
};

export const DRINK_BY_COUNTRY = {
  KOR: "soju",
  RUS: "cup",
  USA: "cup",
  JAP: "beer",
  GBR: "beer",
  THA: "beer",
  DEU: "beer",
};

export function drinkAnimationIndex(countryId, drunkLevel) {
  const drink = DRINK_BY_COUNTRY[countryId] ?? "cup";
  const levels = DRINK_ANIMATION_INDEX[drink];
  return levels[drunkLevel] ?? levels.normal;
}
