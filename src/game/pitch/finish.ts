import type { Rng } from "../rng";
import { takeShot, type Aim, type Chance } from "./aim";
import { buildSkeleton, type Skeleton } from "./body";
import type { Header } from "./header";
import { kickerBody } from "./kick";
import { kickAt, shifted, type Line } from "./runners";
import { BALL_RADIUS } from "./strike";
import { mix, smooth, sub, type Vec } from "./vec";

/**
 * Hitting a ball first time. It rolls across, or drops out of the air, and gets to where it
 * can be met at time 0; the player runs onto it, and chooses where to send it with the foot on it. World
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

export const decideFinish = (aim: Aim, { chance }: Service, rng: Rng): Header => ({
  at: 0,
  met: "cleanly",
  flight: takeShot(aim, rng, chance),
});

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
  // Where it goes is only known once the foot is on it.
  const x = (finish?.flight?.crossing[0] ?? 0) * smooth(time, 0, 0.14);
  return buildSkeleton(kickerBody(time, run, kickAt(line, 0, false, [x, 0, 0]).kick));
}
