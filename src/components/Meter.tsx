import styles from "./ui.module.css";

type Tone = "good" | "bad" | "warn" | "info" | "gold";

/** A labelled bar. The value is always written out too, so colour is never the only cue. */
export function Meter({
  label,
  value,
  max,
  tone,
  text,
}: {
  label: string;
  value: number;
  max: number;
  tone: Tone;
  text?: string;
}) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={`${styles.meter} ${styles[`tone_${tone}`]}`}>
      <div className={styles.meterHead}>
        <span>{label}</span>
        <strong>{text ?? `${Math.round(value)}/${max}`}</strong>
      </div>
      <div
        className={styles.meterTrack}
        role="img"
        aria-label={`${label}: ${text ?? `${Math.round(value)} of ${max}`}`}
      >
        <div className={styles.meterFill} style={{ width: `${percent}%` }} />
      </div>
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
