import { overallRating, type Player, type Position } from "./player";
import { createRng, hashSeed } from "./rng";
import type { MatchReport } from "./state";

/** Chance that a goal scored by the team was the player's, by position, for a full match. */
const GOAL_SHARE: Record<Position, number> = {
  GK: 0,
  RB: 0.03,
  CB: 0.04,
  LB: 0.03,
  CDM: 0.04,
  CM: 0.08,
  CAM: 0.18,
  LW: 0.2,
  RW: 0.2,
  ST: 0.38,
};

const ASSIST_SHARE: Record<Position, number> = {
  GK: 0.01,
  RB: 0.08,
  CB: 0.02,
  LB: 0.08,
  CDM: 0.05,
  CM: 0.12,
  CAM: 0.22,
  LW: 0.2,
  RW: 0.2,
  ST: 0.1,
};

export interface Involvement {
  involvement: MatchReport["involvement"];
  minutes: number;
  rating: number | null;
  goals: number;
  assists: number;
}

export interface MatchContext {
  seed: number;
  fixtureId: string;
  player: Player;
  clubRating: number;
  goalsFor: number;
  goalsAgainst: number;
  injured: boolean;
  /** Extra chance of being picked (for example a coach who backs the player). */
  selectionBonus: number;
}

/** The chance of being picked to start, from the player's level against the squad's. */
export function startChance(playerRating: number, clubRating: number, bonus: number): number {
  const squadLevel = clubRating - 6;
  const base = 1 / (1 + Math.exp(-(playerRating - squadLevel) / 5));
  return Math.max(0.02, Math.min(0.97, base + bonus));
}

/** Decides if the player plays and how well, from the match's seed. */
export function playerInMatch(context: MatchContext): Involvement {
  const rng = createRng(hashSeed(context.seed, "player-match", context.fixtureId));
  if (context.injured)
    return { involvement: "injured", minutes: 0, rating: null, goals: 0, assists: 0 };
  const overall = overallRating(context.player);
  const starts = rng.chance(startChance(overall, context.clubRating, context.selectionBonus));
  let involvement: Involvement["involvement"] = "unused";
  let minutes = 0;
  if (starts) {
    involvement = "started";
    minutes = rng.int(60, 90);
  } else if (rng.chance(0.45)) {
    involvement = "substitute";
    minutes = rng.int(8, 35);
  }
  if (minutes === 0) return { involvement, minutes, rating: null, goals: 0, assists: 0 };

  const timeShare = minutes / 90;
  const skill = Math.max(0.5, Math.min(1.6, overall / Math.max(40, context.clubRating - 6)));
  let goals = 0;
  let assists = 0;
  for (let goal = 0; goal < context.goalsFor; goal++) {
    if (goals + assists >= context.goalsFor) break;
    if (rng.chance(GOAL_SHARE[context.player.position] * timeShare * skill)) goals += 1;
    else if (rng.chance(ASSIST_SHARE[context.player.position] * timeShare * skill)) assists += 1;
  }
  const margin = Math.max(-3, Math.min(3, context.goalsFor - context.goalsAgainst));
  let rating = 6.2 + margin * 0.3 + goals * 1.0 + assists * 0.5 + (rng.next() - 0.5) * 1.4;
  rating += (skill - 1) * 0.6;
  if (context.player.position === "GK" && context.goalsAgainst === 0) rating += 0.6;
  rating = Math.max(4, Math.min(10, rating));
  return { involvement, minutes, rating: Math.round(rating * 10) / 10, goals, assists };
}
