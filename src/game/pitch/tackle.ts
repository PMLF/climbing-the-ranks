import { buildSkeleton, facing, lean, rightOf, type Body, type Foot, type Skeleton } from "./body";
import { curve } from "./curve";
import { hipJoint, runningHands, runningLeg } from "./run";
import type { Step } from "./steps";
import { BALL_RADIUS } from "./strike";
import { add, clamp, combine, mix, normalise, scale, smooth, UP, type Vec } from "./vec";

/**
 * A sliding tackle on a forward running at goal with the ball. Everything runs towards +z;
 * the forward runs along x = 0 and the defender beside him, on his left.
 *
 * The forward pushes the ball ahead of him and catches up with it. A tackle that arrives
 * while it is away from his feet wins it; one that arrives while it is close takes the man.
 */

const SPEED = 3.8;
/** Both feet once. */
const CYCLE = 0.66;
const CONTACT = 0.19;
/** From one touch of the ball to the next. */
export const TOUCH_EVERY = CYCLE * 2;
const FIRST_TOUCH = CYCLE * 0.5;
const [CLOSE, FAR] = [0.45, 1.65];

/** From deciding to slide to the boot reaching the ball. */
export const SLIDE_TIME = 0.42;
/** The forward is past, and through on goal, if nobody has slid in by now. */
export const LAST_CALL = FIRST_TOUCH + TOUCH_EVERY * 3 - SLIDE_TIME;

const BESIDE = 1.5;
const IN_FRONT = 0.5;

export type TackleResult = "won" | "loose" | "foul" | "beaten";

export interface Tackle {
  result: TackleResult;
  /** When the slide starts, and when the boot arrives. Never, if there was no slide. */
  start: number;
  contact: number;
}

/** 0 as he touches the ball, 1 when it is furthest from him. */
export function away(time: number): number {
  const t = (((time - FIRST_TOUCH) / TOUCH_EVERY) % 1) + (time < FIRST_TOUCH ? 1 : 0);
  return 4 * t * (1 - t);
}

/** How far from the best moment of a touch a time is, in seconds. */
const offBest = (time: number) => (Math.sqrt(1 - away(time)) * TOUCH_EVERY) / 2;

/** Outside the window by up to this much, the ball is touched but not won. */
const NEARLY = 0.14;

/** `window` is how many seconds of each touch are good enough to win the ball. */
export function decideTackle(start: number | null, window: number): Tackle {
  if (start === null || start > LAST_CALL) {
    return { result: "beaten", start: Infinity, contact: Infinity };
  }
  const contact = start + SLIDE_TIME;
  const late = offBest(contact) - window / 2;
  const result = late <= 0 ? "won" : late <= NEARLY ? "loose" : "foul";
  return { result, start, contact };
}

/** How good a slide started now would be: 1 or more wins the ball. */
export function timing(time: number, window: number): number {
  const off = offBest(time + SLIDE_TIME);
  return off <= window / 2 ? 1 : clamp(1 - (off - window / 2) / (TOUCH_EVERY / 2), 0, 0.99);
}

/* Running on and on, at a steady speed. */

const HIP_BOUNCE = curve([
  [0, 0.945],
  [0.07, 0.9],
  [0.19, 0.95],
  [0.26, 0.965],
  [0.33, 0.945],
]);

function runningBody(time: number, at: Vec): Body {
  const stepsOf = (side: -1 | 1): Step[] => {
    const offset = side === -1 ? 0 : CYCLE / 2;
    const first = Math.floor((time - offset) / CYCLE) - 1;
    return [0, 1, 2, 3].map((i) => {
      const from = (first + i) * CYCLE + offset;
      return { spot: [-0.05 * side, 0, from * SPEED + 0.21], yaw: 0, from, to: from + CONTACT };
    });
  };
  const swing = Math.cos((2 * Math.PI * (time - CONTACT)) / CYCLE);
  const half = CYCLE / 2;
  const hips = (when: number): Vec => {
    const beat = ((when % half) + half) % half;
    return [0, HIP_BOUNCE(beat), when * SPEED];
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
  const moved = (foot: Foot): Foot => ({ ankle: add(foot.ankle, at), toe: foot.toe });
  return {
    pelvis: add(hips(time), at),
    pelvisYaw: yaw,
    chestYaw: 13 * swing,
    trunk: lean(12, 0, 0),
    feet: [moved(legs[0]!), moved(legs[1]!)],
    knees: [legs[0]!.knee, legs[1]!.knee],
    hands: runningHands(swing, 1),
    elbowsOut: 0.2,
    lookAt: add([0, 0.6, time * SPEED + 5], at),
  };
}

/** From one body to another, with the hands as points on the pitch. */
function blend(from: Body, to: Body, own: { body: number; feet: readonly [number, number] }): Body {
  const hands = buildSkeleton(from).hands;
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
    reach: [mix(hands[0], to.reach![0], own.body), mix(hands[1], to.reach![1], own.body)],
    elbowsOut: turn(from.elbowsOut ?? 0.6, 0.6),
    lookAt: mix(from.lookAt, to.lookAt, own.body),
  };
}

