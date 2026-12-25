import { settle, type MatchResult } from "../competitions";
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
    },
    save.national.overrides,
  );
}

/** Turns a final score into a result, with penalties where somebody has to go through. */
export function settleNational(
  save: Save,
  fixtureId: string,
  score: { home: number; away: number },
): MatchResult | null {
  const season = nationalSeasonFor(save);
  const fixture = season.fixtures.find((entry) => entry.id === fixtureId);
  return fixture ? settle(season.setup, fixture, score, season.results) : null;
}
