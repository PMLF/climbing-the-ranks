import { Icon } from "./Icons";
import styles from "./ui.module.css";

type Tone = "good" | "bad" | "warn" | "info" | "gold";

const BLOCKS = 5;

/** Five blocks and a word. The word carries the meaning; the colour only helps. */
export function Meter({
  label,
  value,
  max,
  tone,
  text,
  icon,
}: {
  label: string;
  value: number;
  max: number;
  tone: Tone;
  text?: string;
  icon?: Parameters<typeof Icon>[0]["name"];
}) {
  const filled = Math.max(0, Math.min(BLOCKS, Math.round((value / max) * BLOCKS)));
  return (
    <div className={`${styles.meter} ${styles[`tone_${tone}`]}`}>
      <span className={styles.meterLabel}>
        {icon ? <Icon name={icon} /> : null}
        {label}
      </span>
      <span className={styles.meterValue}>
        <span className={styles.blocks} aria-hidden="true">
          {Array.from({ length: BLOCKS }, (_, index) => (
            <span key={index} className={index < filled ? styles.blockOn : styles.block} />
          ))}
        </span>
        {text ?? Math.round(value)}
      </span>
    </div>
  );
}

/** Picks a tone for a 0 to 100 value: high is good. */
export function toneFor(value: number): Tone {
  if (value >= 65) return "good";
  if (value >= 35) return "info";
  if (value >= 20) return "warn";
  return "bad";
}

/** A plain bar. `next` shows where it is going: what will be lost or gained is paler. */
export function Bar({ value, next = value }: { value: number; next?: number }) {
  return (
    // Drawn, because the page allows no styles written into it.
    <svg className={styles.bar} viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
      <rect className={styles.barChange} width={Math.max(value, next)} height="1" />
      <rect width={Math.min(value, next)} height="1" />
    </svg>
  );
}
