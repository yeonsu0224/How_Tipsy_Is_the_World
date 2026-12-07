import { useState } from "react";
import { publicUrl } from "../../lib/publicUrl.js";
import { SceneLayer } from "../scene/SceneLayer.jsx";
import { DRINK_SEAT_LEFT, DrinkLineup } from "./DrinkLineup.jsx";
import styles from "./Table.module.css";

const SNACKS = [
  publicUrl("/snacks/snack-1.svg"),
  publicUrl("/snacks/snack-2.svg"),
  publicUrl("/snacks/snack-3.svg"),
];

/** 다섯 술 사이 네 칸 중, 왼쪽·왼쪽가운데·오른쪽 칸. */
const SNACK_GAPS = [0, 1, 3];

function shuffle(items) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [next[index], next[swap]] = [next[swap], next[index]];
  }
  return next;
}

function drinkGaps() {
  const gaps = [];
  for (let index = 0; index < DRINK_SEAT_LEFT.length - 1; index += 1) {
    gaps.push((DRINK_SEAT_LEFT[index] + DRINK_SEAT_LEFT[index + 1]) / 2);
  }
  return gaps;
}

/** 안주는 술 사이 칸에 두고, 어느 접시가 어느 칸인지만 다시 뽑는다. */
function placeSnacks() {
  const gaps = drinkGaps();
  return shuffle(SNACKS).map((src, index) => ({
    src,
    left: gaps[SNACK_GAPS[index]] + (Math.random() - 0.5) * 2,
    lift: (Math.random() - 0.5) * 6,
    rotate: (Math.random() - 0.5) * 16,
  }));
}

export function Table({ className, characters = [], drunkLevels = {} }) {
  const [snacks] = useState(placeSnacks);

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>
      <SceneLayer className={styles.top} src={publicUrl("/table.svg")} />
      <DrinkLineup characters={characters} drunkLevels={drunkLevels} />
      {snacks.map((snack) => (
        <img
          key={snack.src}
          className={styles.snack}
          src={snack.src}
          alt=""
          draggable="false"
          style={{
            left: `${snack.left}%`,
            transform: `translateX(-50%) translateY(${snack.lift}px) rotate(${snack.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}
