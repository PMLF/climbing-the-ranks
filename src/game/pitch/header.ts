import type { Rng } from "../rng";
import { takeShot, type Aim, type Chance } from "./aim";
import type { Flight } from "./ball";
import {
  buildSkeleton,
  lean,
  plantedFoot,
  type Body,
  type Foot,
  type Pair,
  type Skeleton,
} from "./body";
import { curve } from "./curve";
import { blend, CYCLE, runningBody, SPEED } from "./jog";
import { BALL_RADIUS } from "./strike";
import { add, clamp, join, mix, normalise, smooth, type Vec } from "./vec";

/**
 * Heading a cross at goal. Time 0 is when the ball gets to the place where it can be met;
 * the player runs onto it, chooses where to head it and when to jump. The movement is worked
 * out running towards +z, with the ball met above the origin.
 */

/** The height the ball is met at: a good jump, for these players. */
export const MEET_HEIGHT = 2.33;
/** From choosing to jump to leaving the grass, and from there to the top of the jump. */
const GATHER = 0.24;
const RISE = 0.34;
/** Jumping now gets the head to the ball at the top of the jump. */
export const BEST = -(GATHER + RISE);
/** After this it is too late to get off the ground. */
export const LAST_JUMP = -0.2;
/** Outside the window by up to this much, the ball is met but not cleanly. */
const NEARLY = 0.12;

export interface Leap {
  aim: Aim;
  at: number;
}

export interface Header {
  /** When the jump was chosen, or null for never. */
  at: number | null;
  met: "cleanly" | "badly" | "missed";
  /** Where the ball goes from the head. Null when it was missed. */
  flight: Flight | null;
}

export const headerFrom = (right: number, out: number, unsteady: number): Chance => ({
  spot: [right, MEET_HEIGHT, out],
  unsteady,
  speed: 13,
});

/** `window` is how many seconds are good enough for a clean header. */
export function decideHeader(leap: Leap | null, window: number, chance: Chance, rng: Rng): Header {
  if (!leap || leap.at > LAST_JUMP) return { at: null, met: "missed", flight: null };
  const late = Math.abs(leap.at - BEST) - window / 2;
  if (late > NEARLY) return { at: leap.at, met: "missed", flight: null };
  if (late <= 0) return { at: leap.at, met: "cleanly", flight: takeShot(leap.aim, rng, chance) };
  const poor = { ...chance, unsteady: chance.unsteady * 1.5, speed: 9.5 };
  return { at: leap.at, met: "badly", flight: takeShot(leap.aim, rng, poor) };
}

/** How good a jump now would be: 1 is a clean header. */
export function leapTiming(time: number, window: number): number {
  const off = Math.abs(time - BEST);
  return off <= window / 2 ? 1 : clamp(1 - (off - window / 2) / 0.8, 0, 0.99);
}

/* The ball, on its way in. World coordinates, like a shot. */

export const CROSS_TIME = 1.4;
const GRAVITY = -9.81;
/** Where it is crossed from: out on the wing, near the goal line. `side` is 1 for the right. */
export const crossedFrom = ({ spot }: Chance, side: 1 | -1 = 1): Vec => [
  spot[0] + side * 20,
  BALL_RADIUS,
  Math.max(2, spot[2] - 3.5),
];

export function crossAt(time: number, chance: Chance, side: 1 | -1 = 1): Vec {
  const from = crossedFrom(chance, side);
  const { spot } = chance;
  const flown = Math.max(0, time + CROSS_TIME);
  const up = (spot[1] - from[1]) / CROSS_TIME - (GRAVITY * CROSS_TIME) / 2;
  const lands = (-2 * up) / GRAVITY;
  const past = Math.max(0, flown - lands);
  // Nobody met it: it bounces once and runs on, slower and slower.
  const along = Math.min(flown, lands) + 0.6 * ((1 - Math.exp(-past * 0.8)) / 0.8);
  const bounce = Math.max(0, up * 0.45 * past + (GRAVITY * past * past) / 2);
  const height = past > 0 ? bounce : up * flown + (GRAVITY * flown * flown) / 2;
  const at = mix(from, spot, along / CROSS_TIME);
  return [at[0], BALL_RADIUS + Math.max(0, height), at[2]];
}

