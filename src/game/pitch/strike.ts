import {
  BONES,
  buildSkeleton,
  facing,
  lean,
  place,
  rightOf,
  type Body,
  type Skeleton,
} from "./body";
import { curve } from "./curve";
import { hipJoint, runningHands, runningLeg, type RunningLeg } from "./run";
import { footAt, type Step } from "./steps";
import { add, combine, mix, normalise, radians, scale, smooth, sub, UP, type Vec } from "./vec";

/**
 * A right-footed shot, from standing behind the ball to coming to rest after it.
 * The ball is at the origin and is struck towards +z at time 0.
 *
 * The order of events follows how a real instep kick works: a curved run-up, a long last
 * stride, the standing foot planted beside the ball, the hips turning before the thigh,
 * the thigh before the shin, and the opposite arm balancing it all.
 */

export const STRIKE_START = -2.6;
export const STRIKE_END = 1.2;
export const BALL_RADIUS = 0.115;

/** The run-up reaches the ball at this angle, from the left of it. */
const APPROACH = 32;
/** The run-up is an arc: it starts straighter and turns this many degrees every metre. */
const TURN = 3.4;
/** Where the hips are as the standing foot lands. */
const ARRIVAL = place(-0.4, 0, -0.62);

const headingAt = (before: number): number => APPROACH - TURN * before;

/** A spot on the run-up, `before` metres short of arrival and `side` to the right of the line. */
function onRunUp(before: number, side = 0): Vec {
  const [end, now] = [radians(APPROACH), radians(headingAt(before))];
  const back = 1 / radians(TURN);
  return combine(
    [ARRIVAL, 1],
    [place((Math.cos(end) - Math.cos(now)) * back, 0, (Math.sin(now) - Math.sin(end)) * back), 1],
    [rightOf(headingAt(before)), side],
  );
}

/** How many metres short of arrival the hips are. */
const RUN = curve([
  [-2.45, 5.78],
  [-2.2, 5.68],
  [-1.92, 5.34],
  [-1.55, 4.5],
  [-1.2, 3.42],
  [-0.86, 2.2],
  [-0.54, 1.08],
  [-0.19, 0],
  [0, -0.4],
]);
/** How close to a full run: the first steps are small. */
const EFFORT = curve([
  [-2.35, 0],
  [-1.92, 0.5],
  [-1.5, 0.85],
  [-1.1, 1],
]);

/** A step that lands `ahead` metres in front of the hips. */
const stride = (from: number, to: number, ahead: number, side: number): Step => {
  const before = RUN(from) - ahead;
  return { spot: onRunUp(before, side), yaw: headingAt(before), from, to };
};

/** The standing foot: it stops pushing and starts landing beside the ball in between. */
const PLANT: Step = { spot: place(-0.31, 0, -0.07), yaw: 6, from: -0.19, to: 0.4, lift: 0.27 };
/** The striking foot leaves the grass and the kick begins. */
const RELEASE = -0.345;

const LEFT_RUN: readonly Step[] = [
  { spot: onRunUp(5.86, -0.12), yaw: 4, from: -Infinity, to: -1.9 },
  stride(-1.55, -1.33, 0.19, -0.05),
  stride(-0.86, -0.67, 0.21, -0.05),
  PLANT,
];
const RIGHT_RUN: readonly Step[] = [
  { spot: onRunUp(5.8, 0.12), yaw: 20, from: -Infinity, to: -2.24 },
  stride(-1.92, -1.66, 0.16, 0.06),
  stride(-1.2, -1, 0.21, 0.05),
  stride(-0.54, RELEASE, 0.21, 0.05),
];
/** The steps after the kick. */
const LEFT: readonly Step[] = [
  PLANT,
  { spot: place(-0.13, 0, 1.2), yaw: -4, from: 0.76, to: Infinity, lift: 0.1 },
];
const RIGHT: readonly Step[] = [{ spot: place(0.12, 0, 0.96), yaw: 6, from: 0.52, to: Infinity }];

/** From here the hips follow their own path; the first keys carry the run into it. */
const HANDOVER = -0.42;
const fromRun = (axis: 0 | 2, sign: 1 | -1) =>
  [-0.54, HANDOVER, -0.3].map((time) => [time, sign * onRunUp(RUN(time))[axis]] as const);

