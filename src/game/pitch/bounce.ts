import type { Aim } from "./aim";
import { GOAL, heightAfterBounce } from "./ball";
import type { Spot } from "./spot";
import type { Vec } from "./vec";

/** A ball that comes down at least this much of the way there is meant for the goal. */
export const TOWARDS_GOAL = 0.6;
/** Any wider than this at the goal line and it was not meant for it. */
const NEAR_POST = GOAL.halfWidth + 0.9;

/** A ball that comes down in front of goal and goes on towards it, at this speed. */
export function bouncing([fromX, , fromZ]: Vec, { x, z, loose }: Spot, speed: number) {
  // One that comes down behind the line has crossed it just before.
  const bounces = Math.min(0.97, (fromZ - z) / fromZ);
  if (bounces <= 0) return null;
  const across = fromX + (x - fromX) / bounces;
  if (Math.abs(across) > NEAR_POST) return null;
  const whole = Math.hypot(across - fromX, fromZ);
  const y = heightAfterBounce(whole * bounces, whole * (1 - bounces), speed);
  const aim: Aim = { x: across, y, loose };
  return { aim, bounces, speed };
}
