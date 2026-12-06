import { fixturesInWeek, getSeason, type Fixture, type Season } from "./competitions";
import type { Save } from "./state";
import { divisionName, type CountryId } from "./world";

/** The season as it stands after the given week, with the results the player decided. */
export function seasonFor(save: Save, week: number): Season {
  return getSeason(save.seed, save.qualifiers, week, save.overrides);
}

export function competitionName(season: Season, fixture: Fixture): string {
  const knockout = season.knockouts[fixture.competition];
  if (knockout) return knockout.definition.name;
  const [country, division] = fixture.competition.split("-");
  return divisionName(country as CountryId, division === "1" ? 1 : 2);
}

export function roundName(season: Season, fixture: Fixture): string {
  const knockout = season.knockouts[fixture.competition];
  if (knockout) return knockout.definition.roundNames[fixture.round] ?? "Round";
  return `Matchday ${fixture.round + 1}`;
}

/** The player's club fixture in a week, if there is one. */
export function clubFixture(save: Save, week: number): { fixture: Fixture; season: Season } | null {
  const season = seasonFor(save, week);
  const fixture = fixturesInWeek(season, week).find(
    (entry) => entry.home === save.clubId || entry.away === save.clubId,
  );
  return fixture ? { fixture, season } : null;
}
