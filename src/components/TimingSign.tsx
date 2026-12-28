import type { Timing } from "@/game/pitch/steady";
import { clamp } from "@/game/pitch/vec";
import styles from "./shot.module.css";

/** Half as wide as the bar and as the good part of it. */
const [HALF, ZONE] = [44, 10];
/** This many seconds off is as far as the bar goes. */
const FARTHEST = 0.6;

/** Whether it was done too early, too late or just right: a dot on a bar, and a word. */
export function TimingSign({ off, good }: Timing) {
  const far = clamp(Math.abs(off) / FARTHEST, 0, 1);
  // Always on the side of the edge it belongs to, however close it was.
  const x = Math.sign(off) * (good ? far * ZONE : ZONE + 6 + far * (HALF - ZONE - 6));
  return (
    <span className={styles.timing}>
      <svg className={styles.timingBar} viewBox="-48 -7 96 14" aria-hidden="true">
        <rect className={styles.track} x={-HALF} y="-2" width={HALF * 2} height="4" rx="2" />
        <rect className={styles.zone} x={-ZONE} y="-4" width={ZONE * 2} height="8" rx="4" />
        <circle className={styles.moment} cx={x} r="6" />
      </svg>
      {good ? "Spot on" : off < 0 ? "Early" : "Late"}
    </span>
  );
}
