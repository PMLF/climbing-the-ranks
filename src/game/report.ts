import type { MatchReport } from "./state";

export type Verdict = "Won" | "Drew" | "Lost";

/**
 * How a finished match went for whoever plays for one of these teams, or null when it cannot
 * be told: the player has been at both clubs, or at neither.
 */
export function verdictFor(
  { homeId, awayId, score }: Pick<MatchReport, "homeId" | "awayId" | "score">,
  mine: readonly string[],
): Verdict | null {
  const atHome = mine.includes(homeId);
  if (atHome === mine.includes(awayId)) return null;
  // What was decided on penalties counts, and it is written after the score.
  const goals = /(\d+)–(\d+) on penalties/.exec(score) ?? /^(\d+)–(\d+)/.exec(score);
  if (!goals) return null;
  const lead = (Number(goals[1]) - Number(goals[2])) * (atHome ? 1 : -1);
  return lead > 0 ? "Won" : lead < 0 ? "Lost" : "Drew";
}
