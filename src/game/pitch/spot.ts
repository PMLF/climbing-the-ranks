import type { LetGo } from "./steady";

/** A place on the grass: metres right of the middle of the goal, and out from its line. */
export interface Spot extends LetGo {
  x: number;
  z: number;
}

/** Turning by this much each time covers a circle evenly. */
export const GOLDEN = (1 + Math.sqrt(5)) / 2;

/**
 * Somewhere within a circle around a spot, and never behind the goal line. `turn` and `out`
 * run from 0 to 1 and cover it evenly.
 */
export const strayed = ({ x, z }: Spot, far: number, turn: number, out: number): Spot => ({
  x: x + Math.cos(turn * Math.PI * 2) * far * Math.sqrt(out),
  z: Math.max(0.4, z + Math.sin(turn * Math.PI * 2) * far * Math.sqrt(out)),
});
