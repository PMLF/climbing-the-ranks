import {
  buildSkeleton,
  footDirection,
  lean,
  plantedFoot,
  type Foot,
  type Pair,
  type Skeleton,
} from "./body";
import { add, mix, smooth, sub, type Vec } from "./vec";

/**
 * Lifting what was won. Metres and seconds, facing +z; heights are from what they stand on.
 * The prize is where its underside is, and whoever has it holds it at both sides.
 */

/** From the middle of the prize to each hand, and how far up it they are. */
const GRIP = 0.13;
const HELD_AT = 0.07;

/** Where the captain and the player stand when it is the captain's to lift first. */
export const APART = 0.46;

/** Low enough to see the face over it. */
const CHEST: Vec = [0, 0.86, 0.36];
const HIGH: Vec = [0, 1.96, 0.1];

/** Up goes the prize: a little dip first, as with anything heavy. */
const raised = (time: number, from: number): number => smooth(time, from, from + 0.75);
const dip = (time: number, from: number): number =>
  0.13 * smooth(time, from - 0.35, from) * (1 - smooth(time, from, from + 0.4));

/** When each part of it happens. */
export const LIFT = 1.3;
const LOWER = 3.5;
const PASS = 4.3;
const AGAIN = 5.4;
/** Everything has been seen by now, and it goes on like this. */
export const LIFTED = 6.6;

export type Lifter = "player" | "captain";

/** Who has the prize in his hands. For a moment on its way over, both. */
export function holds(who: Lifter, time: number, leads: boolean): boolean {
  if (leads) return who === "player";
  return who === "captain" ? time < PASS + 0.55 : time > PASS;
}

const spotOf = (who: Lifter, leads: boolean): Vec =>
  leads ? [0, 0, 0] : [who === "player" ? APART : -APART, 0, 0];

/** The trophy, from the captain's hands to the player's. */
export function trophyAt(time: number, leads: boolean): Vec {
  const lift = (who: Lifter, up: number, low: number): Vec =>
    add(add(spotOf(who, leads), mix(CHEST, HIGH, up)), [0, -low, 0]);
  if (leads) return lift("player", raised(time, LIFT), dip(time, LIFT));
  const first = raised(time, LIFT) * (1 - smooth(time, LOWER, LOWER + 0.7));
  const captain = lift("captain", first, dip(time, LIFT));
  const player = lift("player", raised(time, AGAIN), dip(time, AGAIN));
  const over = smooth(time, PASS, PASS + 0.8);
  // A little higher on the way, where the arms of both reach.
  return add(mix(captain, player, over), [0, 0.26 * Math.sin(Math.PI * over), 0]);
}

/** When the player has it over his head. */
export const playerLifts = (leads: boolean): number => (leads ? LIFT : AGAIN);

/** A prize of his own waits on a stand in front of him. */
export const STAND: Vec = [0, 0.98, 0.44];
const REACHED = 0.95;

export function ownPrizeAt(time: number): Vec {
  const taken = smooth(time, REACHED, LIFT + 0.1);
  const held = mix(STAND, add(CHEST, [0, 0.1, 0.02]), taken);
  const up = raised(time, LIFT + 0.15) * (1 - smooth(time, 4.4, 5.3));
  // Back down to be looked at, and shown to everybody.
  return mix(held, HIGH, up);
}

interface Stance {
  /** How far off the ground, and how far the knees give. */
  height?: number;
  crouch?: number;
  lean?: number;
  hands: { reach: Pair<Vec> } | { hands: Pair<Vec> };
  lookAt: Vec;
}

function stance({ height = 0, crouch = 0, lean: forward = 2, hands, lookAt }: Stance): Skeleton {
  const foot = (side: -1 | 1): Foot => {
    const standing = plantedFoot([-side * 0.13, 0, 0.02], side * 10, 0);
    if (height === 0) return standing;
    const hang = Math.min(35, height * 160);
    return {
      ankle: add(standing.ankle, [0, height, -0.04]),
      toe: footDirection(side * 10, hang),
    };
  };
  return buildSkeleton({
    pelvis: [0, 0.93 - crouch + height, -crouch * 0.35],
    pelvisYaw: 0,
    chestYaw: 0,
    trunk: lean(forward + crouch * 70, 0, 0),
    feet: [foot(-1), foot(1)],
    knees: [
      [0.18, 0, 1],
      [-0.18, 0, 1],
    ],
    ...hands,
    elbowsOut: 0.7,
    lookAt,
  });
}

