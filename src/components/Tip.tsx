"use client";

import type { ReactNode } from "react";
import type { TipId } from "@/game/tips";
import { RiskTag } from "./Dice";
import { Icon, Level } from "./Icons";
import { useTips } from "./useTips";
import styles from "./help.module.css";
import ui from "./ui.module.css";

/** How much can come of each kind of choice, for better or worse. */
export function Stakes() {
  return (
    <ul className={styles.stakes}>
      {(["safe", "balanced", "risky"] as const).map((risk, i) => (
        <li key={risk}>
          <svg className={styles.swing} viewBox="0 0 24 36" aria-hidden="true">
            <path className={styles.gain} d={`M12 16V${12 - i * 5}m-4 4l4-4 4 4`} />
            <path className={styles.loss} d={`M12 20v${4 + i * 5}m-4-4l4 4 4-4`} />
          </svg>
          <RiskTag risk={risk} />
        </li>
      ))}
    </ul>
  );
}

/** Training harder: more of everything. */
export function Load() {
  return (
    <p className={styles.load}>
      <Level of={3} />
      <Icon name="arrow" size={16} />
      <span className={styles.gain}>
        <Icon name="sub-on" size={16} /> Attributes
      </span>
      <span className={styles.loss}>
        <Icon name="sub-off" size={16} /> Energy
      </span>
      <span className={styles.loss}>
        <Icon name="sub-on" size={16} /> Injury risk
      </span>
    </p>
  );
}

const TOLD: Record<TipId, { shows: ReactNode; says: string }> = {
  choices: { shows: <Stakes />, says: "More risk: more to win, more to lose." },
  training: { shows: <Load />, says: "Train harder and you improve faster, at a price." },
  energy: {
    shows: (
      <span className={styles.big}>
        <Icon name="energy" size={24} />
      </span>
    ),
    says: "Tired legs make every play harder. Save some for the end.",
  },
};

/** Something a new player has not met before. It goes for good once it is read or done. */
export function Tip({ id }: { id: TipId }) {
  const { isNew, learnt } = useTips();
  if (!isNew(id)) return null;
  const { shows, says } = TOLD[id];
  return (
    <section className={styles.tip} aria-label="Tip">
      {shows}
      <p className={styles.says}>{says}</p>
      <button type="button" className={ui.buttonQuiet} onClick={() => learnt(id)}>
        Got it
      </button>
    </section>
  );
}
