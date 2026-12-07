import { useEffect, useMemo, useRef } from "react";
import { Alignment, Fit, Layout, useRive } from "@rive-app/react-canvas";
import styles from "./TitleOverlay.module.css";

import { publicUrl } from "../../lib/publicUrl.js";

const TITLE_SRC = publicUrl("/title.riv");
const TITLE_ARTBOARD = "title";
const TITLE_ANIMATION = "title";

function resolveTitleAnimation(rive) {
  const names = rive?.animationNames ?? [];
  if (names.includes(TITLE_ANIMATION)) return TITLE_ANIMATION;
  return names.find((name) => name) ?? names[0] ?? TITLE_ANIMATION;
}

export function TitleOverlay({
  shown,
  wipe = "off",
  showEnterButton,
  playToken,
  onEnter,
}) {
  const enterRef = useRef(null);
  const layout = useMemo(
    () =>
      new Layout({
        fit: Fit.Contain,
        alignment: Alignment.Center,
      }),
    [],
  );

  const { rive, RiveComponent } = useRive({
    src: TITLE_SRC,
    artboard: TITLE_ARTBOARD,
    animations: TITLE_ANIMATION,
    autoplay: false,
    layout,
  });

  useEffect(() => {
    if (!rive) return undefined;
    const animation = resolveTitleAnimation(rive);
    rive.reset({
      artboard: TITLE_ARTBOARD,
      animations: animation,
      autoplay: true,
    });
    rive.resizeDrawingSurfaceToCanvas();
    return undefined;
  }, [rive, playToken]);

  useEffect(() => {
    if (!shown || !showEnterButton) return undefined;
    enterRef.current?.focus();
    return undefined;
  }, [shown, showEnterButton]);

  const wiping = wipe !== "off";

  return (
    <div
      className={[
        styles.overlay,
        wiping ? styles.overlaySolid : "",
        wipe === "exit" ? styles.overlayExit : "",
        !wiping && shown ? styles.shown : "",
      ]
        .filter(Boolean)
        .join(" ")}
      role={showEnterButton ? "dialog" : "presentation"}
      aria-label={showEnterButton ? "타이틀" : undefined}
      aria-hidden={showEnterButton ? undefined : true}
    >
      {wiping ? (
        <div
          className={[
            styles.veil,
            wipe === "exit" ? styles.veilExit : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      ) : null}
      <div className={[styles.frame, shown ? styles.frameShown : ""].filter(Boolean).join(" ")}>
        <RiveComponent className={styles.canvas} />
      </div>
      {showEnterButton ? (
        <button ref={enterRef} type="button" className={styles.enter} onClick={onEnter}>
          누가 취했는지 보러가기
        </button>
      ) : null}
    </div>
  );
}
