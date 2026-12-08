/**
 * The season calendar, close to a real European season: it starts in August, has a
 * summer and a January transfer window, league matches at weekends and cup and
 * continental matches in other weeks. One "week" is one turn of the game.
 */

export const SEASON_WEEKS = 40;

/** The season opens with the super cups: domestic first, then the European one. */
export const SUPER_CUP_WEEK = 1;
export const EUROPEAN_SUPER_CUP_WEEK = 2;

/** 18 league matchdays, every second week from the third. */
export const LEAGUE_WEEKS: readonly number[] = Array.from({ length: 18 }, (_, i) => 3 + i * 2);

/** Domestic cup rounds: preliminary round, last 16, quarter-finals, semi-finals, final. */
export const CUP_WEEKS: readonly number[] = [4, 10, 14, 30, 38];

/** The Champions Cup and Europa Cup: six league-phase games, then the knockouts. */
export const LEAGUE_PHASE_WEEKS: readonly number[] = [6, 8, 12, 16, 18, 22];
export const PLAYOFF_WEEKS: readonly [number, number] = [26, 28];
export const SEMI_FINAL_WEEKS: readonly [number, number] = [32, 34];
export const EUROPEAN_FINAL_WEEK = 40;

export const SUMMER_WINDOW = { from: 1, to: 4 } as const;
export const WINTER_WINDOW = { from: 21, to: 24 } as const;

export function isTransferWindow(week: number): boolean {
  return (
    (week >= SUMMER_WINDOW.from && week <= SUMMER_WINDOW.to) ||
    (week >= WINTER_WINDOW.from && week <= WINTER_WINDOW.to)
  );
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** The week's first day (the season starts on 8 August) as a readable date. */
export function weekDate(startYear: number, week: number): string {
  const date = new Date(Date.UTC(startYear, 7, 8 + (week - 1) * 7));
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()] ?? ""} ${date.getUTCFullYear()}`;
}

/** The season shown to players, such as "2026/27". */
export function seasonLabel(startYear: number): string {
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, "0")}`;
}
