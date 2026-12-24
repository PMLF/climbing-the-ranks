import type { Rng } from "../rng";
import { SPEED } from "./jog";
import { WIND_UP } from "./kick";
import { radians } from "./vec";

/**
 * Where everyone is on the break, and how they run. No two are quite the same, so that the
 * right moment has to be seen and cannot be learnt by heart. World coordinates.
 */

export const NAMES = ["player", "mate", "runner", "closer", "last"] as const;
export type Name = (typeof NAMES)[number];

/** Everyone runs in a straight line. */
export interface Line {
  /** Where they are at time 0. */
  x: number;
  z: number;
  /** Which way they run, in degrees to the right of straight at the goal. */
  heading: number;
  rate: number;
  /** So that nobody runs in step. */
  phase: number;
  /** The length of their strides, against a full run. */
  stretch: number;
}

export interface Break {
  lines: Readonly<Record<Name, Line>>;
  /** Where the runner is: 1 is on the right, -1 on the left. The free player is opposite. */
  side: 1 | -1;
  /** The runner gets past the last defender: a pass struck later is offside. */
  level: number;
  /** The defender gets to the ball. */
  tackled: number;
  /** After this there is no time to get the pass or the shot away. */
  lastChoice: number;
}

/** The defenders run with shorter strides. */
const SHORT = 0.8;
/** How far to the side of the player the defender arrives. */
const BESIDE = 1;

export function breakFrom(rng: Rng): Break {
  const between = (low: number, high: number) => low + rng.next() * (high - low);
  const side = rng.chance(0.5) ? 1 : -1;
  const level = between(1.55, 2.3);
  const tackled = between(2.7, 3.2);
  const start = between(28, 30);

  const inwards = between(4, 10);
  const rate = between(1.18, 1.3);
  const runner = start - between(1, 2.2);
  const gains = SPEED * (rate * Math.cos(radians(inwards)) - SHORT);

  // The defender comes across from the side of the free player, more or less sharply.
  const slant = between(8, 27);
  const run = SPEED * SHORT * tackled;
  const meets = start - SPEED * tackled - 1.4;

  const steady = { rate: 1, stretch: 1 };
  const lines: Record<Name, Line> = {
    player: { ...steady, x: 0, z: start, heading: 0, phase: 0 },
    mate: { ...steady, x: -between(4.3, 5), z: start - between(2.6, 4), heading: 0, phase: 0.2 },
    runner: { x: between(7.2, 7.9), z: runner, heading: -inwards, rate, phase: 0.43, stretch: 1 },
    closer: {
      x: -BESIDE - run * Math.sin(radians(slant)),
      z: meets - run * Math.cos(radians(slant)),
      heading: 180 - slant,
      rate: 1,
      phase: 0.1,
      stretch: SHORT,
    },
    last: {
      x: between(1.5, 2.1),
      z: runner - gains * level,
      heading: 0,
      rate: 1,
      phase: 0.55,
      stretch: SHORT,
    },
  };
  if (side === -1) {
    for (const name of NAMES) {
      const { x, heading } = lines[name];
      lines[name] = { ...lines[name], x: -x, heading: -heading };
    }
  }
  return { lines, side, level, tackled, lastChoice: tackled - WIND_UP - 0.33 };
}