/** The hips around the kick: right, forward. */
const HIP_RIGHT = curve([
  ...fromRun(0, -1),
  [-0.19, -0.4],
  [0, -0.27],
  [0.14, -0.23],
  [0.4, -0.08],
  [0.7, 0],
  [1.1, 0.01],
]);
const HIP_FORWARD = curve([
  ...fromRun(2, 1),
  [-0.19, -0.62],
  [0, -0.31],
  [0.14, -0.1],
  [0.4, 0.5],
  [0.62, 0.88],
  [0.9, 1.06],
  [1.2, 1.08],
]);
/** Sinks as each foot takes the weight, highest between two steps. */
const HIP_HEIGHT = curve([
  [STRIKE_START, 0.98],
  [-2.3, 0.945],
  [-1.92, 0.925],
  [-1.83, 0.905],
  [-1.66, 0.945],
  [-1.61, 0.95],
  [-1.55, 0.94],
  [-1.48, 0.905],
  [-1.33, 0.955],
  [-1.27, 0.965],
  [-1.2, 0.945],
  [-1.13, 0.9],
  [-1, 0.955],
  [-0.93, 0.97],
  [-0.86, 0.945],
  [-0.79, 0.895],
  [-0.67, 0.95],
  [-0.6, 0.962],
  [-0.54, 0.935],
  [-0.47, 0.885],
  [-0.345, 0.93],
  [-0.27, 0.92],
  [-0.19, 0.89],
  [-0.12, 0.865],
  [0, 0.89],
  [0.16, 0.94],
  [0.44, 0.92],
  [0.6, 0.875],
  [0.85, 0.94],
  [1.2, 0.975],
]);

/** 1 with the left hand and shoulder furthest forward: as the left foot pushes away. */
const ARM_SWING = curve([
  [-2.35, 0],
  [-1.92, 1],
  [-1.64, -1],
  [-1.31, 1],
  [-0.98, -1],
  [-0.65, 1],
  [-0.36, -0.6],
]);

/** How far the hips and shoulders turn from the line of the run, against each other. */
const HIP_SWING = -6;
const CHEST_SWING = 13;

/** Around the kick, in degrees from the target line. */
const KICK_HIP_YAW = curve([
  [-0.36, 34],
  [-0.2, 50],
  [-0.12, 44],
  [0, 8],
  [0.1, -14],
  [0.22, -22],
  [0.5, -8],
  [0.8, 0],
]);
const KICK_CHEST_YAW = curve([
  [-0.36, 24],
  [-0.2, 12],
  [-0.1, 10],
  [0, 16],
  [0.16, 22],
  [0.45, 8],
  [0.9, 0],
]);
const kicking = (time: number) => smooth(time, -0.5, -0.24);
const turned = (kick: (time: number) => number, swing: number) => (time: number) => {
  const running = headingAt(RUN(time)) + swing * ARM_SWING(time) * EFFORT(time);
  return running + (kick(time) - running) * kicking(time);
};
const HIP_YAW = turned(KICK_HIP_YAW, HIP_SWING);
const CHEST_YAW = turned(KICK_CHEST_YAW, CHEST_SWING);

/** Into the run to pick up speed, then back again to brake and open up for the kick. */
const LEAN_FORWARD = curve([
  [STRIKE_START, 3],
  [-2.15, 14],
  [-1.7, 18],
  [-1.1, 16],
  [-0.6, 14],
  [-0.4, 8],
  [-0.2, -8],
  [-0.08, -8],
  [0, -2],
  [0.12, 9],
  [0.3, 13],
  [0.55, 13],
  [0.95, 4],
]);
const LEAN_RIGHT = curve([
  [-2.2, 0],
  [-1.5, 3],
  [-0.6, 2],
  [-0.2, -10],
  [0, -17],
  [0.12, -14],
  [0.4, -4],
  [0.7, 0],
]);

