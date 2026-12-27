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

const onScale = (value: number) => Math.max(0.5, Math.min(19.7, value));

/** A roll on one line: the die, the result, and how it compares with what was needed. */
export function RollLine({ roll }: { roll: NonNullable<WeekResult["roll"]> }) {
  return (
    <div className={`${game.roll} ${styles[`tier_${roll.tier}`]}`}>
      <span className={game.die} aria-hidden="true">
        {roll.die}
      </span>
      <strong className={game.tier}>{TIER_LABELS[roll.tier]}</strong>
      {/* How far it got, and the line it had to reach. */}
      <svg
        className={game.reach}
        viewBox="0 0 20 4"
        preserveAspectRatio="none"
        role="img"
        aria-label={`d20 ${roll.die} ${signed(roll.modifier)} = ${roll.total}, needed ${roll.difficulty}`}
      >
        <rect className={game.reachAll} y="1" width="20" height="2" />
        <rect className={game.reached} y="1" width={onScale(roll.total)} height="2" />
        <rect className={game.needed} x={onScale(roll.difficulty) - 0.15} width="0.3" height="4" />
      </svg>
    </div>
  );
}
