import { useEffect, useRef } from "react";
import { DRINKS_ARTBOARD, DRINKS_SRC, drinkAnimationIndex } from "../../constants/drinks.js";
import { applyAnimationIndexWhenReady } from "./applyDrunkLevel.js";
import styles from "./DrinkLineup.module.css";

function DrinkGlass({ countryId, drunkLevel }) {
  const canvasRef = useRef(null);
  const riveRef = useRef(null);
  const indexRef = useRef(0);
  indexRef.current = drinkAnimationIndex(countryId, drunkLevel);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let dead = false;
    let rive = null;
    let stopAnimation = () => {};

    const resize = () => {
      rive?.resizeDrawingSurfaceToCanvas?.();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const boot = async () => {
      const mod = await import("@rive-app/canvas");
      const riveMod = mod.default?.Rive ? mod.default : mod;
      if (dead) return;

      rive = new riveMod.Rive({
        src: DRINKS_SRC,
        artboard: DRINKS_ARTBOARD,
        canvas,
        autoplay: false,
        layout: new riveMod.Layout({
          fit: riveMod.Fit.Contain,
          alignment: riveMod.Alignment.BottomCenter,
        }),
        onLoad: () => {
          if (dead) return;
          rive.resizeDrawingSurfaceToCanvas();
          riveRef.current = rive;
          stopAnimation = applyAnimationIndexWhenReady(rive, indexRef.current);
        },
      });
    };

    boot();

    return () => {
      dead = true;
      stopAnimation();
      observer.disconnect();
      rive?.cleanup();
      riveRef.current = null;
    };
  }, []);

  useEffect(() => {
    const rive = riveRef.current;
    if (!rive?.artboard) return undefined;
    return applyAnimationIndexWhenReady(rive, indexRef.current);
  }, [countryId, drunkLevel]);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}

/** 테이블 상판 기준. 끝 자리는 상판 안에 두고, 칸이 겹쳐도 된다. */
export const DRINK_SEAT_LEFT = [14, 32, 50, 68, 86];

export function DrinkLineup({
  characters,
  drunkLevels = {},
  defaultDrunkLevel = "normal",
  className,
}) {
  return (
    <div className={[styles.lineup, className].filter(Boolean).join(" ")}>
      {characters.map((character, index) => (
        <div
          key={index}
          className={styles.slot}
          style={{ left: `${DRINK_SEAT_LEFT[index] ?? 50}%` }}
        >
          <DrinkGlass
            countryId={character.id}
            drunkLevel={drunkLevels[character.id] ?? defaultDrunkLevel}
          />
        </div>
      ))}
    </div>
  );
}
