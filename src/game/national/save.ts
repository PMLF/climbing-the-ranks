import { settle, type MatchResult, type Score } from "../competitions";
import type { Save } from "../state";
import { nationOf } from "./nations";
import { nationalSeason, type NationalSeason } from "./season";

/** The season of the player's national team, with the results the player had a part in. */
export function nationalSeasonFor(save: Save): NationalSeason {
  return nationalSeason(
    {
      seed: save.seed,
      nationId: nationOf(save.player.nationality).id,
      startYear: save.startYear,
      extraTime: save.extraTime,
    },
    save.national.overrides,
  );
}

/** Turns the score after ninety minutes into a result (see `settle`). */
export function settleNational(
  save: Save,
  fixtureId: string,
  score: Score,
  extra?: Score,
): MatchResult | null {
  const season = nationalSeasonFor(save);
  const fixture = season.fixtures.find((entry) => entry.id === fixtureId);
  return fixture ? settle(season.setup, fixture, score, season.results, extra) : null;
}
