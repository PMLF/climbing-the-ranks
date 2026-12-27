/**
 * The season calendar, close to the real one of 2026/27. One "week" is one turn of the game:
 * it starts with a weekend and may have matches in midweek too. Club football stops for the
 * national teams between weeks, so those breaks have dates but no number.
 */

export const SEASON_WEEKS = 40;

/** When a match is played: a week, and whether at the weekend or in the days after it. */
export interface Slot {
  week: number;
  midweek: boolean;
}

export const weekend = (week: number): Slot => ({ week, midweek: false });
export const midweek = (week: number): Slot => ({ week, midweek: true });
export const inOrder = (a: Slot, b: Slot): number =>
  a.week - b.week || Number(a.midweek) - Number(b.midweek);

/** Matchdays: every weekend from one week to another, but some, plus a few midweeks. */
export function matchdays(from: number, to: number, except: number[], midweeks: number[]): Slot[] {
  const weekends = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(
    (week) => !except.includes(week),
  );
  return [...weekends.map(weekend), ...midweeks.map(midweek)].sort(inOrder);
}

/** The weeks after which club football stops for the national teams. */
export const BREAKS = { autumn: 7, november: 13, march: 30, summer: SEASON_WEEKS } as const;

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

/** The week's first day. The season starts on 8 August. */
function firstDay(startYear: number, week: number): Date {
  const breaks = Object.values(BREAKS).filter((after) => after < week).length;
  return new Date(Date.UTC(startYear, 7, 8 + (week - 1 + breaks) * 7));
}

export const monthOf = (startYear: number, week: number): string =>
  MONTHS[firstDay(startYear, week).getUTCMonth()] ?? "";

/** The week's first day as a readable date. */
export function weekDate(startYear: number, week: number): string {
  const date = firstDay(startYear, week);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()] ?? ""} ${date.getUTCFullYear()}`;
}

/** The season shown to players, such as "2026/27". */
export function seasonLabel(startYear: number): string {
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, "0")}`;
}
