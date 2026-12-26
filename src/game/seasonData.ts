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
    invited: save.invited,
    oldOrder: save.oldOrder,
    extraTime: save.extraTime,
  };
}

/**
 * Where the dice of a career start from this season. Fixtures have the same ids every year,
 * so without the season in it the same round would bring the same luck again.
 */
export function diceSeed(save: Pick<Save, "seed" | "season">): number {
  return hashSeed(save.seed, "dice", save.season);
}

/** The season as it stands after the given week, with the results the player decided. */
export function seasonFor(save: Save, week: number): Season {
  return getSeason(setupOf(save), week, save.overrides);
}

export function competitionName(season: Pick<Season, "names">, fixture: Fixture): string {
  return season.names[fixture.competition] ?? fixture.competition;
}

/** The player's club's matches in a week, in the order they are played. */
export function clubFixtures(
  save: Save,
  week: number,
  clubId: string = save.clubId,
): { fixtures: Fixture[]; season: Season } {
  const season = seasonFor(save, week);
  const fixtures = fixturesInWeek(season, week).filter(
    (entry) => entry.home === clubId || entry.away === clubId,
  );
  return { fixtures, season };
}

/** The next match of the week still to be played, if there is one. */
export function nextFixture(save: Save): { fixture: Fixture; season: Season } | null {
  const { fixtures, season } = clubFixtures(save, save.week);
  const fixture = fixtures[save.weekMatches.length];
  return fixture ? { fixture, season } : null;
}
