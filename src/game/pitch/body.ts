import {
  add,
  bend,
  combine,
  cross,
  dot,
  mix,
  normalise,
  radians,
  scale,
  sub,
  UP,
  type Vec,
} from "./vec";

/**
 * A footballer's body as joints. A movement says where the hips, trunk, feet and hands
 * go; this works out everything between them with bones that never change length.
 */

export const BONES = {
  thigh: 0.43,
  shin: 0.43,
  trunk: 0.47,
  upperArm: 0.29,
  foreArm: 0.27,
  hipHalf: 0.105,
  shoulderHalf: 0.225,
} as const;

/** Height of the ankle above the ground when the foot is flat. */
export const ANKLE = 0.085;

/** [left, right] */
export type Pair<T> = readonly [T, T];

export interface Skeleton {
  pelvis: Vec;
  chest: Vec;
  neck: Vec;
  head: Vec;
  /** Unit directions: which way things point. */
  up: Vec;
  hipRight: Vec;
  chestRight: Vec;
  look: Vec;
  hips: Pair<Vec>;
  knees: Pair<Vec>;
  ankles: Pair<Vec>;
  toes: Pair<Vec>;
  shoulders: Pair<Vec>;
  elbows: Pair<Vec>;
  hands: Pair<Vec>;
}

export interface Foot {
  ankle: Vec;
  /** Direction from the ankle to the toes. */
  toe: Vec;
}

export interface Body {
  pelvis: Vec;
  /** Degrees to the right of straight ahead. */
  pelvisYaw: number;
  chestYaw: number;
  /** Direction from the pelvis to the chest. */
  trunk: Vec;
  /** How far the right hip is above the left, in degrees. */
  hipTilt?: number;
  feet: Pair<Foot>;
  /** Where the knees point. */
  knees: Pair<Vec>;
  /** Hands from the chest: right, up, forward. */
  hands?: Pair<Vec>;
  /** Hands as points on the pitch, instead of `hands`. */
  reach?: Pair<Vec>;
  /** How far the elbows stick out: about 0.2 when running, 0.6 (the default) for balance. */
  elbowsOut?: number;
  lookAt: Vec;
}

/** A point given as right, up and forward for someone facing straight ahead (+z). */
export const place = (right: number, up: number, forward: number): Vec => [-right, up, forward];
export const facing = (yaw: number): Vec =>
  place(Math.sin(radians(yaw)), 0, Math.cos(radians(yaw)));
export const rightOf = (yaw: number): Vec =>
  place(Math.cos(radians(yaw)), 0, -Math.sin(radians(yaw)));

/** Leaning forward and to the right, in degrees, for someone facing `yaw`. */
export function lean(forward: number, right: number, yaw: number): Vec {
  return normalise(
    combine(
      [UP, 1],
      [facing(yaw), Math.tan(radians(forward))],
      [rightOf(yaw), Math.tan(radians(right))],
    ),
  );
}

const both = <T, R>(pair: Pair<T>, make: (value: T, side: -1 | 1, index: 0 | 1) => R): Pair<R> => [
  make(pair[0], -1, 0),
  make(pair[1], 1, 1),
];

/**
 * A level direction, carried along as somebody tips over from upright. Lying on his side a man
 * still faces the way he did: only taking the trunk out of it would leave nothing to go by.
 */
function tipped(level: Vec, up: Vec): Vec {
  const turned = dot(level, up) / (1 + up[1]);
  return normalise(sub(level, scale(add(up, UP), turned)));
}

/** As far as a neck turns from where the chest faces. */
const NECK = radians(75);

/** The nearest direction to `look` that a neck can reach. */
function withinReach(look: Vec, front: Vec): Vec {
  const along = dot(look, front);
  if (along >= Math.cos(NECK)) return look;
  const aside = normalise(combine([look, 1], [front, -along]));
  return combine([front, Math.cos(NECK)], [aside, Math.sin(NECK)]);
}

