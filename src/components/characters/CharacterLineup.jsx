import {
  getCheersFacing,
  needsFacingFlip,
} from "../../constants/characters.js";
import { CountryCharacter } from "./CountryCharacter.jsx";
import styles from "./CharacterLineup.module.css";

export function CharacterLineup({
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
}) {
  if (!riveFile) return null;

  const seatCount = characters.length;

  return (
    <div className={[styles.lineup, className].filter(Boolean).join(" ")}>
      {characters.map((character, seatIndex) => {
        const cheersFacing = getCheersFacing(seatIndex, seatCount);
        const flipX = needsFacingFlip(character, cheersFacing);

        return (
          <CountryCharacter
            key={`party-${character.id}-${year}`}
            id={character.id}
            riveFile={riveFile}
            flipX={flipX}
            cheersFacing={cheersFacing}
            playbackKey={year}
            replayToken={(replayById[character.id] ?? 0) + revealToken}
            animate={animate}
            drunkLevel={drunkLevels[character.id] ?? defaultDrunkLevel}
            selected={selectedId === character.id}
            onSelect={onSelectCharacter}
            onSeatRef={onSeatRef}
          />
        );
      })}
    </div>
  );
}
