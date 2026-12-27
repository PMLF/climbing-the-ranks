import type { Pair, Skeleton } from "./body";
import { add, mix, sub, type Vec } from "./vec";

/** Finished poses: moved somewhere else, or from one to another. */

const each = (skeleton: Skeleton, change: (at: Vec, name: keyof Skeleton, i: number) => Vec) =>
  Object.fromEntries(
    Object.entries(skeleton).map(([name, value]) => {
      const key = name as keyof Skeleton;
      const pair = typeof value[0] !== "number";
      return [
        key,
        pair
          ? (value as Pair<Vec>).map((at, i) => change(at, key, i))
          : change(value as Vec, key, 0),
      ];
    }),
  ) as unknown as Skeleton;

/** Directions stay as they are when somebody stands further away. */
const DIRECTIONS: readonly (keyof Skeleton)[] = ["up", "hipRight", "chestRight", "look", "toes"];

export const moved = (skeleton: Skeleton, by: Vec): Skeleton =>
  each(skeleton, (at, name) => (DIRECTIONS.includes(name) ? at : add(at, by)));

export function mixed(a: Skeleton, b: Skeleton, part: number): Skeleton {
  if (part <= 0) return a;
  if (part >= 1) return b;
  return each(a, (at, name, i) => {
    const other = b[name];
    return mix(at, (typeof other[0] === "number" ? other : other[i]) as Vec, part);
  });
}

/** Where somebody's own coordinates start, and how far they are turned about the vertical. */
export interface Place {
  at: Vec;
  turn: number;
}

const turned = ([x, y, z]: Vec, turn: number): Vec => [
  x * Math.cos(turn) + z * Math.sin(turn),
  y,
  -x * Math.sin(turn) + z * Math.cos(turn),
];
export const toWorldFrom = ({ at, turn }: Place, point: Vec): Vec => add(at, turned(point, turn));
export const fromWorldTo = ({ at, turn }: Place, point: Vec): Vec => turned(sub(point, at), -turn);

/** Where somebody's hips are over the grass. */
export function hipsOf(place: Place, { pelvis }: Skeleton): Vec {
  const [x, , z] = toWorldFrom(place, pelvis);
  return [x, 0, z];
}

/** The same pose on the pitch, in somebody else's coordinates. */
export const reframed = (skeleton: Skeleton, from: Place, to: Place): Skeleton =>
  each(skeleton, (at, name) =>
    DIRECTIONS.includes(name)
      ? turned(at, from.turn - to.turn)
      : fromWorldTo(to, toWorldFrom(from, at)),
  );
