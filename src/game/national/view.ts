import type { StandingRow } from "../views";
import type { Save } from "../state";
import { assess, type Criterion } from "./callup";
import { getNation, nationOf, type Nation } from "./nations";
import { nationalSeasonFor } from "./save";
import { groupTable, NATIONS_CUP, playsIn, QUALIFYING, WINDOWS } from "./season";

/** What the screens show about the player's national team. */

export interface NationalView {
  nation: Nation;
  criteria: Criterion[];
  called: boolean;
  away: boolean;
  /** When the next squad is named. */
  next: string | null;
  group: { name: string; rows: StandingRow[]; status: "playing" | "qualified" | "out" | null };
  matches: { id: string; round: string; text: string }[];
}

export function nationalView(save: Save): NationalView {
  const nation = nationOf(save.player.nationality);
  const season = nationalSeasonFor(save);
  const { played, camp } = save.national;
  const { criteria, called } = assess(save);
  // The March play-offs can still save the place that the group did not give.
  const decided = played >= 8 || (played >= 6 && !hasPlayOffs(season));
  const window = WINDOWS.find(
    (entry) =>
      entry.afterWeek >= save.week &&
      entry.from > played &&
      (entry.id !== "summer" || season.qualified),
  );
  return {
    nation,
    criteria,
    called,
    away: camp !== null,
    next:
      window && !camp
        ? window.afterWeek === save.week
          ? "The next squad is about to be named."
          : `The next squad is named after week ${window.afterWeek}.`
        : null,
    group: {
      name: season.names[season.tournament ? QUALIFYING : NATIONS_CUP] ?? "",
      rows: groupTable(season, played).map((row) => ({
        ...row,
        club: getNation(row.clubId).name,
        isYou: row.clubId === nation.id,
        zone: null,
      })),
      status: !season.tournament
        ? null
        : !decided
          ? "playing"
          : season.qualified
            ? "qualified"
            : "out",
    },
    matches: season.fixtures
      .filter((fixture) => fixture.week <= played && playsIn(fixture, nation.id))
      .reverse()
      .map((fixture) => {
        const result = season.results[fixture.id]!;
        const penalties = result.penalties
          ? ` (${result.penalties.home}–${result.penalties.away} on penalties)`
          : "";
        return {
          id: fixture.id,
          round: `${season.names[fixture.competition]} · ${fixture.roundName}`,
          text: `${getNation(fixture.home).name} ${result.home}–${result.away} ${getNation(fixture.away).name}${penalties}`,
        };
      }),
  };
}

const hasPlayOffs = (season: ReturnType<typeof nationalSeasonFor>) =>
  season.fixtures.some((fixture) => fixture.roundName.startsWith("Play-off"));

/** Where a nation stands in the group before a match, or nothing outside it. */
export function groupPlace(save: Save, nationId: string): string {
  const { played } = save.national;
  const season = nationalSeasonFor(save);
  if (played === 0 || played >= 6 || !season.group.includes(nationId)) return "";
  const place = groupTable(season, played).findIndex((row) => row.clubId === nationId) + 1;
  return `${place} of ${season.group.length} in the group`;
}
