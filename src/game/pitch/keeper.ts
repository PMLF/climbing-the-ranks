import { canSave, CATCH_DEPTH, CATCH_WIDTH, keeperReach } from "./ball";
import { buildSkeleton, plantedFoot, type Foot, type Skeleton } from "./body";
import { curve } from "./curve";
import { add, clamp, combine, mix, normalise, scale, smooth, UP, type Vec } from "./vec";

/**
 * A goalkeeper facing +z on the goal line. The save starts with a small hop as the ball is
 * struck, then a step towards it, a push from that leg, a stretch and a fall on the side.
 */

export interface Save {
  /** Where the ball crosses the line. */
  crossing: Vec;
  arrival: number;
  /** How good he is, from -1 to 1. */
  keeper?: number;
  /** Set when someone chose the dive: when it starts, when he is at full stretch and where. */
  dive?: { start: number; full: number; hands: Vec };
}

/** The keeper reads the shot for this long before moving. */
const REACTION = 0.16;

/** How far from the ball the hands are when the keeper is beaten. */
const FALL_SHORT = 0.5;

/** From the hips to the hands, with the arms stretched past the head. */
const REACH = 0.97;
/** Hips no higher than this while the feet are on the ground. */
const TALL = 0.97;

const breathe = (time: number) => Math.sin(time * 5) * 0.012;

/** `clock` keeps the breathing going when `time` starts again for a new shot. */
export function keeperPose(time: number, save: Save | null, clock = time): Skeleton {
  const ready = 0.8 + breathe(clock);
  if (!save) return stance(ready, 0);

  const hands = save.dive ? handsOf(save.dive.hands) : bestHands(save);
  const side = hands[0] < 0 ? -1 : 1;
  const start = save.dive?.start ?? Math.min(REACTION, save.arrival * 0.4);
  const span = Math.max(QUICKEST, (save.dive?.full ?? save.arrival) - start);
  /** 0 when the keeper starts to move, 1 at full stretch. */
  const t = (time - start) / span;
  const hop = Math.sin(Math.PI * clamp((time + 0.12) / 0.26, 0, 1)) * 0.05;
  if (t <= 0) return stance(ready, hop);

  const dive = smooth(Math.abs(hands[0]), CATCH_WIDTH, CATCH_WIDTH + 0.6);
  return dive < 0.02 ? standing(t, hands, ready) : diving(t, hands, side, dive, ready, span);
}

const handsOf = ([x, y]: Vec): Vec => [x, clamp(y, 0.25, 2.35), CATCH_DEPTH];

/** A ball out of reach is still dived for, but the hands clearly fall short of it. */
function bestHands({ crossing, arrival, keeper }: Save): Vec {
  const short = canSave(crossing, arrival, keeper) ? 0 : FALL_SHORT;
  const wide = Math.abs(crossing[0]);
  const reach = Math.max(0, Math.min(wide - short, keeperReach(arrival, keeper) - short / 2));
  return handsOf([(crossing[0] < 0 ? -1 : 1) * reach, crossing[1] - short / 2, 0]);
}

/** A body cannot get across the goal in less time than this, however late it sets off. */
export const QUICKEST = 0.31;

const HOME: readonly [Vec, Vec] = [
  [0.3, 0, 0],
  [-0.3, 0, 0],
];
const READY_HANDS: readonly [Vec, Vec] = [
  [0.52, 0.98, 0.36],
  [-0.52, 0.98, 0.36],
];
const KNEES: readonly [Vec, Vec] = [
  [0.35, 0.1, 1],
  [-0.35, 0.1, 1],
];
const mix1 = (a: number, b: number, t: number) => a + (b - a) * t;
const forward = (lean: number): Vec => normalise([0, 1, lean]);

