import { useCallback, useEffect, useMemo, useState } from "react";
import { YEAR_ENTRIES, TIMELINE_YEARS } from "../constants/timeline.js";
import { buildYearScene } from "../lib/buildYearScene.js";

export function useTimelineYear(initialYear = 1991, options = {}) {
  const keyboard = options.keyboard !== false;
  const startIndex = Math.max(0, TIMELINE_YEARS.indexOf(initialYear));
  const [index, setIndex] = useState(startIndex);

  const entry = YEAR_ENTRIES[index];
  const year = entry?.year ?? TIMELINE_YEARS[0];
  const event = entry?.event ?? null;
  const scene = useMemo(() => buildYearScene(entry), [entry]);

  const canGoPrev = index > 0;
  const canGoNext = index < TIMELINE_YEARS.length - 1;

  const goPrev = useCallback(() => {
    setIndex((current) => Math.max(0, current - 1));
  }, []);

  const goNext = useCallback(() => {
    setIndex((current) => Math.min(TIMELINE_YEARS.length - 1, current + 1));
  }, []);

  const goToIndex = useCallback((nextIndex) => {
    setIndex((current) => {
      if (!Number.isInteger(nextIndex)) return current;
      return Math.max(0, Math.min(TIMELINE_YEARS.length - 1, nextIndex));
    });
  }, []);

  useEffect(() => {
    if (!keyboard) return undefined;

    const onKeyDown = (keyboardEvent) => {
      if (keyboardEvent.key === "ArrowLeft") {
        keyboardEvent.preventDefault();
        goPrev();
      } else if (keyboardEvent.key === "ArrowRight") {
        keyboardEvent.preventDefault();
        goNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keyboard, goPrev, goNext]);

  return {
    year,
    event,
    entry,
    scene,
    index,
    canGoPrev,
    canGoNext,
    goPrev,
    goNext,
    goToIndex,
    years: YEAR_ENTRIES,
  };
}
