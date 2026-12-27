import type { Rng } from "./rng";

export type Risk = "safe" | "balanced" | "risky";
export type Tier = "disaster" | "setback" | "success" | "triumph";

export const RISK_LABELS: Record<Risk, string> = {
  safe: "Safe",
  balanced: "Balanced",
  risky: "Risky",
};

/** Difficulty to beat on the d20: the obvious choice is easiest, the bold one hardest. */
export const DIFFICULTY: Record<Risk, number> = { safe: 8, balanced: 12, risky: 16 };

export interface Roll {
  die: number;
  modifier: number;
  difficulty: number;
  total: number;
  tier: Tier;
}

const TIERS: Tier[] = ["disaster", "setback", "success", "triumph"];

function shift(tier: Tier, by: number): Tier {
  const index = Math.max(0, Math.min(TIERS.length - 1, TIERS.indexOf(tier) + by));
  return TIERS[index] as Tier;
}

/** Works out the result of a roll that has already been made. */
export function resolveRoll(die: number, modifier: number, difficulty: number): Roll {
  const total = die + modifier;
  const margin = total - difficulty;
  let tier: Tier;
  if (margin >= 8) tier = "triumph";
  else if (margin >= 0) tier = "success";
  else if (margin >= -6) tier = "setback";
  else tier = "disaster";
  // A natural 20 lifts the result one step and a natural 1 drops it one step.
  if (die === 20) tier = shift(tier, 1);
  if (die === 1) tier = shift(tier, -1);
  return { die, modifier, difficulty, total, tier };
}

/** Rolls a d20 for a check. */
/** `harder` is what somebody in the way adds to the difficulty. */
export function rollCheck(rng: Rng, modifier: number, risk: Risk, harder = 0): Roll {
  return resolveRoll(rng.int(1, 20), modifier, DIFFICULTY[risk] + harder);
}

/** The chance (0 to 1) of each result for a given modifier and risk, for tests and tuning. */
export function tierOdds(modifier: number, risk: Risk): Record<Tier, number> {
  const odds: Record<Tier, number> = { disaster: 0, setback: 0, success: 0, triumph: 0 };
  for (let die = 1; die <= 20; die++) {
    odds[resolveRoll(die, modifier, DIFFICULTY[risk]).tier] += 1 / 20;
  }
  return odds;
}

/** Changes to the player for each risk and result. Risky choices swing the most. */
export const REWARDS: Record<
  Risk,
  Record<Tier, { morale: number; reputation: number; potential: number }>
> = {
  safe: {
    disaster: { morale: -3, reputation: -1, potential: 0 },
    setback: { morale: -1, reputation: 0, potential: 0 },
    success: { morale: 3, reputation: 1, potential: 0 },
    triumph: { morale: 5, reputation: 2, potential: 0.5 },
  },
  balanced: {
    disaster: { morale: -7, reputation: -3, potential: -0.5 },
    setback: { morale: -3, reputation: -1, potential: 0 },
    success: { morale: 5, reputation: 3, potential: 0.5 },
    triumph: { morale: 8, reputation: 5, potential: 1 },
  },
  risky: {
    disaster: { morale: -10, reputation: -5, potential: -1 },
    setback: { morale: -4, reputation: -2, potential: 0 },
    success: { morale: 10, reputation: 8, potential: 2 },
    triumph: { morale: 18, reputation: 16, potential: 4 },
  },
};