/* The player. */

/** The foot that pushes off lands this long before it leaves the grass. */
const PUSH = 0.11;
/** Where the hips are when the head meets the ball, and how fast they get there. */
const HIPS_BEHIND = -0.29;
const DRIFT = 3;
const LIFT = 3.3;
const LEAVES_AT = 0.97;
const LANDS_AT = 0.92;
/** How long the body is in the air. */
const AIR = (LIFT + Math.sqrt(LIFT * LIFT + 2 * -GRAVITY * (LEAVES_AT - LANDS_AT))) / -GRAVITY;

/** The run as if nobody jumped: the time of the left foot's landing is 0 on the gait's clock. */
const FIRST_STEP = -RISE - PUSH;
const START = HIPS_BEHIND - DRIFT * RISE + SPEED * RISE;
const running = (time: number): Body =>
  runningBody(time - FIRST_STEP, [0, 0, START + SPEED * FIRST_STEP]);

interface Plan {
  leaves: number;
  /** Which foot pushes off: 0 is the left. */
  push: 0 | 1;
  /** The moment of the steady run that the jump starts from. */
  stride: number;
  drift: number;
  /** From leaving the grass to throwing the head at the ball. */
  snap: number;
}

/** Fits the last steps to the jump, stretching or shortening them as a player would. */
function plan(at: number): Plan {
  const leaves = at + GATHER;
  const step = Math.round((leaves + RISE) / (CYCLE / 2));
  const stride = -RISE + step * (CYCLE / 2);
  const hips = START + SPEED * stride;
  return {
    leaves,
    push: step % 2 === 0 ? 0 : 1,
    stride,
    drift: clamp((HIPS_BEHIND - hips) / Math.max(0.12, -leaves), 1.4, 5.4),
    snap: clamp(-leaves, 0.2, 0.46),
  };
}

const DIP = 0.16;

function hipHeight(since: number, before: number): number {
  if (since < -DIP) return before;
  if (since < 0) return join(since + DIP, DIP, before, 0, LEAVES_AT, LIFT);
  if (since < AIR) return LEAVES_AT + LIFT * since + (GRAVITY * since * since) / 2;
  const down = since - AIR;
  const fall = LIFT + GRAVITY * AIR;
  if (down < 0.17) return join(down, 0.17, LANDS_AT, fall, 0.75, 0);
  return 0.75 + 0.17 * smooth(down, 0.17, 0.62);
}

/** Hands from the chest (right, up, forward) for the right one. The left one mirrors it. */
const HANDS = {
  back: [0.3, -0.42, -0.22],
  up: [0.42, 0.1, 0.36],
  wide: [0.52, 0.02, 0.2],
  pulled: [0.46, -0.16, -0.12],
  landing: [0.5, -0.12, 0.2],
  loose: [0.29, -0.4, 0.1],
} satisfies Record<string, Vec>;

function swungHands(since: number, snap: number): Pair<Vec> {
  let hand = mix(HANDS.back, HANDS.up, smooth(since, -0.12, 0.1));
  hand = mix(hand, HANDS.wide, smooth(since, 0.08, snap - 0.06));
  hand = mix(hand, HANDS.pulled, smooth(since, snap - 0.1, snap + 0.08));
  hand = mix(hand, HANDS.landing, smooth(since, snap + 0.08, AIR));
  hand = mix(hand, HANDS.loose, smooth(since, AIR + 0.15, AIR + 0.75));
  return [[-hand[0], hand[1], hand[2]], hand];
}

/** Where the hands go instead, for a goalkeeper: given the chest, once in the air. */
export type Hands = (time: number, chest: Vec) => Pair<Vec>;

export function headerPose(
  time: number,
  header: Header | null,
  ball: Vec,
  hands?: Hands,
): Skeleton {
  const body = headerBody(time, header, ball);
  if (!hands || !header || header.at === null) return buildSkeleton(body);
  const own = smooth(time, header.at + GATHER - 0.08, Math.min(-0.04, header.at + GATHER + 0.26));
  const now = buildSkeleton(body);
  const wanted = hands(time, now.chest);
  // A keeper goes up tall, without throwing the head at it.
  return buildSkeleton({
    ...body,
    reach: [mix(now.hands[0], wanted[0], own), mix(now.hands[1], wanted[1], own)],
  });
}

