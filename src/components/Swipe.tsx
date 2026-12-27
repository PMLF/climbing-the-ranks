import type { Pointed } from "./pitch/TimedScene";
import styles from "./shot.module.css";

const across = (x: number) => `${(x + 1) * 50}%`;
const down = (y: number) => `${(1 - y) * 50}%`;

/** Which way he goes if the finger is lifted now, and how far. */
export function Arrow({ from, to }: { from: Pointed; to: Pointed }) {
  return (
    <svg className={styles.over} aria-hidden="true">
      <line
        className={styles.band}
        x1={across(from.x)}
        y1={down(from.y)}
        x2={across(to.x)}
        y2={down(to.y)}
      />
      <circle className={styles.grip} cx={across(to.x)} cy={down(to.y)} r="13" />
    </svg>
  );
}

/** A finger that swipes to one side, over and over. */
export function SwipeHand() {
  return (
    <svg className={styles.over} aria-hidden="true">
      <svg x="50%" y="62%" overflow="visible">
        <line className={styles.swipeBand} x1="0" y1="0" x2="96" y2="-36" />
        <g className={styles.swipeHand}>
          <circle className={styles.grip} r="13" />
          <path className={styles.finger} d={FINGER} />
        </g>
      </svg>
    </svg>
  );
}

export const FINGER =
  "M-6 2v34l-9-7c-5-4-11 2-7 7l14 20c3 5 8 8 14 8h9c9 0 15-7 15-15V33c0-6-9-6-9 0 0-7-10-7-10 0 0-7-10-7-10 0V2c0-8-17-8-17 0z";
