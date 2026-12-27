import { monthOf, SEASON_WEEKS, seasonLabel } from "./calendar";
import { tableIn } from "./competitions";
import { createRng, hashSeed } from "./rng";
import { tableIdOf } from "./season";
import { seasonFor } from "./seasonData";
import { personAt } from "./staff";
import { newMonth, type MatchReport, type Save } from "./state";
import { clubIn, divisionName, getClub } from "./world";

/** The player of the month, one in each league, decided when the month's last match is over. */

export const MONTH_AWARD = "Player of the Month";
/** Fewer league matches than this say nothing about anybody. */
const ENOUGH = 3;
/** What the best of the others usually manages, on a scale of marks out of ten. */
const BEST_OF_THE_REST = { from: 7.7, to: 8.7 };
/** This close to the winner, and the player was on the list. */
const SHORTLIST = 0.4;

/** Counts a league match towards the month. */
export function countForMonth(draft: Save, report: MatchReport, won: boolean): void {
  if (report.rating === null) return;
  const { month } = draft;
  month.matches += 1;
  month.ratings += report.rating;
  month.goals += report.goals;
  month.assists += report.assists;
  month.wins += won ? 1 : 0;
}

const score = ({ matches, ratings, goals, assists, wins }: Save["month"]): number =>
  ratings / matches + goals * 0.15 + assists * 0.08 + (wins / matches) * 0.4;

export interface MonthNews {
  won: boolean;
  /** What is told about it. */
  text: string;
}

/** At the end of the month's last week: who is the player of the month, if ours was in it. */
export function closeMonth(draft: Save): MonthNews | null {
  const { startYear, week, month } = draft;
  const name = monthOf(startYear, week);
  if (week < SEASON_WEEKS && monthOf(startYear, week + 1) === name) return null;
  draft.month = newMonth();
  if (month.matches < ENOUGH) return null;
  const rng = createRng(hashSeed(draft.seed, "month", startYear, week));
  const { from, to } = BEST_OF_THE_REST;
  const behind = from + rng.next() * (to - from) - score(month);
  if (behind > SHORTLIST) return null;
  const { country, division } = clubIn(draft.clubStates, draft.clubId);
  const league = divisionName(country, division);
  if (behind <= 0) {
    draft.trophies.push({
      season: seasonLabel(startYear),
      name: `${MONTH_AWARD} (${name}, ${league})`,
      kind: "individual",
    });
    return { won: true, text: `You are the ${MONTH_AWARD} for ${name} in the ${league}.` };
  }
  const season = seasonFor(draft, week);
  const table = tableIdOf(season, draft.clubStates, draft.clubId);
  const others = (table ? tableIn(season, table) : [])
    .map((row) => row.clubId)
    .filter((id) => id !== draft.clubId);
  if (others.length === 0) return null;
  // Usually somebody from the clubs at the top.
  const clubId = rng.pick(others.slice(0, 6));
  const winner = personAt(draft, "captain", clubId).name;
  return {
    won: false,
    text: `You were on the list for ${MONTH_AWARD} in ${name}. It goes to ${winner} of ${getClub(clubId).name}.`,
  };
}
