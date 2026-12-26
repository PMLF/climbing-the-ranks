import type { Rng } from "../rng";
import { takeShot, type Chance } from "./aim";
import { buildSkeleton, type Skeleton } from "./body";
import type { Header, Leap } from "./header";
import { kickerBody, WIND_UP, type Kick } from "./kick";
import { kickAt, shifted, type Line } from "./runners";
import { BALL_RADIUS } from "./strike";
import { clamp, mix, sub, type Vec } from "./vec";

/**
 * Hitting a ball first time. It rolls across, or drops out of the air, and gets to where it
 * can be met at time 0; the player runs onto it and chooses when to swing. World
 * coordinates, like a shot.
 */

export interface Service {
  chance: Chance;
  /** Which side it comes from: 1 is the right. */
  side: 1 | -1;
  /** Out of the air, or along the grass. */
  drops: boolean;
  /** Where it is played from, if not from the side. */
  from?: Vec;
  /** How the player runs onto it. */
  line: Line;
}

/** A ball that is met has been swung at a little before the last moment to begin. */
const EARLY = 0.24;
export const BEST_SWING = -(WIND_UP + EARLY);
/** Outside the window by up to this much, the ball is met but not cleanly. */
const NEARLY = 0.1;
/** After this the ball is past before anybody could swing. */
export const LAST_SWING = -0.3;
export const SERVICE_TIME = 1.5;
/** A ball that is dropping is met with less of a swing than one along the grass. */
const SPEED = { drops: 18.5, rolls: 24 };

export function serve(
  spot: { right: number; out: number },
  unsteady: number,
  how: { side: 1 | -1; drops: boolean; heading: number; phase: number },
): Service {
  const at: Vec = [spot.right, BALL_RADIUS, spot.out];
  let line: Line = { ...how, x: spot.right, z: spot.out, rate: 1, stretch: 1 };
  // Moved until the foot gets to the ball where the ball will be.
  for (let go = 0; go < 4; go++) {
    line = shifted(line, sub(at, kickAt(line, 0, false, [0, 0, 0]).from));
  }
  return {
    chance: { spot: at, unsteady, speed: how.drops ? SPEED.drops : SPEED.rolls },
    side: how.side,
    drops: how.drops,
    line,
  };
}

/** `window` is how many seconds are good enough to hit it cleanly. */
export function decideFinish(
  leap: Leap | null,
  window: number,
  { chance }: Service,
  rng: Rng,
): Header {
  if (!leap || leap.at > LAST_SWING) return { at: null, met: "missed", flight: null };
  const late = Math.abs(leap.at - BEST_SWING) - window / 2;
  if (late > NEARLY) return { at: leap.at, met: "missed", flight: null };
  if (late <= 0) return { at: leap.at, met: "cleanly", flight: takeShot(leap.aim, rng, chance) };
  const poor = { ...chance, unsteady: chance.unsteady * 1.6, speed: 17 };
  return { at: leap.at, met: "badly", flight: takeShot(leap.aim, rng, poor) };
}

/** How good a swing now would be: 1 meets it cleanly. */
export function swingTiming(time: number, window: number): number {
  const off = Math.abs(time - BEST_SWING);
  return off <= window / 2 ? 1 : clamp(1 - (off - window / 2) / 0.8, 0, 0.99);
}

/* The ball. */

const GRAVITY = -9.81;

export function servedFrom({ chance: { spot }, side, drops, from }: Service): Vec {
  if (from) return from;
  if (drops) return [spot[0] + side * 19, BALL_RADIUS, Math.max(3, spot[2] - 4)];
  return [spot[0] + side * 11, BALL_RADIUS, Math.max(2.5, spot[2] - 9)];
}

export function serviceAt(time: number, service: Service): Vec {
  const from = servedFrom(service);
  const { spot } = service.chance;
  const flown = Math.max(0, time + SERVICE_TIME);
  const past = Math.max(0, time);
  // Nobody met it: it runs on, slower and slower.
  const along = Math.min(flown, SERVICE_TIME) + (0.7 * (1 - Math.exp(-past * 0.8))) / 0.8;
  const [x, , z] = mix(from, spot, along / SERVICE_TIME);
  if (!service.drops) return [x, BALL_RADIUS, z];
  const up = (-GRAVITY * SERVICE_TIME) / 2;
  const rise = up * flown + (GRAVITY * flown * flown) / 2;
  const bounce = up * 0.45 * past + (GRAVITY * past * past) / 2;
  return [x, BALL_RADIUS + Math.max(0, past > 0 ? bounce : rise), z];
}

/* The player. */

/** In the player's own coordinates: see `placeOf`. */
export function finisherPose(time: number, { line }: Service, finish: Header | null): Skeleton {
  const run = (at: number) => line.phase + line.rate * at;
  let kick: Kick | null = null;
  if (finish && finish.at !== null) {
    const { x } = finish.flight?.crossing ? { x: finish.flight.crossing[0] } : { x: 0 };
    // Met at time 0 however early it was asked for; a swing at nothing comes when it comes.
    const when = finish.flight ? 0 : finish.at + WIND_UP;
    kick = kickAt(line, when, false, [x, 0, 0]).kick;
  }
  return buildSkeleton(kickerBody(time, run, kick));
}
