import type { Skeleton } from "./body";
import { buildSkeleton } from "./body";
import { runningBody, SPEED } from "./jog";
import { ballAtFeet, dribbled, kickerBody, struckAt, type Kick } from "./kick";
import { add, clamp, radians, type Vec } from "./vec";

/**
 * People running in straight lines on the pitch, with or without the ball. World
 * coordinates, like a shot: the goal line is z = 0 and the attack comes from +z.
 */

export interface Line {
  /** Where they are at time 0. */
  x: number;
  z: number;
  /** Which way they run, in degrees to the right of straight at the goal. */
  heading: number;
  /** How quickly they take their steps, against a steady run. */
  rate: number;
  /** So that nobody runs in step. */
  phase: number;
  /** The length of their strides, against a full run. Only a full stride can end in a kick. */
  stretch: number;
}

/** Metres a second. */
export const speedOf = ({ rate, stretch }: Line): number => SPEED * rate * stretch;

/** One second of someone's run. */
export function wayOf(line: Line): Vec {
  const way = radians(line.heading);
  return [Math.sin(way) * speedOf(line), 0, -Math.cos(way) * speedOf(line)];
}

/** Where a player's own coordinates start, and how far they are turned about the vertical. */
export function placeOf(line: Line): { at: Vec; turn: number } {
  const done = line.phase * SPEED * line.stretch;
  const way = radians(line.heading);
  return {
    at: [line.x - Math.sin(way) * done, 0, line.z + Math.cos(way) * done],
    turn: Math.PI - way,
  };
}

export function toWorld(line: Line, [x, y, z]: Vec): Vec {
  const { at, turn } = placeOf(line);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [at[0] + x * cos + z * sin, y, at[2] - x * sin + z * cos];
}

/** How far through their run someone is. They ease off once it is settled. */
export function clockOf({ rate, phase }: Line, settled = Infinity): (time: number) => number {
  return (time) => {
    const over = Math.max(0, time - settled);
    return phase + rate * (time - over + (1 - Math.exp(-over)));
  };
}

/** Where someone's hips are, on the grass. */
export function spotOf(line: Line, time: number, settled?: number): Vec {
  return toWorld(line, [0, 0, clockOf(line, settled)(time) * SPEED * line.stretch]);
}

/** The ball in front of someone running with it. */
export function carried(line: Line, time: number, settled?: number): Vec {
  const clock = clockOf(line, settled)(time);
  const [x, y, ahead] = dribbled(clock);
  return toWorld(line, [x, y, ahead - clock * SPEED * (1 - line.stretch)]);
}

/** The body only turns so far: a squarer pass comes off an open foot. */
const OPEN = 42;

/** Kicking the ball at `time` towards a point, and where it is struck. */
export function kickAt(
  line: Line,
  time: number,
  inside: boolean,
  target: Vec,
): { kick: Kick; from: Vec } {
  let kick: Kick = { time, yaw: 0, inside };
  let from = toWorld(line, struckAt(clockOf(line), kick));
  // Turning moves the ball a little, so it takes more than one go.
  for (let go = 0; go < 3; go++) {
    const way = Math.atan2(target[0] - from[0], from[2] - target[2]) * (180 / Math.PI);
    kick = { time, yaw: clamp(way - line.heading, -OPEN, OPEN), inside };
    from = toWorld(line, struckAt(clockOf(line), kick));
  }
  return { kick, from };
}

/** The ball at someone's feet, up to the moment they kick it. */
export const atFeet = (line: Line, time: number, kick: Kick | null): Vec =>
  toWorld(line, ballAtFeet(time, clockOf(line), kick));

/** In a player's own coordinates: see `placeOf`. */
export function runnerPose(
  line: Line,
  time: number,
  kick: Kick | null,
  settled?: number,
): Skeleton {
  const clock = clockOf(line, settled);
  if (kick) return buildSkeleton(kickerBody(time, clock, kick));
  return buildSkeleton(runningBody(clock(time), [0, 0, 0], line.stretch));
}

/** The same run, moved to the side. */
export const shifted = (line: Line, by: Vec): Line => {
  const [x, , z] = add([line.x, 0, line.z], by);
  return { ...line, x, z };
};
