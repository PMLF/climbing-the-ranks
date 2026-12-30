import { GOAL } from "./ball";
import { clamp, type Vec } from "./vec";

/** Less than this change of speed, in metres per second, is not heard. */
const HEARD = 5;
/** A change this big is as loud as it gets. */
const LOUDEST = 26;
/** How near the frame the ball is, in metres, when it hits it. */
const NEAR = 0.35;

/** How far off his line a goalkeeper stops a shot, at the most. */
const SAVED = 1.6;

export interface Contact {
  sound: "kick" | "post" | "save";
  /** From 0 to 1. */
  loud: number;
}

/**
 * What is heard when the ball goes from one speed to another at a place. Bouncing on the grass and
 * being caught by the net make no sound of their own.
 */
export function contactAt([x, y, z]: Vec, before: Vec, after: Vec): Contact | null {
  // Up and down is left out: that is gravity and the grass.
  const change = Math.hypot(after[0] - before[0], after[2] - before[2]);
  if (change < HEARD || z < -NEAR) return null;
  const loud = clamp(change / LOUDEST, 0.3, 1);
  const byPost = Math.abs(Math.abs(x) - GOAL.halfWidth) < NEAR && y < GOAL.height + NEAR;
  const byBar = Math.abs(y - GOAL.height) < NEAR && Math.abs(x) < GOAL.halfWidth + NEAR;
  if (Math.abs(z) < NEAR && (byPost || byBar)) return { sound: "post", loud: Math.max(loud, 0.7) };
  // It was on its way in, and somebody in goal had hands on it.
  const kept = before[2] < -HEARD && after[2] - before[2] > HEARD;
  return { sound: kept && z < SAVED ? "save" : "kick", loud };
}
