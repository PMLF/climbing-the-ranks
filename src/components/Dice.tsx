import { RISK_LABELS, type Risk, type Tier } from "@/game/dice";
import type { WeekResult } from "@/game/state";
import styles from "./ui.module.css";

export const TIER_LABELS: Record<Tier, string> = {
  disaster: "Disaster",
  setback: "Setback",
  success: "Success",
  triumph: "Triumph",
};

const TIER_ICONS: Record<Tier, string> = {
  disaster: "✕",
  setback: "▾",
  success: "✓",
  triumph: "★",
};

export function signed(value: number): string {
  return value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
}

export function RiskChip({ risk }: { risk: Risk }) {
  const icon = risk === "safe" ? "●" : risk === "balanced" ? "◆" : "▲";
  return (
    <span className={`${styles.chip} ${styles[`risk_${risk}`]}`}>
      <span aria-hidden="true">{icon}</span> {RISK_LABELS[risk]}
    </span>
  );
}

export function RollCard({ roll }: { roll: NonNullable<WeekResult["roll"]> }) {
  return (
    <div className={`${styles.rollBox} ${styles[`tier_${roll.tier}`]}`}>
      <span className={styles.die} aria-hidden="true">
        {roll.die}
      </span>
      <span className={styles.rollText}>
        <span>
          d20 {roll.die} {signed(roll.modifier)} = {roll.total}
        </span>
        <span>against {roll.difficulty}</span>
      </span>
      <span className={styles.tierWord}>
        {TIER_ICONS[roll.tier]} {TIER_LABELS[roll.tier]}
      </span>
    </div>
  );
}
