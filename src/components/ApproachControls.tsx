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
import game from "./game.module.css";

const STANCE_NAMES = { attack: "Attacking", balanced: "Balanced", defend: "Defensive" } as const;
const EFFORT_NAMES = { push: "Push harder", balanced: "Balanced", rest: "Save energy" } as const;

/** What the way of playing brings and costs, in one line. */
function tradeOff({ stance, effort }: Approach, legs: number, inGoal: boolean): string {
  if (legs < WORN) return "Your legs are heavy. Pushing harder will not help now.";
  if (effort === "push") return "More of the ball, and it tires you quickly.";
  if (effort === "rest") return "Getting your breath back, and the others feel it.";
  if (inGoal || stance === "balanced") return "Playing the match as it comes.";
  return stance === "attack"
    ? "More chances for you, and more room behind you."
    : "Fewer chances at both ends.";
}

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
      <span id="legs">Energy</span>
      <span
        className={`${game.legsBar} ${tone}`}
        role="meter"
        aria-labelledby="legs"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={legs}
      >
        {/* Drawn, because the page allows no styles written into it. */}
        <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
          <rect width={legs} height="1" />
        </svg>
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
  // It begins with what is written on it, for those who press it by saying so.
  const says = `Drink ${price}: ${DRINK_GIVES} more energy${why}`;
  return (
    <button
      type="button"
      className={game.drink}
      aria-label={says}
      title={says}
      disabled={without !== null}
      onClick={() => update(submitDrink(save, minute))}
    >
      Drink {price}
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
  const legs = legsAt(state, save.player.energy, minute);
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
          <legend>How you play</legend>
          {STANCES.map((stance) => (
            <label key={stance} className={game.pick}>
              <input
                type="radio"
                name="stance"
                checked={approach.stance === stance}
                onChange={() => change({ stance })}
              />
              <span>{STANCE_NAMES[stance]}</span>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset className={game.chips} data-three>
        <legend>How hard you work</legend>
        {EFFORTS.map((effort) => (
          <label key={effort} className={game.pick}>
            <input
              type="radio"
              name="effort"
              checked={approach.effort === effort}
              onChange={() => change({ effort })}
            />
            <span>{EFFORT_NAMES[effort]}</span>
          </label>
        ))}
      </fieldset>
      <p className={game.note}>{tradeOff(approach, legs, inGoal)}</p>
    </>
  );
}
