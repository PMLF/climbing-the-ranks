import { energyModifier, overallRating, type Player } from "./player";
import { createRng, hashSeed } from "./rng";

/** The chance of being picked to start, from the player's level against the squad's. */
export function startChance(playerRating: number, clubRating: number, bonus: number): number {
  const squadLevel = clubRating - 6;
  const base = 1 / (1 + Math.exp(-(playerRating - squadLevel) / 5));
  return Math.max(0.02, Math.min(0.97, base + bonus));
}

/** Clubs borrow players to use them. */
export const LOAN_BONUS = 0.1;

/** A player this far below his club is not in its squad at all. A manager who believes in him bends it. */
const OUT_OF_SQUAD = 14;

/** How likely somebody on the bench is to come on: less, the further he is from the team. */
function benchChance(playerRating: number, clubRating: number, bonus: number): number {
  const short = clubRating - playerRating - bonus * 20;
  if (short > OUT_OF_SQUAD) return 0;
  return Math.max(0.15, Math.min(0.55, 0.55 - (short - 6) * 0.05));
}

/** Roughly the share of the football a player would get, from 0 to 1. */
export function playingTime(playerRating: number, clubRating: number, bonus = 0): number {
  const off = benchChance(playerRating, clubRating, bonus);
  if (off === 0) return 0;
  const starts = startChance(playerRating, clubRating, bonus);
  return starts + (1 - starts) * off * 0.3;
}

export type Selection =
  | { involvement: "injured" | "suspended" | "unused" | "left-out"; enterMinute: 0 }
  | { involvement: "started"; enterMinute: 0 }
  | { involvement: "substitute"; enterMinute: number };

export interface SelectionContext {
  seed: number;
  fixtureId: string;
  player: Player;
  clubRating: number;
  injured: boolean;
  suspended: boolean;
  /** Extra chance of being picked (for example a coach who backs the player). */
  selectionBonus: number;
}

/** Decides if the player is injured, suspended, left out, on the bench and used, or starting. */
export function selectInvolvement(context: SelectionContext): Selection {
  if (context.injured) return { involvement: "injured", enterMinute: 0 };
  if (context.suspended) return { involvement: "suspended", enterMinute: 0 };
  const rng = createRng(hashSeed(context.seed, "selection", context.fixtureId));
  const level = overallRating(context.player);
  const comesOn = benchChance(level, context.clubRating, context.selectionBonus);
  if (comesOn === 0) return { involvement: "left-out", enterMinute: 0 };
  const chance = startChance(
    level,
    context.clubRating,
    context.selectionBonus + energyModifier(context.player.energy) * 0.05,
  );
  if (rng.chance(chance)) return { involvement: "started", enterMinute: 0 };
  if (rng.chance(comesOn)) return { involvement: "substitute", enterMinute: rng.int(46, 78) };
  return { involvement: "unused", enterMinute: 0 };
}
