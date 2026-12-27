import type { Chance } from "./aim";
import type { Flight } from "./ball";
import { buildSkeleton, type Skeleton } from "./body";
import { mixed, moved } from "./posed";
import { runningBody, SPEED } from "./jog";
import { keeperPose, type Save } from "./keeper";
import { clamp, smooth, type Vec } from "./vec";

/**
 * A shot from far out, over a keeper who has come off the line. It goes up and comes down
 * slowly, and the keeper runs backwards, facing it, to get to it in time.
 */

/** Slow enough to go up a long way. The further out, the less anybody can place it. */
export const lob = (spot: Vec, unsteady: number, stands: number): Chance => ({
  spot,
  unsteady: 1 + unsteady * 2.4,
  speed: 17.5,
  stands,
});

/** The keeper sees it go up before starting to run. */
const REACTS = 0.3;
/** Set to save it this long before it gets there. */
const SET = 0.42;

/** The keeper, from off the line to under the bar, with the goal line at z = 0. */
export function lobbedKeeper(
  time: number,
  stands: number,
  flight: Flight | null,
  clock: number,
): Skeleton {
  const { arrival = Infinity } = flight ?? {};
  const back = flight ? stands * runBack((time - REACTS) / (arrival - SET - REACTS)) : 0;
  const waiting = moved(keeperPose(0, null, clock), [0, 0, stands - back]);
  if (!flight || time <= REACTS - 0.1) return waiting;
  const running = buildSkeleton({
    ...runningBody(-back / SPEED, [0, 0, stands]),
    lookAt: flight.positionAt(Math.max(0, time)),
  });
  const [across, height] = flight.crossing;
  // Gets a hand to it, or falls short of it.
  const reaches = flight.result === "saved";
  const reach = reaches ? 2.6 : 1.7;
  const hands: Vec = [clamp(across, -reach, reach), reaches ? height : clamp(height, 0.3, 2), 0];
  const start = arrival - SET + 0.05;
  // One that is going well over is left alone.
  const save: Save | null =
    flight.result === "off target"
      ? null
      : { crossing: flight.crossing, arrival, dive: { start, full: arrival, hands } };
  const there = keeperPose(time, save, clock);
  const off = mixed(waiting, running, smooth(time, REACTS - 0.1, REACTS + 0.15));
  return mixed(off, there, smooth(time, arrival - SET - 0.2, arrival - SET + 0.05));
}

/** From 0 to 1: gets going, and slows down at the end. */
function runBack(part: number): number {
  const t = clamp(part, 0, 1);
  const [start, end] = [0.2, 0.15];
  const whole = 1 - (start + end) / 2;
  if (t < start) return (t * t) / (2 * start) / whole;
  if (t > 1 - end) return 1 - (1 - t) ** 2 / (2 * end) / whole;
  return (t - start / 2) / whole;
}