/** The striking leg: thigh forward of vertical, knee bend, and where the swing points. */
const THIGH = curve([
  [-0.36, -20],
  [-0.21, -34],
  [-0.13, -21],
  [-0.06, 12],
  [0, 30],
  [0.06, 50],
  [0.15, 76],
  [0.23, 80],
  [0.36, 54],
  [0.52, 24],
]);
const KNEE = curve([
  [-0.36, 26],
  [-0.21, 88],
  [-0.12, 108],
  [-0.06, 92],
  [0, 38],
  [0.05, 14],
  [0.12, 10],
  [0.22, 24],
  [0.36, 48],
  [0.52, 26],
]);
const SWING_YAW = curve([
  [-0.33, 32],
  [-0.12, 26],
  [0, 6],
  [0.12, -8],
  [0.25, -13],
  [0.5, 0],
]);
const SWING_OUT = curve([
  [-0.33, 4],
  [-0.12, 20],
  [0, 15],
  [0.12, 8],
  [0.3, 4],
  [0.5, 2],
]);
/** Toes pointed for the strike, relaxed after it. */
const POINT = curve([
  [-0.33, 20],
  [-0.12, 48],
  [0.05, 50],
  [0.22, 28],
  [0.5, 0],
]);

/** Where the ankle has to be for the instep to meet the middle of the ball. */
const CONTACT = place(0.04, 0.15, -0.195);
/** The same for the inside of the foot, as in a pass. */
const INSIDE_CONTACT = place(0, 0.12, -0.19);

function hipsAt(time: number): Vec {
  const height = scale(UP, HIP_HEIGHT(time));
  if (time <= HANDOVER) return add(onRunUp(RUN(time)), height);
  return add(place(HIP_RIGHT(time), 0, HIP_FORWARD(time)), height);
}

const hipTilt = (time: number) => -LEAN_RIGHT(time) * 0.6;

/** `inside` is a pass: a shorter swing, with the foot turned out. */
function swingLeg(time: number, inside: boolean): RunningLeg {
  const yaw = SWING_YAW(time);
  const forward = facing(yaw);
  const out = radians(SWING_OUT(time));
  const down = combine([UP, -Math.cos(out)], [rightOf(yaw), Math.sin(out)]);
  const thigh = radians(THIGH(time) * (inside ? 0.55 : 1));
  const shin = thigh - radians(KNEE(time) * (inside ? 0.6 : 1));
  const across = normalise(
    add(rightOf(HIP_YAW(time)), scale(UP, Math.tan(radians(hipTilt(time))))),
  );
  const hip = combine([hipsAt(time), 1], [across, BONES.hipHalf], [UP, -0.05]);
  const shinDown = combine([down, Math.cos(shin)], [forward, Math.sin(shin)]);
  const ankle = combine(
    [hip, 1],
    [down, BONES.thigh * Math.cos(thigh)],
    [forward, BONES.thigh * Math.sin(thigh)],
    [shinDown, BONES.shin],
  );
  // The foot is square to the shin when relaxed and in line with it when pointed.
  const front = combine([down, -Math.sin(shin)], [forward, Math.cos(shin)]);
  const point = radians(POINT(time) * (inside ? 0.2 : 1));
  const toe = combine([front, Math.cos(point)], [shinDown, Math.sin(point)]);
  const open = inside ? smooth(time, -0.3, -0.08) * (1 - smooth(time, 0.2, 0.45)) : 0;
  return {
    ankle,
    toe: normalise(mix(toe, add(facing(yaw + 72), scale(UP, 0.12)), open)),
    // Which way the knee points: along the thigh, and forward when the leg is straight.
    knee: combine([down, Math.cos(thigh)], [forward, Math.sin(thigh)], [front, 0.3]),
  };
}

const MISS = sub(CONTACT, swingLeg(0, false).ankle);
const INSIDE_MISS = sub(INSIDE_CONTACT, swingLeg(0, true).ankle);

const legInRun = (steps: readonly Step[], side: -1 | 1, time: number): RunningLeg =>
  runningLeg(steps, time, (at) => hipJoint(hipsAt(at), HIP_YAW(at), side), EFFORT);

const LANDED = 0.52;

function strikingFoot(time: number, inside: boolean): RunningLeg {
  if (time <= RELEASE) return legInRun(RIGHT_RUN, 1, time);
  const relaxed = add(facing(HIP_YAW(time)), scale(UP, 0.1));
  if (time >= LANDED) return { ...footAt(RIGHT, time), knee: relaxed };
  const swing = swingLeg(time, inside);
  const guide = smooth(time, -0.17, 0) * (1 - smooth(time, 0, 0.16));
  const ankle = add(swing.ankle, scale(inside ? INSIDE_MISS : MISS, guide));
  const own = smooth(time, RELEASE, -0.2) * (1 - smooth(time, 0.34, LANDED));
  // Before and after the swing the foot leaves, and returns to, its place on the grass.
  const ground =
    time < 0 ? legInRun(RIGHT_RUN, 1, RELEASE) : { ...footAt(RIGHT, LANDED), knee: relaxed };
  return {
    ankle: mix(ground.ankle, ankle, own),
    toe: normalise(mix(ground.toe, swing.toe, own)),
    knee: mix(ground.knee, swing.knee, own),
  };
}

