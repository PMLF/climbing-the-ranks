import { RISK_LABELS, type Risk, type Tier } from "@/game/dice";
import type { WeekResult } from "@/game/state";
import game from "./game.module.css";
import styles from "./ui.module.css";

export const TIER_LABELS: Record<Tier, string> = {
  disaster: "Disaster",
  setback: "Setback",
  success: "Success",
  triumph: "Triumph",
};

export function signed(value: number): string {
  return value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
}

/** The risk of a choice, as a shape and a word. */
export function RiskTag({ risk }: { risk: Risk }) {
  const shape = risk === "safe" ? "●" : risk === "balanced" ? "◆" : "▲";
  return (
    <span className={`${styles.risk} ${styles[`risk_${risk}`]}`}>
      <span aria-hidden="true">{shape}</span>
      {RISK_LABELS[risk]}
    </span>
  );
}

/** A roll on one line: the die, the result, and the sum behind it. */
export function RollLine({ roll }: { roll: NonNullable<WeekResult["roll"]> }) {
  return (
    <div className={`${game.roll} ${styles[`tier_${roll.tier}`]}`}>
      <span className={game.die} aria-hidden="true">
        {roll.die}
      </span>
      <strong className={game.tier}>{TIER_LABELS[roll.tier]}</strong>
      <span className={`${styles.muted} ${styles.small}`}>
        d20 {roll.die} {signed(roll.modifier)} = {roll.total}, needed {roll.difficulty}
      </span>
    </div>
  );
}
