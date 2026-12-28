import type { Vec } from "@/game/pitch/vec";

export interface CameraShot {
  from: Vec;
  at: Vec;
}

/** How much the camera sees each way, for every metre it is away: from the middle to the edge. */
export interface Lens {
  right: number;
  up: number;
}

/** Which way the camera looks: 0 is straight at the goal, and further to the right from there. */
export interface Look {
  turn: number;
  down: number;
}

/** How much of the picture is used, so that nothing is right at its edge. */
const USED = 0.86;

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Ahead, to the right and up, for a camera that looks this way. */
function axes({ turn, down }: Look): { ahead: Vec; right: Vec; up: Vec } {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const [d, l] = [Math.sin(down), Math.cos(down)];
  return { ahead: [s * l, -d, -c * l], right: [c, 0, s], up: [s * d, l, -c * d] };
}

/** Room for somebody who stands here, from the boots to over the head. */
export const standing = (x: number, z: number): Vec[] => [
  [x - 0.7, 0, z],
  [x + 0.7, 0, z],
  [x, 2.1, z],
];

/** The closest the camera can be, looking this way, with all of these in the picture. */
export function framed(points: readonly Vec[], look: Look, lens: Lens): CameraShot {
  const { ahead, right, up } = axes(look);
  /** Where it has to stand along one side of the picture, and how far forward it can be. */
  const fit = (axis: Vec, half: number) => {
    const low = Math.max(...points.map((at) => dot(at, axis) - dot(at, ahead) * half));
    const high = Math.min(...points.map((at) => dot(at, axis) + dot(at, ahead) * half));
    return { middle: (low + high) / 2, forward: (high - low) / (2 * half) };
  };
  const across = fit(right, lens.right * USED);
  const along = fit(up, lens.up * USED);
  const forward = Math.min(across.forward, along.forward);
  const spot = (i: 0 | 1 | 2) =>
    right[i] * across.middle + up[i] * along.middle + ahead[i] * forward;
  const from: Vec = [spot(0), spot(1), spot(2)];
  return { from, at: [from[0] + ahead[0], from[1] + ahead[1], from[2] + ahead[2]] };
}

const beyond = (angle: number, most: number): number =>
  Math.sign(angle) * Math.max(0, Math.abs(angle) - most);

/** The same picture, turned no more than it takes to have this in it. */
export function keptIn({ from, at }: CameraShot, point: Vec, lens: Lens): CameraShot {
  const angles = ([x, y, z]: Vec) => {
    const [dx, dy, dz] = [x - from[0], y - from[1], z - from[2]];
    return { turn: Math.atan2(dx, -dz), down: Math.atan2(-dy, Math.hypot(dx, dz)) };
  };
  const look = angles(at);
  const seen = angles(point);
  const aside = Math.atan2(Math.sin(seen.turn - look.turn), Math.cos(seen.turn - look.turn));
  const turn = beyond(aside, Math.atan(lens.right * USED));
  const down = beyond(seen.down - look.down, Math.atan(lens.up * USED));
  if (turn === 0 && down === 0) return { from, at };
  const far = Math.hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
  const { ahead } = axes({ turn: look.turn + turn, down: look.down + down });
  return {
    from,
    at: [from[0] + ahead[0] * far, from[1] + ahead[1] * far, from[2] + ahead[2] * far],
  };
}