function standingFoot(time: number): RunningLeg {
  if (time <= PLANT.from) return legInRun(LEFT_RUN, -1, time);
  return { ...footAt(LEFT, time), knee: add(facing(HIP_YAW(time) * 0.5 + 6), scale(UP, 0.1)) };
}

/** Hands from the chest (right, up, forward). In the run they swing against the legs. */
function handsAt(time: number): [Vec, Vec] {
  const running = runningHands(ARM_SWING(time), EFFORT(time));
  const kick = smooth(time, -0.52, -0.2);
  const rest = smooth(time, 0.45, 1);
  const settle = (side: -1 | 1): Vec => [0.3 * side, -0.46, 0.1];
  const left: Vec = [LEFT_HAND.right(time), LEFT_HAND.up(time), LEFT_HAND.forward(time)];
  const right: Vec = [RIGHT_HAND.right(time), RIGHT_HAND.up(time), RIGHT_HAND.forward(time)];
  return [
    mix(mix(running[0], left, kick), settle(-1), rest),
    mix(mix(running[1], right, kick), settle(1), rest),
  ];
}

const LEFT_HAND = {
  right: curve([
    [-0.42, -0.36],
    [-0.17, -0.7],
    [-0.06, -0.68],
    [0.04, -0.42],
    [0.16, -0.12],
    [0.4, -0.24],
  ]),
  up: curve([
    [-0.42, -0.2],
    [-0.17, 0.08],
    [0.04, -0.06],
    [0.16, -0.16],
    [0.4, -0.3],
  ]),
  forward: curve([
    [-0.42, 0.05],
    [-0.17, -0.12],
    [-0.04, 0.12],
    [0.05, 0.34],
    [0.16, 0.38],
    [0.4, 0.2],
  ]),
};
const RIGHT_HAND = {
  right: curve([
    [-0.42, 0.34],
    [-0.15, 0.44],
    [0.02, 0.54],
    [0.16, 0.6],
    [0.4, 0.42],
  ]),
  up: curve([
    [-0.42, -0.22],
    [-0.15, -0.26],
    [0.16, -0.16],
    [0.4, -0.3],
  ]),
  forward: curve([
    [-0.42, 0.1],
    [-0.15, 0.24],
    [0.02, -0.08],
    [0.16, -0.26],
    [0.4, -0.02],
  ]),
};

export const strikePose = (time: number): Skeleton => buildSkeleton(strikeBody(time));

/** The same as a body, to join with other movements. `inside` is a pass along the grass. */
export function strikeBody(time: number, inside = false): Body {
  const standing = standingFoot(time);
  const striking = strikingFoot(time, inside);
  // The run leans along its own line; the lean at the ball is measured from the target line.
  const leanYaw = headingAt(RUN(Math.min(time, PLANT.from))) * (1 - smooth(time, -0.4, 0));
  const ball: Vec = [0, BALL_RADIUS, 0];
  const goal: Vec = [0, 1.2, 14];
  return {
    pelvis: hipsAt(time),
    pelvisYaw: HIP_YAW(time),
    chestYaw: CHEST_YAW(time),
    trunk: lean(LEAN_FORWARD(time), LEAN_RIGHT(time), leanYaw),
    hipTilt: hipTilt(time),
    feet: [standing, striking],
    knees: [standing.knee, striking.knee],
    hands: handsAt(time),
    elbowsOut: 0.2 + 0.4 * smooth(time, -0.5, -0.2),
    lookAt: mix(ball, goal, smooth(time, 0.08, 0.45)),
  };
}

/** Used by tests: the times each foot is on the grass. */
export const STRIKE_STEPS = { left: [...LEFT_RUN, LEFT[1]!], right: [...RIGHT_RUN, ...RIGHT] };
