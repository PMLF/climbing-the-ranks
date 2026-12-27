import { Kit } from "./ClubVisuals";
import type { Club } from "@/game/world";
import game from "./game.module.css";
import styles from "./ui.module.css";

/** Numbers to choose from: three shirts seen from the back, or the whole squad's for a star. */
export function ShirtPicker({
  club,
  numbers,
  value,
  onPick,
}: {
  club: Club;
  numbers: readonly number[];
  value: number | null;
  onPick: (number: number) => void;
}) {
  const few = numbers.length <= 4;
  return (
    <fieldset className={few ? game.shirts : game.numbers}>
      <legend className={styles.visuallyHidden}>Shirt number</legend>
      {numbers.map((number) => (
        <label key={number} className={game.shirt}>
          <input
            type="radio"
            name="shirt"
            aria-label={`Number ${number}`}
            checked={value === number}
            onChange={() => onPick(number)}
          />
          {few ? (
            <span aria-hidden="true">
              <Kit club={club} number={number} size={64} />
            </span>
          ) : (
            number
          )}
        </label>
      ))}
    </fieldset>
  );
}
