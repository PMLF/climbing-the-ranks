import { buildSkeleton, lean, type Body, type Foot } from "./body";
import { curve } from "./curve";
import { hipJoint, runningHands, runningLeg } from "./run";
import type { Step } from "./steps";
import { add, mix, normalise, type Vec } from "./vec";

/** A steady run, and going from it into some other movement. */

export const SPEED = 3.8;
/** Both feet once. */
export const CYCLE = 0.66;
const CONTACT = 0.19;

const HIP_BOUNCE = curve([
  [0, 0.945],
  [0.07, 0.9],
  [0.19, 0.95],
  [0.26, 0.965],
  [0.33, 0.945],
]);

/**
 * Running on and on along +z, with the left foot landing at time 0. Shorter strides, with a
 * `stretch` under 1, are a slower run.
 */
export const runningBody = (time: number, at: Vec, stretch = 1): Body =>
  runningAlong(time, (when) => add(at, [0, 0, when * SPEED * stretch]));

/** The same run, facing +z, for someone who is at `where` at each time. */
export function runningAlong(time: number, where: (time: number) => Vec): Body {
  const stepsOf = (side: -1 | 1): Step[] => {
    const offset = side === -1 ? 0 : CYCLE / 2;
    const first = Math.floor((time - offset) / CYCLE) - 1;
    return [0, 1, 2, 3].map((i) => {
      const from = (first + i) * CYCLE + offset;
      return { spot: add(where(from), [-0.05 * side, 0, 0.21]), yaw: 0, from, to: from + CONTACT };
    });
  };
  const swing = Math.cos((2 * Math.PI * (time - CONTACT)) / CYCLE);
  const half = CYCLE / 2;
  const hips = (when: number): Vec => {
    const beat = ((when % half) + half) % half;
    return add(where(when), [0, HIP_BOUNCE(beat), 0]);
  };
  const yaw = -6 * swing;
  const legs = ([-1, 1] as const).map((side) =>
    runningLeg(
      stepsOf(side),
      time,
      (when) => hipJoint(hips(when), 0, side),
      () => 1,
    ),
  );
  return {
    pelvis: hips(time),
    pelvisYaw: yaw,
    chestYaw: 13 * swing,
    trunk: lean(12, 0, 0),
    feet: [legs[0]!, legs[1]!],
    knees: [legs[0]!.knee, legs[1]!.knee],
    hands: runningHands(swing, 1),
    elbowsOut: 0.2,
    lookAt: add(where(time), [0, 0.6, 5]),
  };
}

/** From one body to another, with the hands as points on the pitch. */
export function blend(
  from: Body,
  to: Body,
  own: { body: number; feet: readonly [number, number] },
): Body {
  const hands = buildSkeleton(from).hands;
  const reach = to.reach ?? buildSkeleton(to).hands;
  const foot = (i: 0 | 1): Foot => ({
    ankle: mix(from.feet[i].ankle, to.feet[i].ankle, own.feet[i]),
    toe: normalise(mix(from.feet[i].toe, to.feet[i].toe, own.feet[i])),
  });
  const turn = (a: number, b: number) => a + (b - a) * own.body;
  return {
    pelvis: to.pelvis,
    pelvisYaw: turn(from.pelvisYaw, to.pelvisYaw),
    chestYaw: turn(from.chestYaw, to.chestYaw),
    trunk: normalise(mix(from.trunk, to.trunk, own.body)),
    hipTilt: turn(from.hipTilt ?? 0, to.hipTilt ?? 0),
    feet: [foot(0), foot(1)],
    knees: [
      mix(from.knees[0], to.knees[0], own.feet[0]),
      mix(from.knees[1], to.knees[1], own.feet[1]),
    ],
    reach: [mix(hands[0], reach[0], own.body), mix(hands[1], reach[1], own.body)],
    elbowsOut: turn(from.elbowsOut ?? 0.6, 0.6),
    lookAt: mix(from.lookAt, to.lookAt, own.body),
  };
}
