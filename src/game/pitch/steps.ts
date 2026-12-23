import { footDirection, plantedFoot, type Foot } from "./body";
import { curve } from "./curve";
import { mix, normalise, add, scale, smooth, UP, type Vec } from "./vec";

/** One spell of a foot on the ground. */
export interface Step {
  spot: Vec;
  yaw: number;
  /** Seconds. Infinity for a foot that was, or stays, standing. */
  from: number;
  to: number;
  /** How high the foot is carried on the way here. */
  lift?: number;
}

const HEEL_FIRST = -14;
const HEEL_RAISED = 52;

/** Heel first, flat, then up on the toes to push away. */
function tiltOnGround(step: Step, time: number): number {
  const landing = Number.isFinite(step.from)
    ? HEEL_FIRST * (1 - smooth(time, step.from, step.from + 0.07))
    : 0;
  const pushing = Number.isFinite(step.to)
    ? HEEL_RAISED * smooth(time, step.to - 0.17, step.to + 0.02)
    : 0;
  return landing + pushing;
}

const HEIGHT = curve([
  [0, 0],
  [0.38, 1],
  [0.72, 0.42],
  [1, 0],
]);
const SWING_TILT = curve([
  [0, 0],
  [0.25, 26],
  [0.7, -40],
  [1, HEEL_FIRST - HEEL_RAISED],
]);

/** Where a foot is while walking or running through its steps. */
export function footAt(steps: readonly Step[], time: number): Foot {
  const index = steps.findIndex((step) => time <= step.to);
  const step = steps[index === -1 ? steps.length - 1 : index]!;
  if (time >= step.from) return plantedFoot(step.spot, step.yaw, tiltOnGround(step, time));

  const before = steps[index - 1]!;
  const t = (time - before.to) / (step.from - before.to);
  const start = plantedFoot(before.spot, before.yaw, tiltOnGround(before, before.to));
  const end = plantedFoot(step.spot, step.yaw, HEEL_FIRST);
  const ease = smooth(t, -0.08, 1.02);
  const startEase = smooth(0, -0.08, 1.02);
  const endEase = smooth(1, -0.08, 1.02);
  const along = (ease - startEase) / (endEase - startEase);
  const startTilt = tiltOnGround(before, before.to);
  return {
    ankle: add(mix(start.ankle, end.ankle, along), scale(UP, (step.lift ?? 0.12) * HEIGHT(t))),
    toe: normalise(
      footDirection(before.yaw + (step.yaw - before.yaw) * along, startTilt + SWING_TILT(t)),
    ),
  };
}
