import { useEffect, useMemo } from "react";
import { Alignment, Fit, Layout, useRive } from "@rive-app/react-canvas";
import { applyDrunkLevelWhenReady } from "./applyDrunkLevel.js";
import styles from "./CountryCharacter.module.css";

export function CountryCharacter({
  id,
  riveFile,
  drunkLevel = "normal",
  compact = false,
  flipX = false,
  cheersFacing,
  playbackKey,
  replayToken = 0,
  animate = true,
  selected = false,
  onSelect,
  onSeatRef,
  className,
}) {
  const layout = useMemo(
    () =>
      new Layout({
        fit: compact ? Fit.Contain : Fit.FitHeight,
        alignment: Alignment.BottomCenter,
      }),
    [compact],
  );

  const { RiveComponent, rive } = useRive(
    riveFile
      ? {
          riveFile,
          artboard: id,
          autoplay: false,
          layout,
        }
      : null,
  );

  useEffect(() => {
    if (!rive || !animate) return undefined;
    return applyDrunkLevelWhenReady(rive, drunkLevel);
  }, [rive, drunkLevel, playbackKey, replayToken, animate]);

  const clickable = typeof onSelect === "function";

  return (
    <div
      ref={(node) => onSeatRef?.(id, node)}
      className={[
        styles.seat,
        compact ? styles.compact : styles.party,
        flipX ? styles.flipX : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-country={id}
      data-drunk={drunkLevel}
      data-cheers={cheersFacing}
      data-flip={flipX ? "1" : "0"}
      data-selected={selected ? "1" : "0"}
    >
      <RiveComponent className={styles.canvas} aria-hidden="true" />

      {clickable ? (
        <button
          type="button"
          className={styles.hitbox}
          aria-label={`${id} 선택`}
          onClick={(event) => {
            event.stopPropagation();
            onSelect(id);
          }}
        />
      ) : null}
    </div>
  );
}
