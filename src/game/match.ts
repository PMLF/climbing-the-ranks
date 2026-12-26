import { energyModifier, overallRating, type Player } from "./player";
import { createRng, hashSeed } from "./rng";

/** The chance of being picked to start, from the player's level against the squad's. */
export function startChance(playerRating: number, clubRating: number, bonus: number): number {
  const squadLevel = clubRating - 6;
  const base = 1 / (1 + Math.exp(-(playerRating - squadLevel) / 5));
  return Math.max(0.02, Math.min(0.97, base + bonus));
}

export type Selection =
  | { involvement: "injured" | "suspended" | "unused"; enterMinute: 0 }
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
  const chance = startChance(
    overallRating(context.player),
    context.clubRating,
    context.selectionBonus + energyModifier(context.player.energy) * 0.05,
  );
  if (rng.chance(chance)) return { involvement: "started", enterMinute: 0 };
  if (rng.chance(0.55)) return { involvement: "substitute", enterMinute: rng.int(46, 78) };
  return { involvement: "unused", enterMinute: 0 };
}
