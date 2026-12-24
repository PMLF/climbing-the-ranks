import type { Risk } from "./dice";
import type { MomentResult, ShotSpot } from "./moments";
import { BALL_RADIUS } from "./pitch/strike";
import type { Chance } from "./pitch/aim";
import type { Choice, Ending, Skill } from "./pitch/attack";
import { GOAL, type Flight, type Result } from "./pitch/ball";
import { BEST, headerFrom, type Header } from "./pitch/header";
import type { KeeperPlay } from "./pitch/dive";
import type { TackleResult } from "./pitch/tackle";
import { clamp } from "./pitch/vec";
import type { Rng } from "./rng";

/**
 * Shots and tackles played in 3D during a match: how the player's attributes change them,
 * and what they are worth. How they work is in pitch/aim and pitch/tackle.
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

/** How many seconds of each touch are good enough to win the ball, for a player's modifier. */
export const tackleWindow = (modifier: number): number => clamp(0.26 + 0.03 * modifier, 0.16, 0.5);

export const TACKLE_OUTCOME: Record<
  TackleResult,
  { result: MomentResult; rating: number; note: string; texts: readonly string[] }
> = {
  won: {
    result: "clear",
    rating: 0.9,
    note: "Ball won",
    texts: [
      "You wait for the heavy touch, slide in and take the ball cleanly.",
      "A clean slide, ball first. He has to jump over you and keep running without it.",
    ],
  },
  loose: {
    result: "keep",
    rating: 0.1,
    note: "Loose ball",
    texts: [
      "You get a toe to it and the ball runs loose. A team-mate boots it away.",
      "You poke it off his foot, but only just. It runs out for a throw-in.",
    ],
  },
  foul: {
    result: "keep",
    rating: -0.6,
    note: "Foul",
    texts: [
      "The ball is at his feet and you take the man. Free kick.",
      "You mistime it and bring him down. The whistle goes at once.",
    ],
  },
  beaten: {
    result: "concede",
    rating: -1.1,
    note: "They scored",
    texts: [
      "You never go in. He reaches the box and scores.",
      "You run alongside him until it is too late, and he slots it home.",
    ],
  },
};

/** The jump to meet a cross: how steady the header is, and how long the good moment lasts. */
export const crossOf = (at: ShotSpot, modifier: number): { chance: Chance; window: number } => ({
  chance: headerFrom(at.right, at.out, clamp(2.7 - 0.17 * modifier, 1.3, 3.3)),
  window: clamp(0.17 + 0.014 * modifier, 0.11, 0.3),
});

export const headerOutcome = (
  { flight }: Header,
  risk: Risk,
): { result: MomentResult; rating: number } =>
  flight ? shotOutcome(flight, risk) : { result: "lost", rating: MISSED_RATING };

const MISSED_RATING = -0.4;

/** One line for the match report. */
export function tellHeader({ at, met, flight }: Header, rng: Rng): string {
  if (at === null) return "You stay on the ground and the cross goes over your head.";
  if (!flight) {
    return at < BEST
      ? "You jump too early and are on your way down when the ball comes over."
      : "You jump too late and it is past you.";
  }
  const [x, y] = flight.crossing;
  const side = x < 0 ? "left" : "right";
  const where = Math.abs(x) < 0.8 ? "down the middle" : `towards the ${side} post`;
  if (flight.result === "goal") {
    return rng.pick([
      `You climb highest and head it in, ${where}.`,
      `Perfect jump, firm header, ${where}. You have scored.`,
    ]);
  }
  if (flight.result === "saved") {
    return met === "badly"
      ? "You do not catch it properly, and the keeper picks it up."
      : `A good header, ${where}, but the keeper gets to it.`;
  }
  if (flight.result === "post") return "It beats the keeper and comes back off the frame.";
  return y > GOAL.height
    ? "Your header goes over the bar."
    : `Your header goes wide on the ${side}.`;
}

/** What a player can do on the break, from the modifiers of the three choices. */
export const skillFor = (modifiers: Record<Choice, number>): Skill => ({
  unsteady: clamp(1.5 - PER_POINT * modifiers.shoot, 0.8, 2),
  window: clamp(0.36 + 0.02 * modifiers.through, 0.24, 0.56),
  finish: clamp(0.6 + 0.02 * modifiers.through, 0.45, 0.8),
  support: clamp(0.26 + 0.015 * modifiers.pass, 0.14, 0.42),
});

/** A shot is told and rated as any other. */
export const ATTACK_OUTCOME: Record<
  Exclude<Ending, "goal" | "missed">,
  { result: MomentResult; rating: number; note: string; texts: readonly string[] }
> = {
  kept: {
    result: "keep",
    rating: 0.3,
    note: "Pass completed",
    texts: [
      "You find the free player on the left and the attack goes on.",
      "A simple pass to the left, on the run, and your team keeps the ball.",
    ],
  },
  assist: {
    result: "assist",
    rating: 1.1,
    note: "You set up a goal",
    texts: [
      "Your pass is right in the stride of a team-mate, who shoots low into the corner.",
      "You draw the defence in, let the ball go at the right moment and a team-mate scores.",
    ],
  },
  "mate saved": {
    result: "keep",
    rating: 0.4,
    note: "Chance made",
    texts: [
      "Your pass puts a team-mate clear, but the keeper saves the shot.",
      "A lovely pass, and only the keeper stops it becoming a goal.",
    ],
  },
  "cut out": {
    result: "lost",
    rating: -0.4,
    note: "Pass cut out",
    texts: [
      "You play it too soon and the last defender steps across to cut it out.",
      "The run has not started yet, and your pass goes straight to a defender.",
    ],
  },
  offside: {
    result: "lost",
    rating: -0.3,
    note: "Offside",
    texts: [
      "The pass is a moment too late. The flag goes up.",
      "Your team-mate is already behind the defence when you play it. Offside.",
    ],
  },
  tackled: {
    result: "lost",
    rating: -0.5,
    note: "Tackled",
    texts: [
      "You wait too long and the defender takes the ball off you.",
      "You are still making up your mind when the tackle comes in.",
    ],
  },
};

/** How well a keeper reads a shot, for a player's modifier: less is better. */
export const blurFor = (modifier: number): number => clamp(0.9 - 0.055 * modifier, 0.55, 1.3);

export function saveOutcome({ saved }: KeeperPlay): {
  result: MomentResult;
  rating: number;
  note: string;
} {
  return saved
    ? { result: "clear", rating: 0.8, note: "Saved" }
    : { result: "concede", rating: -0.7, note: "They scored" };
}

/** One line for the match report, about a shot the player faced in goal. */
export function tellSave({ saved, flight }: KeeperPlay, moved: boolean, rng: Rng): string {
  const [x, y] = flight.crossing;
  const wide = Math.abs(x) > 2 ? "in the corner" : "to the side";
  const where = `${y < 0.8 ? "low" : y < 1.5 ? "waist-high" : "high"} ${wide}`;
  if (saved) {
    return rng.pick([
      `You throw yourself at it, ${where}, and keep it out.`,
      `Full stretch, ${where}, and you get your gloves to it.`,
    ]);
  }
  if (!moved) return `It is past you before you move, ${where}.`;
  return rng.pick([
    `You dive, but it goes in ${where}.`,
    `He puts it ${where}, and you cannot get there.`,
  ]);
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
