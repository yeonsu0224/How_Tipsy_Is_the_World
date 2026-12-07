import { CharacterDetail } from "./CharacterDetail.jsx";
import { CountryCharacter } from "./CountryCharacter.jsx";
import styles from "./AbsentStrip.module.css";

export function AbsentStrip({
  characters,
  riveFile,
  className,
  drunkLevels = {},
  defaultDrunkLevel = "normal",
  year,
  selectedId = null,
  replayById = {},
  revealToken = 0,
  animate = true,
  onSelectCharacter,
  onSeatRef,
  detail = null,
  onCloseDetail,
}) {
  if (!riveFile) return null;

  return (
    <div className={[styles.strip, className].filter(Boolean).join(" ")}>
      {characters.map((character, index) => {
        const selected = selectedId === character.id;
        const side = index === 0 ? "left" : "right";

        return (
          <div
            key={`absent-${character.id}-${year}`}
            className={[styles.slot, selected ? styles.selected : ""]
              .filter(Boolean)
              .join(" ")}
          >
            <span className={styles.badge}>불참</span>
            <div className={styles.portrait}>
              <CountryCharacter
                id={character.id}
                riveFile={riveFile}
                compact
                playbackKey={year}
                replayToken={(replayById[character.id] ?? 0) + revealToken}
                animate={animate}
                drunkLevel={drunkLevels[character.id] ?? defaultDrunkLevel}
                selected={selected}
                onSelect={onSelectCharacter}
                onSeatRef={onSeatRef}
              />
            </div>
            <span className={styles.label}>
              {character.label ?? character.id}
            </span>
            {selected && detail?.id === character.id ? (
              <CharacterDetail
                detail={detail}
                side={side}
                onClose={onCloseDetail}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
