import { smooth } from "./vec";

/**
 * How fast time goes by while the player waits for the right moment: slower than life, and a
 * little slower still as it comes, so that it is seen coming. Not so slow that nobody misses it.
 */
export const slowed = (good: number): number => 0.62 - 0.14 * smooth(good, 0.7, 1);
