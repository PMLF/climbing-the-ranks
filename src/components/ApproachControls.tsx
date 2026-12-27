"use client";

import { drinkPrice, euros } from "@/game/contracts";
import { noDrink } from "@/game/matchplay";
import {
  approachAt,
  DRINK_GIVES,
  EFFORTS,
  legsAt,
  STANCES,
  WORN,
  type Approach,
} from "@/game/approach";
import { submitApproach, submitDrink } from "@/game/game";
import type { MatchState, Save } from "@/game/state";
import { Icon, Level } from "./Icons";
import { Bar } from "./Meter";
import game from "./game.module.css";
import styles from "./ui.module.css";

const STANCE_NAMES = { attack: "Attacking", balanced: "Balanced", defend: "Defensive" } as const;
const EFFORT_NAMES = { push: "Push harder", balanced: "Balanced", rest: "Save energy" } as const;

const STANCE_ICONS = { attack: "ball", balanced: "even", defend: "club" } as const;
const EFFORT_LEVELS = { push: 3, balanced: 2, rest: 1 } as const;

/** What is left in the legs, for as long as the player is on the pitch. */
export function EnergyBar({
  save,
  state,
  minute,
  update,
}: {
  save: Save;
  state: MatchState;
  minute: number;
  update: (next: Save) => void;
}) {
  const legs = legsAt(state, save.player.energy, minute);
  const tone = legs < 15 ? game.legsLow : legs < WORN ? game.legsWarn : "";
  return (
    <div className={game.legs}>
      <span className={game.sign}>
        <Icon name="energy" />
        <span id="legs" className={styles.visuallyHidden}>
          Energy
        </span>
      </span>
      <span
        className={`${game.legsBar} ${tone}`}
        role="meter"
        aria-labelledby="legs"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={legs}
      >
        <Bar value={legs} />
      </span>
      <span className={game.legsValue}>{legs}%</span>
      <Drink save={save} state={state} minute={minute} update={update} />
    </div>
  );
}

/** An energy drink, out of the player's own pocket. Gone once two have been had. */
function Drink({
  save,
  state,
  minute,
  update,
}: {
  save: Save;
  state: MatchState;
  minute: number;
  update: (next: Save) => void;
}) {
  const without = noDrink(save, minute);
  if (without === "enough") return null;
  const price = euros(drinkPrice(save, state.drinks.length));
  const why =
    without === "money"
      ? `, but you have ${euros(save.savings)}`
      : without === "fresh"
        ? ", but your legs are fresh"
        : "";
  const says = `Energy drink, +${DRINK_GIVES}% ${price}${why}`;
  return (
    <button
      type="button"
      className={game.drink}
      aria-label={says}
      title={says}
      disabled={without !== null}
      onClick={() => update(submitDrink(save, minute))}
    >
      <Icon name="energy" size={16} /> +{DRINK_GIVES}% <span className={game.cost}>{price}</span>
    </button>
  );
}

/** How far forward and how hard to play. */
export function ApproachControls({
  save,
  state,
  minute,
  update,
}: {
  save: Save;
  state: MatchState;
  minute: number;
  update: (next: Save) => void;
}) {
  // What was chosen in this minute counts from the next one.
  const approach = approachAt(state, minute + 1);
  const inGoal = save.player.position === "GK";
  const change = (to: Partial<Approach>) =>
    update(
      submitApproach(save, minute, { stance: approach.stance, effort: approach.effort, ...to }),
    );
  return (
    <>
      <EnergyBar save={save} state={state} minute={minute} update={update} />
      {inGoal ? null : (
        <fieldset className={game.chips} data-three>
          <legend className={styles.visuallyHidden}>How you play</legend>
          {STANCES.map((stance) => (
            <label key={stance} className={game.pick}>
              <input
                type="radio"
                name="stance"
                checked={approach.stance === stance}
                onChange={() => change({ stance })}
              />
              <Icon name={STANCE_ICONS[stance]} size={16} />
              <span>{STANCE_NAMES[stance]}</span>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset className={game.chips} data-three>
        <legend className={styles.visuallyHidden}>How hard you work</legend>
        {EFFORTS.map((effort) => (
          <label key={effort} className={game.pick}>
            <input
              type="radio"
              name="effort"
              checked={approach.effort === effort}
              onChange={() => change({ effort })}
            />
            <Level of={EFFORT_LEVELS[effort]} />
            <span>{EFFORT_NAMES[effort]}</span>
          </label>
        ))}
      </fieldset>
    </>
  );
}