const HANGING: Pair<Vec> = [
  [-0.28, -0.44, 0.1],
  [0.28, -0.44, 0.1],
];

/** Holding the prize, wherever it is. Both points are in his own coordinates. */
function holding(prize: Vec): Skeleton {
  const low = Math.max(0, CHEST[1] - prize[1]);
  const forward = Math.max(0, prize[2] - CHEST[2] - 0.02);
  return stance({
    crouch: low * 0.6,
    lean: 2 + forward * 130 - smooth(prize[1], 1.4, 1.9) * 5,
    hands: {
      reach: [add(prize, [GRIP, HELD_AT, 0]), add(prize, [-GRIP, HELD_AT, 0])],
    },
    // At what he has, and then at the people he is showing it to.
    lookAt: mix(add(prize, [0, 0.25, 0.3]), [0, 1.95, 5], smooth(prize[1], 1.1, 1.8)),
  });
}

/** One of the two who lift the trophy. */
export function lifterPose(who: Lifter, time: number, leads: boolean): Skeleton {
  const prize = trophyAt(time, leads);
  const own = sub(prize, spotOf(who, leads));
  if (holds(who, time, leads)) return holding(own);
  // Next to it: waiting for his turn, or glad for the other.
  return cheeringPose(time, who === "player" ? 0.2 : 0.7, {
    since: time - LIFT,
    lookAt: own,
    jumps: 0.35,
  });
}

/** With a prize of his own: he reaches for it, lifts it, and shows it. */
export function winnerPose(time: number): Skeleton {
  const prize = ownPrizeAt(time);
  const reach = smooth(time, 0.35, REACHED);
  if (reach >= 1) return holding(prize);
  const hand = (side: -1 | 1): Vec =>
    mix([-side * 0.3, 0.88, 0.1], add(prize, [-side * GRIP, HELD_AT, 0]), reach);
  return stance({
    lean: 2 + reach * 10,
    hands: { reach: [hand(-1), hand(1)] },
    lookAt: mix([0, 1.7, 6], prize, reach),
  });
}

/** One jump after another, `phase` of the way through the first. */
const JUMP = 0.66;
export function bounce(time: number, phase: number): { height: number; crouch: number } {
  const part = (((time / JUMP + phase) % 1) + 1) % 1;
  const air = 0.62;
  if (part < air) return { height: 4 * (part / air) * (1 - part / air), crouch: 0 };
  return { height: 0, crouch: Math.sin((Math.PI * (part - air)) / (1 - air)) };
}

/** A team-mate: he waits for it with his arms down, and then jumps with them in the air. */
export function cheeringPose(
  time: number,
  phase: number,
  {
    since,
    lookAt = [0, 1.9, 5],
    jumps = 1,
  }: { since: number; lookAt?: Vec; /** How high, from 0 to 1. */ jumps?: number },
): Skeleton {
  const joy = smooth(since, phase * 0.25, 0.35 + phase * 0.25);
  const { height, crouch } = bounce(time, phase);
  const pump = 0.07 * Math.sin(time * 9 + phase * 20);
  const up: Pair<Vec> = [
    [-0.36, 0.44 + pump, 0.14],
    [0.36, 0.44 - pump, 0.14],
  ];
  return stance({
    height: height * 0.26 * joy * jumps,
    crouch: crouch * 0.12 * joy * jumps,
    hands: { hands: [mix(HANGING[0], up[0], joy), mix(HANGING[1], up[1], joy)] },
    lookAt,
  });
}

/** Holding a scarf tight over his head, as on the day a club goes up. */
export function scarfPose(time: number): Skeleton {
  const { height, crouch } = bounce(time, 0);
  const joy = smooth(time, 0.3, 0.9);
  const hand = (side: -1 | 1): Vec => mix([side * 0.34, -0.3, 0.3], [side * 0.42, 0.56, 0.1], joy);
  return stance({
    height: height * 0.2 * joy,
    crouch: crouch * 0.1 * joy,
    hands: { hands: [hand(-1), hand(1)] },
    lookAt: [0, 2, 5],
  });
}
