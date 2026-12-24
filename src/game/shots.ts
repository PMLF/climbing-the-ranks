import type { Risk } from "./dice";
import type { MomentResult, ShotSpot } from "./moments";
import { BALL_RADIUS } from "./pitch/strike";
import type { Chance } from "./pitch/aim";
import { GOAL, type Flight, type Result } from "./pitch/ball";
import { clamp } from "./pitch/vec";
import type { Rng } from "./rng";

/**
 * Shots taken in 3D during a match: how the player's attributes change them, and what
 * they are worth. The aiming itself is in pitch/aim.
 */

/** How much each point of a roll's modifier steadies the shot. */
const PER_POINT = 0.12;

export const chanceFor = (from: ShotSpot, modifier: number): Chance => ({
  spot: [from.right, BALL_RADIUS, from.out],
  unsteady: clamp(1.9 - PER_POINT * modifier, 0.9, 2.4),
});

const GOAL_RATING: Record<Risk, number> = { safe: 1.2, balanced: 1.3, risky: 1.5 };
const MISS_RATING: Record<Exclude<Result, "goal">, number> = {
  saved: 0,
  post: -0.1,
  "off target": -0.4,
};

/** A shot never leads to a goal at the other end, unlike a bad roll; it just scores less often. */
export function shotOutcome(
  { result }: Flight,
  risk: Risk,
): { result: MomentResult; rating: number } {
  if (result === "goal") return { result: "goal", rating: GOAL_RATING[risk] };
  return { result: "lost", rating: MISS_RATING[result] };
}

/** One line for the match report. */
export function tellShot({ result, crossing: [x, y] }: Flight, rng: Rng): string {
  const side = x < 0 ? "left" : "right";
  const height = y < 0.8 ? "low" : y < 1.7 ? "waist-high" : "high";
  const where =
    Math.abs(x) < 0.8
      ? `${height} down the middle`
      : Math.abs(x) > 2.4
        ? `${height} into the ${side} corner`
        : `${height} to the ${side}`;
  if (result === "goal") {
    return rng.pick([
      `You put it ${where}. It is in.`,
      `You strike it ${where} and the keeper cannot reach it.`,
      `${where[0]!.toUpperCase()}${where.slice(1)}, and the net moves. You have scored.`,
    ]);
  }
  if (result === "saved") {
    return rng.pick([
      `You hit it ${where}, but the keeper gets there.`,
      `The keeper reads it and saves, ${where}.`,
    ]);
  }
  if (result === "post") {
    return y > GOAL.height
      ? "It clips the top of the bar and goes behind."
      : `It beats the keeper and hits the ${side} post.`;
  }
  return y > GOAL.height + 0.1
    ? rng.pick(["You lean back and it goes over the bar.", "It climbs and climbs, over the bar."])
    : `You drag it wide of the ${side} post.`;
}