function stance(height: number, hop: number): Skeleton {
  const lift = scale(UP, Math.max(0, hop));
  const foot = (index: 0 | 1): Foot => {
    const planted = plantedFoot(HOME[index], index === 0 ? -12 : 12, 6);
    return { ankle: add(planted.ankle, lift), toe: planted.toe };
  };
  return buildSkeleton({
    pelvis: [0, height + hop * 0.6, -0.1],
    pelvisYaw: 0,
    chestYaw: 0,
    trunk: forward(0.42),
    feet: [foot(0), foot(1)],
    knees: KNEES,
    reach: [add(READY_HANDS[0], lift), add(READY_HANDS[1], lift)],
    lookAt: [0, 0.6, 14],
  });
}

/** Close enough to stay on his feet: shift, set and take it in front of the body. */
function standing(t: number, hands: Vec, ready: number): Skeleton {
  const move = smooth(t, 0, 0.95);
  const low = hands[1] < 0.7 ? 1 : 0;
  const shift = hands[0] * 0.75 * move;
  // A high ball is taken with a jump, which comes down again after the catch.
  const needed = Math.max(ready + 0.12 - 0.34 * low, hands[1] - REACH);
  const jump = Math.max(0, needed - TALL) * smooth(t, 0.45, 1) * (1 - smooth(t, 1.05, 1.7));
  const pelvis: Vec = [shift, mix1(ready, Math.min(needed, TALL), move) + jump, -0.1];
  const drop = Math.max(0, needed - TALL) * smooth(t, 1.05, 1.7);
  const caught: Vec = [hands[0], hands[1] - drop * 2.2, hands[2]];
  const feet = HOME.map((spot, index) => {
    const planted = plantedFoot(
      add(spot, [hands[0] * 0.6 * smooth(t, 0.05, 0.6), 0, 0]),
      index === 0 ? -12 : 12,
      6,
    );
    const lift = Math.sin(Math.PI * clamp((t - 0.05) / 0.55, 0, 1)) * 0.05 * Math.abs(hands[0]);
    return { ankle: add(planted.ankle, scale(UP, lift + jump)), toe: planted.toe };
  });
  const apart = (index: 0 | 1): Vec => add(caught, [index === 0 ? 0.1 : -0.1, 0, 0]);
  return buildSkeleton({
    pelvis,
    pelvisYaw: 0,
    chestYaw: 0,
    trunk: forward(0.42 + 0.5 * low * move - 0.25 * (1 - low) * move),
    feet: [feet[0]!, feet[1]!],
    knees: KNEES,
    reach: [
      mix(READY_HANDS[0], apart(0), smooth(t, 0.15, 1)),
      mix(READY_HANDS[1], apart(1), smooth(t, 0.15, 1)),
    ],
    lookAt: [hands[0], hands[1], 6 - 5 * clamp(t, 0, 1)],
  });
}

/** Degrees the trunk is tipped over, from upright. */
const TIP = curve([
  [0, 0],
  [0.3, 16],
  [0.6, 44],
  [1, 76],
  [1.5, 90],
]);
const LANDING = 1.62;

