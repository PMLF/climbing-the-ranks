import {
  fixturesInWeek,
  getSeason,
  type Fixture,
  type Season,
  type SeasonSetup,
} from "./competitions";
import { hashSeed } from "./rng";
import type { Save } from "./state";

/** What this career's current season is played from. */
export function setupOf(save: Save): SeasonSetup {
  return {
    seed: hashSeed(save.seed, "season", save.season),
    clubs: save.clubStates,
    europe: save.europe,
    superCups: save.superCups,
  };
}

/** The season as it stands after the given week, with the results the player decided. */
export function seasonFor(save: Save, week: number): Season {
  return getSeason(setupOf(save), week, save.overrides);
}

export function competitionName(season: Pick<Season, "names">, fixture: Fixture): string {
  return season.names[fixture.competition] ?? fixture.competition;
}

/** The player's club fixture in a week, if there is one. */
export function clubFixture(save: Save, week: number): { fixture: Fixture; season: Season } | null {
  const season = seasonFor(save, week);
  const fixture = fixturesInWeek(season, week).find(
    (entry) => entry.home === save.clubId || entry.away === save.clubId,
  );
  return fixture ? { fixture, season } : null;
}
