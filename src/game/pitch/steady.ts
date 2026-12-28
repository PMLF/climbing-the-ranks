import { clamp } from "./vec";

/**
 * Letting go. While the ball is held back, the circle it can come down in closes and opens, over
 * and over, and how open it was when the ball was let go decides how far off it can be. The
 * player's ability decides how small it gets and how quickly it goes.
 */

/** Something that was aimed. */
export interface LetGo {
  /**
   * How open the circle was: 0 is as small as it gets and 1 as big. Left out where nobody held
   * it back, which is as good as letting go without looking half of the time.
   */
  loose?: number;
}

/** How a circle goes: how long from one small one to the next, and how small is good. */
export interface Swing {
  period: number;
  ripe: number;
  /** How far on it is when it begins: 0 is a big one, and 0.5 a small one. */
  shift?: number;
}

/** At its smallest, next to what somebody who does not look gets. */
const CLOSED = 0.55;
/** At its biggest: so many times more, and never more than so many metres more. */
const OPENS = 1.2;
const OPENS_BY = 1.3;

/** The size of a circle of ordinary size `far` when it is this open. */
export function widened(far: number, loose?: number): number {
  if (loose === undefined) return far;
  const [least, most] = [far * CLOSED, far + Math.min(far * OPENS, OPENS_BY)];
  return least + (most - least) * clamp(loose, 0, 1);
}

/** Small enough to be called well timed. */
const RIPE = 0.2;

/** `unsteady` is 1 for something of ordinary difficulty, and more for what is harder. */
export const swingFor = (unsteady: number): Swing => ({
  period: clamp(2.8 - 0.45 * unsteady, 1.5, 2.5),
  ripe: RIPE,
});

const partAt = (time: number, { period, shift = 0 }: Swing): number => time / period + shift;

/** How open the circle is, `time` seconds after it began. It bounces at its smallest. */
export const looseAt = (time: number, swing: Swing): number =>
  Math.abs(Math.cos(Math.PI * partAt(time, swing)));

/** How good a moment was: how far off in seconds, less than 0 for too early. */
export interface Timing {
  off: number;
  good: boolean;
}

/** How well the ball was let go `time` seconds after the circle began. */
export function timingAt(time: number, swing: Swing): Timing {
  const part = partAt(time, swing);
  return {
    off: (part - Math.floor(part) - 0.5) * swing.period,
    good: looseAt(time, swing) <= swing.ripe,
  };
}