/* The ball. */

const ballWhileDribbled = (time: number): Vec => [
  -0.08,
  BALL_RADIUS,
  time * SPEED + CLOSE + (FAR - CLOSE) * away(time),
];

export function tackledBall(time: number, tackle: Tackle | null): Vec {
  if (!tackle || time <= tackle.contact) return ballWhileDribbled(time);
  const from = ballWhileDribbled(tackle.contact);
  const since = time - tackle.contact;
  const [across, along] = { won: [-8, 4.2], loose: [-2.6, 5.4], foul: [0.2, 3.6], beaten: [0, 0] }[
    tackle.result
  ];
  // Grass slows it down.
  const rolled = (1 - Math.exp(-since * 0.9)) / 0.9;
  const hop = tackle.result === "won" ? Math.max(0, 2.2 * since - 4.9 * since * since) : 0;
  return [from[0] + across! * rolled, from[1] + hop, from[2] + along! * rolled];
}

/* The defender. */

const SLIDE_HEIGHT = curve([
  [0, 0.93],
  [0.1, 0.8],
  [0.22, 0.44],
  [0.32, 0.21],
  [0.42, 0.17],
  [2, 0.17],
]);
/** Leaning back as the leg goes out, then sitting up to see what happened. */
const SLIDE_BACK = curve([
  [0, -12],
  [0.14, 12],
  [0.36, 44],
  [0.6, 48],
  [1.3, 22],
]);
const LEG = 0.8;

export function defenderPose(time: number, tackle: Tackle | null): Skeleton {
  const beside: Vec = [BESIDE, 0, IN_FRONT];
  // Out of step with the forward. Once beaten he runs slower and slower.
  const lost = tackle?.result === "beaten" ? Math.max(0, time - LAST_CALL) : 0;
  const own = time + CYCLE * 0.3 - (0.5 * lost * lost) / (lost + 0.6);
  const running = runningBody(own, add(beside, [0, 0, -CYCLE * 0.3 * SPEED]));
  running.lookAt = ballWhileDribbled(time);
  if (!tackle || time <= tackle.start) return buildSkeleton(running);

  const since = time - tackle.start;
  const begin: Vec = [BESIDE, 0, tackle.start * SPEED + IN_FRONT];
  const boot = ballWhileDribbled(tackle.contact);
  const line = normalise([boot[0] - begin[0], 0, boot[2] - begin[2]]);
  const yaw = (Math.atan2(-line[0], line[2]) * 180) / Math.PI;
  const meets: Vec = [boot[0] - line[0] * LEG, 0, boot[2] - line[2] * LEG];
  const gone = slidingTo(begin, meets, line, since, tackle.result === "foul" ? 8 : 5);
  const [ahead, right] = [facing(yaw), rightOf(yaw)];
  const height = SLIDE_HEIGHT(since);
  const pelvis = add(gone, scale(UP, height));
  const settled = smooth(since, 0.6, 1.3);
  const sliding: Body = {
    pelvis,
    pelvisYaw: yaw + 8,
    chestYaw: yaw - 12,
    trunk: lean(-SLIDE_BACK(since), 26 - 14 * settled, yaw),
    // Down on the right hip, with that leg folded under the other one.
    hipTilt: -20,
    feet: [
      {
        ankle: combine([gone, 1], [ahead, LEG], [right, -0.06], [UP, 0.15 - 0.03 * settled]),
        toe: normalise(combine([UP, 0.85], [ahead, 0.5])),
      },
      {
        ankle: combine([gone, 1], [ahead, 0.3], [right, -0.04], [UP, 0.09]),
        toe: normalise(combine([right, -0.7], [ahead, 0.6])),
      },
    ],
    knees: [combine([UP, 1], [ahead, 0.1]), combine([right, 1], [ahead, 0.5], [UP, 0.15])],
    reach: [
      combine(
        [pelvis, 1],
        [right, -0.55],
        [ahead, 0.12 - 0.05 * settled],
        [UP, 0.6 - 0.2 * settled],
      ),
      combine([gone, 1], [right, 0.42], [ahead, -0.42], [UP, 0.07]),
    ],
    lookAt: tackledBall(time, tackle),
  };
  return buildSkeleton(
    blend(running, sliding, {
      body: smooth(since, 0, 0.3),
      feet: [smooth(since, 0.02, 0.32), smooth(since, 0.06, 0.34)],
    }),
  );
}

