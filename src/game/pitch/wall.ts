import type { Chance } from "./aim";
import type { Wall } from "./ball";
import { ANKLE, buildSkeleton, footDirection, lean, plantedFoot, type Skeleton } from "./body";
import { curve } from "./curve";
import { BALL_RADIUS } from "./strike";
import { add, clamp, combine, normalise, sub, type Vec } from "./vec";

/**
 * The wall at a free kick: opponents side by side, ten yards from the ball, who cover the
 * near half of the goal and jump as the ball is struck. The keeper looks after the other half.
 */

const AWAY = 9.15;
/** From the middle of one man to the middle of the next. */
const APART = 0.52;
const NEAR_POST = 3.4;
const KEEPER = 0.8;

/** Where they stand for a ball at `spot`: more of them, the more of the goal there is to see. */
export function wallFor(spot: Vec): Wall {
  const near = Math.sign(spot[0]) || 1;
  const count = Math.abs(spot[0]) < 3 ? 5 : Math.abs(spot[0]) < 6 ? 4 : 3;
  const towards = normalise(sub([near * NEAR_POST, 0, 0], [spot[0], 0, spot[2]]));
  // At a right angle to that, into the goal and away from the near post.
  const inside: Vec = [near * towards[2], 0, -near * towards[0]];
  const men = Array.from({ length: count }, (_, i) =>
    combine([[spot[0], 0, spot[2]], 1], [towards, AWAY], [inside, i * APART]),
  );
  return { men, keeper: -near * KEEPER };
}

/** Struck a little slower than a shot from open play, with spin to go over and come down. */
export const freeKick = (spot: Vec, unsteady: number): Chance => ({
  spot,
  unsteady,
  speed: 23,
  bend: -5,
  dip: 5.5,
  wall: wallFor(spot),
});
export const PRACTICE_KICK = freeKick([4.2, BALL_RADIUS, 20.5], 1);

const LEAVES = 0.12;
const PEAK = 0.45;
const RISE = Math.sqrt((2 * PEAK) / 9.81);

/** One of them, facing the ball (+z). The ball is struck at 0. */
export function wallPose(time: number, ball: Vec): Skeleton {
  const since = clamp(time - LEAVES, 0, 2 * RISE);
  const height = Math.max(0, PEAK - (9.81 * (since - RISE) ** 2) / 2);
  const crouch = curve([
    [LEAVES - 0.3, 0.02],
    [LEAVES - 0.08, 0.15],
    [LEAVES, 0],
    [LEAVES + 2 * RISE, 0.02],
    [LEAVES + 2 * RISE + 0.12, 0.16],
    [LEAVES + 2 * RISE + 0.6, 0.02],
  ])(time);
  const foot = (side: -1 | 1) => {
    const standing = plantedFoot([-side * 0.12, 0, 0.02], side * 8, 0);
    if (height === 0) return standing;
    // The toes hang down on the way up and come level again to land.
    const hang = 38 * Math.sin((since / (2 * RISE)) * Math.PI);
    return {
      ankle: add(standing.ankle, [0, height + ANKLE * 0.4 * (hang / 38), -0.05 * (hang / 38)]),
      toe: footDirection(side * 8, hang),
    };
  };
  return buildSkeleton({
    pelvis: [0, 0.93 - crouch + height, 0],
    pelvisYaw: 0,
    chestYaw: 0,
    trunk: lean(4 + crouch * 60, 0, 0),
    feet: [foot(-1), foot(1)],
    knees: [
      [0.15, 0, 1],
      [-0.15, 0, 1],
    ],
    // Hands where every wall has them.
    hands: [
      [-0.05, -0.47, 0.16],
      [0.05, -0.49, 0.18],
    ],
    elbowsOut: 0.5,
    lookAt: ball,
  });
}