function headerBody(time: number, header: Header | null, ball: Vec): Body {
  const at = header?.at ?? Infinity;
  if (time <= at) {
    // The ball went over, so there is no reason to go on running.
    const over = header ? Math.max(0, time) : 0;
    const body = running(time - (0.6 * over * over) / (over + 0.5));
    return { ...body, lookAt: ball };
  }

  const { leaves, push, stride, drift, snap } = plan(at);
  const since = time - leaves;
  const own = Math.min(since, 0) + GATHER;
  const run = running(join(own, GATHER, at, 1, stride, drift / SPEED));
  const left = running(stride);
  const landing = left.pelvis[2] + drift * AIR;
  const slowed = 9;
  const beyond = Math.max(0, since - AIR);
  const z =
    since <= 0
      ? run.pelvis[2]
      : left.pelvis[2] +
        drift * Math.min(since, AIR) +
        (drift * (1 - Math.exp(-beyond * slowed))) / slowed;
  const height = hipHeight(since, run.pelvis[1] - 0.1 * smooth(own, 0, GATHER - DIP));
  const pelvis: Vec = [0, height, z];

  // Bent like a bow on the way up, then the whole trunk goes through the ball.
  const bow = curve([
    [-GATHER, 12],
    [0, -2],
    // Less time in the air leaves less time to bend back.
    [snap - 0.1, -21 * Math.min(1, snap / RISE)],
    [snap, 9],
    [snap + 0.1, 30],
    [Math.max(AIR, snap + 0.2), 17],
    [AIR + 0.17, 24],
    [AIR + 0.8, 5],
  ]);
  const flying = (side: -1 | 1): Foot => {
    const pushes = (side === -1 ? 0 : 1) === push;
    const drive: Vec = pushes ? [0.1, -0.8, -0.24] : [0.1, -0.5, 0.12];
    let ankle = mix(drive, [0.13, -0.6, -0.42], smooth(since, 0.02, snap - 0.05));
    ankle = mix(ankle, [0.14, -0.74, pushes ? 0.08 : 0.2], smooth(since, snap - 0.08, snap + 0.1));
    const down = smooth(since, snap - 0.05, AIR);
    return {
      ankle: add(pelvis, [-side * ankle[0], ankle[1], ankle[2]]),
      toe: normalise(mix([0, -0.85, 0.35], [0, -0.25, 1], down)),
    };
  };
  const landed = (side: -1 | 1): Foot => {
    const ahead = (side === -1 ? 0 : 1) === push ? 0.06 : 0.3;
    return plantedFoot([-side * 0.15, 0, landing + ahead], side * 10, 0);
  };
  const touchdown = smooth(since, snap + 0.02, AIR);
  const foot = (side: -1 | 1): Foot => {
    const [air, ground] = [flying(side), landed(side)];
    return {
      ankle: mix(air.ankle, ground.ankle, touchdown),
      toe: normalise(mix(air.toe, ground.toe, touchdown)),
    };
  };
  const jumping: Body = {
    pelvis,
    pelvisYaw: 0,
    chestYaw: 0,
    trunk: lean(bow(since), 0, 0),
    feet: [foot(-1), foot(1)],
    knees: [
      [0.12, 0.15, 1],
      [-0.12, 0.15, 1],
    ],
    hands: swungHands(since, snap),
    lookAt: ball,
  };
  const leaving = (index: 0 | 1) =>
    index === push ? smooth(since, 0, 0.16) : smooth(since, -0.14, 0.12);
  return {
    ...blend(since <= 0 ? run : left, jumping, {
      body: smooth(own, 0, GATHER),
      feet: [leaving(0), leaving(1)],
    }),
    lookAt: ball,
  };
}

/** How far short of the ball's place the player is, to follow with a camera. */
export function hipsAt(time: number, header: Header | null): number {
  return headerPose(time, header, [0, MEET_HEIGHT, 3]).pelvis[2];
}