export function buildSkeleton(body: Body): Skeleton {
  const up = normalise(body.trunk);
  const hipRight = normalise(
    add(rightOf(body.pelvisYaw), scale(UP, Math.tan(radians(body.hipTilt ?? 0)))),
  );
  // Shoulders stay square to the trunk however it leans.
  const chestRight = tipped(rightOf(body.chestYaw), up);
  const chestForward = cross(up, chestRight);

  const chest = add(body.pelvis, scale(up, BONES.trunk));
  const neck = add(chest, scale(up, 0.17));
  const legs = both(body.feet, (foot, side, index) => {
    const hip = combine([body.pelvis, 1], [hipRight, BONES.hipHalf * side], [UP, -0.05]);
    const leg = bend(hip, foot.ankle, BONES.thigh, BONES.shin, body.knees[index]);
    return { hip, knee: leg.joint, ankle: leg.end };
  });
  const arms = both(body.reach ?? body.hands!, (hand, side) => {
    const shoulder = add(chest, scale(chestRight, BONES.shoulderHalf * side));
    const target = body.reach
      ? hand
      : combine([chest, 1], [chestRight, hand[0]], [up, hand[1]], [chestForward, hand[2]]);
    const hint = combine(
      [up, -0.7],
      [chestRight, (body.elbowsOut ?? 0.6) * side],
      [chestForward, -0.8],
    );
    const arm = bend(shoulder, target, BONES.upperArm, BONES.foreArm, hint);
    return { shoulder, elbow: arm.joint, hand: arm.end };
  });
  // The neck only turns so far: the look is drawn part of the way back to the chest.
  const head = combine([neck, 1], [mix(up, UP, 0.5), 0.13]);
  const look = withinReach(
    normalise(combine([normalise(sub(body.lookAt, head)), 1], [chestForward, 0.45], [UP, 0.12])),
    chestForward,
  );

  return {
    pelvis: body.pelvis,
    chest,
    neck,
    head,
    up,
    hipRight,
    chestRight,
    look,
    hips: [legs[0].hip, legs[1].hip],
    knees: [legs[0].knee, legs[1].knee],
    ankles: [legs[0].ankle, legs[1].ankle],
    toes: [body.feet[0].toe, body.feet[1].toe],
    shoulders: [arms[0].shoulder, arms[1].shoulder],
    elbows: [arms[0].elbow, arms[1].elbow],
    hands: [arms[0].hand, arms[1].hand],
  };
}

/** The same movement the other way round: left for right. */
export function mirrored(skeleton: Skeleton): Skeleton {
  const flip = ([x, y, z]: Vec): Vec => [-x, y, z];
  const swap = ([left, right]: Pair<Vec>): Pair<Vec> => [flip(right), flip(left)];
  const { hips, knees, ankles, toes, shoulders, elbows, hands } = skeleton;
  return {
    pelvis: flip(skeleton.pelvis),
    chest: flip(skeleton.chest),
    neck: flip(skeleton.neck),
    head: flip(skeleton.head),
    up: flip(skeleton.up),
    hipRight: scale(flip(skeleton.hipRight), -1),
    chestRight: scale(flip(skeleton.chestRight), -1),
    look: flip(skeleton.look),
    hips: swap(hips),
    knees: swap(knees),
    ankles: swap(ankles),
    toes: swap(toes),
    shoulders: swap(shoulders),
    elbows: swap(elbows),
    hands: swap(hands),
  };
}

const HEEL = 0.05;
const BALL_OF_FOOT = 0.12;

/**
 * A foot on the ground at `spot`, facing `yaw`. Tilted up it rolls over the ball of the
 * foot, tilted down it rests on the heel, so the part that touches the grass never slides.
 */
export function plantedFoot(spot: Vec, yaw: number, tilt: number): Foot {
  const forward = facing(yaw);
  const angle = radians(tilt);
  const pivot = tilt >= 0 ? BALL_OF_FOOT : -HEEL;
  // The ankle turns about the pivot; `back` is how far behind it the ankle sits.
  const back = pivot;
  const ahead = pivot - back * Math.cos(angle) + ANKLE * Math.sin(angle);
  const height = back * Math.sin(angle) + ANKLE * Math.cos(angle);
  return {
    ankle: combine([spot, 1], [forward, ahead], [UP, height]),
    toe: footDirection(yaw, tilt),
  };
}

/** Which way the toes point: level at 0, down when the heel is raised. */
export function footDirection(yaw: number, tilt: number): Vec {
  return combine([facing(yaw), Math.cos(radians(tilt))], [UP, -Math.sin(radians(tilt))]);
}