function diving(
  t: number,
  hands: Vec,
  side: -1 | 1,
  dive: number,
  ready: number,
  span: number,
): Skeleton {
  // How far over the body ends up depends on how low the ball is.
  const high = clamp((hands[1] - 0.4) / 1.7, 0, 1);
  const tip = (TIP(t) * (1 - 0.3 * high * (1 - smooth(t, 1, LANDING))) * dive * Math.PI) / 180;
  const trunk = normalise([side * Math.sin(tip), Math.cos(tip), 0.42 * (1 - smooth(t, 0.05, 0.8))]);
  // Hands lead the body: hips end up a trunk and an arm behind them.
  const stretch: Vec = combine([hands, 1], [trunk, -REACH]);
  const across = curve([
    [0, 0],
    [0.35, side * stretch[0] * 0.24],
    [1, side * stretch[0]],
    [LANDING, side * stretch[0] + 0.42 * dive],
    [2.3, side * stretch[0] + 0.55 * dive],
  ]);
  const top = clamp(stretch[1], 0.32, 1.3);
  const height = curve([
    [0, ready],
    [0.3, ready - 0.13],
    [0.62, Math.max(top * 0.9, 0.55)],
    [1, top],
    [LANDING, 0.2],
    [2.3, 0.18],
  ]);
  const pelvis: Vec = [side * across(t), height(t), -0.1 + 0.16 * smooth(t, 0.2, 1)];

  // The leg nearest the ball steps and pushes; the other one follows through the air.
  const near = side === 1 ? 0 : 1;
  const spot: Vec = [side * (0.3 + 0.34 * dive), 0, 0.12];
  const leave = 0.62;
  const stepped = smooth(t, 0, 0.3);
  const outward = (index: number) => (index === 0 ? -12 : 12);
  const nearGround = plantedFoot(
    mix(HOME[near], spot, stepped),
    mix1(outward(near), side * -35, stepped),
    6 + 50 * smooth(t, 0.34, leave),
  );
  nearGround.ankle = add(
    nearGround.ankle,
    scale(UP, 0.07 * Math.sin(Math.PI * clamp(t / 0.28, 0, 1))),
  );
  const farGround = plantedFoot(HOME[1 - near]!, outward(1 - near), 6 + 55 * smooth(t, 0.08, 0.42));

  const flat = smooth(t, 1.1, LANDING);
  const behind = scale(trunk, -1);
  const nearAir: Vec = combine(
    [pelvis, 1],
    [behind, 0.6 - 0.08 * flat],
    [[0, 0, 1], 0.2 * (1 - flat) + 0.12],
    [UP, -0.05 + 0.02 * flat],
  );
  const farAir: Vec = combine(
    [pelvis, 1],
    [behind, 0.74],
    [[0, 0, 1], -0.1],
    // The legs come to rest on the grass once the fall is over.
    [UP, 0.24 * smooth(t, 0.4, 1) - 0.06 * flat - 0.12 * smooth(t, LANDING, 2.3)],
  );
  const pointed = normalise(add(behind, [0, -0.1, 0.35]));
  const air = (ground: Foot, target: Vec, from: number, to: number): Foot => {
    const own = smooth(t, from, to);
    const ankle = mix(ground.ankle, target, own);
    return {
      ankle: [ankle[0], Math.max(0.09, ankle[1]), ankle[2]],
      toe: normalise(mix(ground.toe, pointed, own)),
    };
  };
  const nearFoot = air(nearGround, nearAir, leave - 0.08, 1.05);
  const farFoot = air(farGround, farAir, 0.36, 0.95);

  // The nearer hand goes straight at the ball, the other comes over the top.
  const apart = combine([trunk, 0.02], [UP, 0.1]);
  const after = smooth(t, 1.05, LANDING);
  const slide = across(Math.max(1, t)) - across(1);
  const held = (offset: number): Vec => {
    const point = combine([hands, 1], [apart, offset], [[side * slide, 0, 0], 1]);
    return [point[0], Math.max(0.12, point[1] * (1 - after) + (0.16 + offset * 0.1) * after), 0.32];
  };
  const go = smooth(t, 0.12, 0.96);
  const nearHand = mix(READY_HANDS[near], held(-0.3), go);
  const farHand = mix(READY_HANDS[1 - near]!, held(0.7), smooth(t, 0.2, 1));
  const order = <T>(nearOne: T, farOne: T): readonly [T, T] =>
    near === 0 ? [nearOne, farOne] : [farOne, nearOne];
  const open = side * 14 * smooth(t, 0.2, 0.9) * Math.min(1, span / 0.4);
  return buildSkeleton({
    pelvis,
    pelvisYaw: -open,
    chestYaw: -open,
    trunk,
    hipTilt: 0,
    feet: order(nearFoot, farFoot),
    knees: order<Vec>(
      mix(KNEES[near], [side * 0.5, 0.35, 1], stepped),
      mix(KNEES[1 - near]!, [side * 0.2, 0.1, 1], stepped),
    ),
    reach: order(nearHand, farHand),
    // At the ball as it comes, and then at what he has in his hands.
    lookAt: [hands[0] + side * (0.6 + slide), mix1(hands[1], 0.35, after), 7 - 6 * clamp(t, 0, 1)],
  });
}