/** Starts at running speed, meets the ball at `SLIDE_TIME` and is then slowed by the grass. */
function slidingTo(begin: Vec, meets: Vec, line: Vec, since: number, drag: number): Vec {
  const fast = 4.2;
  if (since >= SLIDE_TIME) {
    return add(meets, scale(line, (fast * (1 - Math.exp(-(since - SLIDE_TIME) * drag))) / drag));
  }
  const t = since / SLIDE_TIME;
  const [t2, t3] = [t * t, t * t * t];
  return combine(
    [begin, 2 * t3 - 3 * t2 + 1],
    [[0, 0, SPEED * SLIDE_TIME], t3 - 2 * t2 + t],
    [meets, 3 * t2 - 2 * t3],
    [line, (t3 - t2) * fast * SLIDE_TIME],
  );
}

/* The forward. */

const FALL_HEIGHT = curve([
  [0, 0.93],
  [0.15, 0.86],
  [0.34, 0.5],
  [0.5, 0.2],
  [0.62, 0.15],
  [2, 0.15],
]);
const FALL_LEAN = curve([
  [0, 12],
  [0.2, 34],
  [0.42, 66],
  [0.58, 82],
  [2, 84],
]);

/** How far to the side the forward goes to miss the defender's body. */
const ASIDE = 0.62;

export function forwardPose(time: number, tackle: Tackle | null): Skeleton {
  const running = runningBody(time, [0, 0, 0]);
  if (!tackle || tackle.result === "beaten") return buildSkeleton(running);
  const since = time - tackle.contact;
  if (tackle.result !== "foul") {
    // He sees the slide coming, steps outside the body and jumps over the leg.
    const t = clamp((since - 0.02) / 0.6, 0, 1);
    const jump: Vec = [-ASIDE * smooth(since, -0.3, 0.35), 0.36 * 4 * t * (1 - t), 0];
    const lifted = (foot: Foot): Foot => ({ ankle: add(foot.ankle, jump), toe: foot.toe });
    return buildSkeleton({
      ...running,
      pelvis: add(running.pelvis, jump),
      feet: [lifted(running.feet[0]), lifted(running.feet[1])],
      lookAt: tackledBall(time, tackle),
    });
  }
  if (since <= 0) return buildSkeleton(running);

  const along = tackle.contact * SPEED + (SPEED * (1 - Math.exp(-since * 1.7))) / 1.7;
  const gone: Vec = [-ASIDE * smooth(since, 0, 0.6), 0, along];
  const pelvis = add(gone, scale(UP, FALL_HEIGHT(since)));
  const trailing = (side: -1 | 1): Foot => ({
    ankle: add(gone, [
      -0.13 * side,
      0.16 + (side === 1 ? 0.12 * (1 - smooth(since, 0.5, 0.9)) : 0),
      -0.74,
    ]),
    toe: normalise([-0.1 * side, -0.5, -0.86]),
  });
  const falling: Body = {
    pelvis,
    pelvisYaw: 0,
    chestYaw: 4,
    trunk: lean(FALL_LEAN(since), 0, 0),
    feet: [trailing(-1), trailing(1)],
    knees: [
      [0.1, -1, 0.3],
      [-0.1, -1, 0.3],
    ],
    reach: [add(gone, [0.34, 0.07, 0.74]), add(gone, [-0.34, 0.07, 0.7])],
    lookAt: add(gone, [0.6, 0.4, 4]),
  };
  const own = smooth(since, 0, 0.42);
  return buildSkeleton(
    blend(running, falling, {
      body: own,
      feet: [smooth(since, 0.05, 0.5), smooth(since, 0, 0.36)],
    }),
  );
}

/** How far they have come, to follow with a camera: it stays with the one who slid. */
export const runSoFar = (time: number, tackle: Tackle | null): number => {
  const contact = tackle?.contact ?? Infinity;
  const since = Math.max(0, time - contact);
  const drag = 3;
  return Math.min(time, contact) * SPEED + (SPEED * (1 - Math.exp(-since * drag))) / drag;
};
