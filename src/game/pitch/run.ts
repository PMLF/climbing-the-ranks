import { BONES, facing, footDirection, plantedFoot, rightOf, type Foot } from "./body";
import { curve } from "./curve";
import type { Step } from "./steps";
import { add, combine, mix, normalise, radians, scale, smooth, sub, UP, type Vec } from "./vec";

/**
 * Running. The angles follow measurements of people running at about 3.6 m/s: the foot
 * lands just ahead of the hips with the shin upright, is on the grass for about a fifth of
 * a second, and the heel is then folded up behind before the knee comes through.
 */

/** A leg through the air, from leaving the grass (0) to landing (1). Degrees. */
const THIGH = curve([
  [0, -29],
  [0.06, -33],
  [0.14, -29],
  [0.22, -20],
  [0.31, -6],
  [0.39, 10],
  [0.48, 27],
  [0.57, 38],
  [0.67, 42],
  [0.76, 39],
  [0.88, 31],
  [1, 25],
]);
const KNEE = curve([
  [0, 14],
  [0.05, 12],
  [0.14, 31],
  [0.22, 58],
  [0.31, 90],
  [0.4, 109],
  [0.48, 114],
  [0.57, 106],
  [0.66, 88],
  [0.76, 58],
  [0.88, 28],
  [1, 24],
]);
/** Toes below level. */
const TOES = curve([
  [0, 62],
  [0.12, 60],
  [0.3, 34],
  [0.5, 40],
  [0.62, 42],
  [0.76, 16],
  [0.9, -4],
  [1, -6],
]);

const LANDING_TILT = -6;
const LEAVING_TILT = 62;

/** Lands almost flat and rolls up over the toes. */
export function tiltWhileRunning(step: Step, time: number): number {
  const landing = Number.isFinite(step.from)
    ? LANDING_TILT * (1 - smooth(time, step.from, step.from + 0.05))
    : 0;
  const rise = Number.isFinite(step.from) ? 0.65 * (step.to - step.from) : 0.3;
  return landing + LEAVING_TILT * smooth(time, step.to - rise, step.to + 0.03);
}

export interface RunningLeg extends Foot {
  /** Which way the knee points. */
  knee: Vec;
}

/**
 * The foot of a running leg. `hipAt` is where that leg's hip joint is and `effort` how
 * close to a full run this is (0 to 1): slower steps fold the leg less.
 */
export function runningLeg(
  steps: readonly Step[],
  time: number,
  hipAt: (time: number) => Vec,
  effort: (time: number) => number,
): RunningLeg {
  const index = steps.findIndex((step) => time <= step.to);
  const step = steps[index]!;
  const grounded = (at: Step, when: number): Foot =>
    plantedFoot(at.spot, at.yaw, tiltWhileRunning(at, when));
  if (time >= step.from) {
    return { ...grounded(step, time), knee: add(facing(step.yaw), scale(UP, 0.1)) };
  }

  const before = steps[index - 1]!;
  const swing = (when: number) => {
    const t = (when - before.to) / (step.from - before.to);
    const yaw = before.yaw + (step.yaw - before.yaw) * smooth(t, 0.1, 0.9);
    return { t, yaw, ...throughTheAir(t, yaw, hipAt(when), effort(when)) };
  };
  const now = swing(time);
  // The measured swing is drawn to the two places on the grass it has to connect.
  const left = sub(grounded(before, before.to).ankle, swing(before.to).ankle);
  const lands = sub(grounded(step, step.from).ankle, swing(step.from).ankle);
  const ankle = combine(
    [now.ankle, 1],
    [left, 1 - smooth(now.t, 0, 0.55)],
    [lands, smooth(now.t, 0.4, 1)],
  );
  const tilt = TOES(now.t);
  const from = tiltWhileRunning(before, before.to);
  const own = smooth(now.t, 0, 0.12);
  return {
    ankle: [ankle[0], Math.max(ankle[1], 0.09), ankle[2]],
    toe: normalise(footDirection(now.yaw, from + (tilt - from) * own)),
    knee: now.knee,
  };
}

function throughTheAir(t: number, yaw: number, hip: Vec, effort: number) {
  const thigh = radians(THIGH(t) * (0.5 + 0.5 * effort));
  const shin = thigh - radians(KNEE(t) * (0.45 + 0.55 * effort));
  const forward = facing(yaw);
  const along = (angle: number): Vec => combine([UP, -Math.cos(angle)], [forward, Math.sin(angle)]);
  return {
    ankle: combine([hip, 1], [along(thigh), BONES.thigh], [along(shin), BONES.shin]),
    knee: combine([forward, Math.cos(thigh)], [UP, Math.sin(thigh) + 0.05]),
  };
}

/** Hands of a runner from the chest: right, up, forward. `swing` is 1 with the left hand forward. */
export function runningHands(swing: number, effort: number): [Vec, Vec] {
  const hand = (side: -1 | 1): Vec => {
    const ahead = -side * swing;
    // Across the body in front, close to the hip behind.
    const running: Vec = [
      side * (0.2 - 0.05 * Math.max(0, ahead)),
      -0.32 + 0.09 * ahead,
      0.11 + 0.13 * ahead,
    ];
    const strolling: Vec = [side * 0.27, -0.44 + 0.03 * ahead, 0.08 + 0.12 * ahead];
    return mix(strolling, running, effort);
  };
  return [hand(-1), hand(1)];
}

/** Where a hip joint is, given the middle of the pelvis and the way it faces. */
export const hipJoint = (pelvis: Vec, yaw: number, side: -1 | 1): Vec =>
  combine([pelvis, 1], [rightOf(yaw), BONES.hipHalf * side], [UP, -0.05]);
