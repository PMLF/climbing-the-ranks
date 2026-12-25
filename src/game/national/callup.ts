import { playsIn } from "./season";
import { nationOf } from "./nations";
import { POSITION_GROUP, type MomentGroup } from "../moments";
import { overallRating } from "../player";
import { createRng, hashSeed } from "../rng";
import { seasonFor } from "../seasonData";
import type { Save } from "../state";
import { leagueTable, playedThrough } from "../views";
import { clubIn } from "../world";

/**
 * Who gets called up. National team managers pick from good clubs, take players who play
 * every week and are doing well, and hardly ever look at second divisions. In the end it is
 * the best players a country has, by quality or by form, so a country with few of them looks
 * further down. Someone with many caps is trusted for longer. The sources are in docs/DECISIONS.md.
 */

export interface Criterion {
  id: "club" | "results" | "minutes" | "form" | "level" | "fit";
  label: string;
  ok: boolean;
  /** Where the player stands, in a few words. */
  detail: string;
  /** Why the player is not in the squad, if this is what is missing. */
  missing: string;
}

export interface Assessment {
  criteria: Criterion[];
  called: boolean;
  /** One thing away from the squad, and not far off it. */
  close: boolean;
  /** The level of the players in the same position. */
  squadLevel: number;
}

/** From this many caps a player is an established international. */
const ESTABLISHED = 10;
/** Only countries below this level look for players in second divisions. */
const DEEP_SQUAD = 73;
/** A good season's average rating. Those who defend are marked lower. */
const GOOD_SEASON: Record<MomentGroup, number> = { GK: 6.1, DEF: 6.4, MID: 6.7, ATT: 6.8 };
/** This much better than a good season makes up for a modest club. */
const STANDOUT = 0.6;
const FEWEST_MATCHES = 4;
/** Until this many matches, last season still counts, as it does for the autumn squads. */
const FULL_PICTURE = 10;

/** The least a national team player can be. */
const MODEST_LEVEL = 56;

const limit = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(most, value));
const percent = (share: number) => `${Math.round(share * 100)}%`;

/** Judges the player as the national team manager would, today. */
export function assess(save: Save): Assessment {
  const { player, stats, national } = save;
  const nation = nationOf(player.nationality);
  const club = clubIn(save.clubStates, save.clubId);
  const established = national.caps >= ESTABLISHED;
  const week = playedThrough(save);
  const season = seasonFor(save, week);
  const matches = season.fixtures.filter(
    (fixture) => playsIn(fixture, club.id) && season.results[fixture.id],
  ).length;
  const table = leagueTable(save);
  const position = table.rows.findIndex((row) => row.isYou) + 1;
  const row = table.rows[position - 1];
  const won = row && row.played > 0 ? row.won / row.played : 0;

  const last = save.season > 0 ? save.history.at(-1) : undefined;
  const memory = last ? Math.min(last.appearances, Math.max(0, FULL_PICTURE - stats.rated)) : 0;
  const seen = stats.rated + memory;
  const average = seen > 0 ? (stats.ratingTotal + (last?.average ?? 0) * memory) / seen : 0;
  const enough = seen >= FEWEST_MATCHES;
  const trust = established ? 0.4 : 0;
  const usual = GOOD_SEASON[POSITION_GROUP[player.position]] - trust;
  const standout = enough && average >= usual + STANDOUT;

  // The level of the last player to get in. Some generations are stronger than others.
  const generation = createRng(
    hashSeed(save.seed, "generation", nation.id, Math.floor(save.season / 2)),
  ).int(-2, 2);
  const squadLevel = Math.max(MODEST_LEVEL, nation.rating - 12 + generation);
  const overall = overallRating(player);
  // The best available get in, by quality or by form: more of one makes up for less of the other.
  const formBonus = enough ? limit((average - usual) * 5, 0, 4) : 0;
  const neededLevel = Math.round(squadLevel - formBonus - (established ? 3 : 0));
  const level = overall >= neededLevel;
  const wanted = usual - limit((overall - squadLevel) * 0.08, 0, 0.6);
  const form = enough && average >= wanted;

  // A country with few players takes them where it finds them, as long as their team does well.
  const smallPool = nation.rating < DEEP_SQUAD;
  const star = standout || overall >= squadLevel + 6;
  const topFlight = club.division === 1 && (club.rating >= nation.rating - 20 || star);
  const secondDivision =
    club.division === 2 &&
    (smallPool
      ? position <= table.rows.length / 2 && won >= 0.4
      : established && standout && position <= 3 && won >= 0.5);
  const goodClub = topFlight || secondDivision;
  const excused = won < 0.35 && club.division === 1 && (star || smallPool);
  const winning = won >= 0.35 || excused;

  const share = matches > 0 ? stats.minutes / (matches * 90) : 0;
  // Someone the country cannot do without may be a substitute at a big club, not a spectator.
  const trusted = established || overall >= squadLevel + 6;
  const regular = enough && share >= (trusted ? 0.25 : 0.45);

  const fit = save.injuredUntil <= week;

  const criteria: Criterion[] = [
    {
      id: "club",
      label: "A good club",
      ok: goodClub,
      detail: table.name,
      missing:
        club.division > 2
          ? "he does not look that far down the leagues"
          : club.division === 2
            ? smallPool
              ? "your club does not win enough in the second division"
              : "he does not pick from the second division"
            : "your club is not one he follows closely",
    },
    {
      id: "results",
      label: "A team that wins",
      ok: winning,
      detail:
        row && row.played > 0
          ? `${row.won} ${row.won === 1 ? "win" : "wins"} in ${row.played}${excused ? (star ? ", but you stand out" : ", enough in a first division") : ""}`
          : "Nothing played yet",
      missing: "your club does not win enough",
    },
    {
      id: "minutes",
      label: "Playing every week",
      ok: regular,
      detail: matches > 0 ? `${percent(Math.min(1, share))} of the minutes` : "Nothing played yet",
      missing: "you do not play enough at your club",
    },
    {
      id: "form",
      label: "A strong season",
      ok: form,
      detail:
        seen > 0
          ? `Average rating ${average.toFixed(1)}, he wants ${wanted.toFixed(1)}`
          : "No ratings yet",
      missing: "your season has not been good enough",
    },
    {
      id: "level",
      label: "International level",
      ok: level,
      detail: `Overall ${overall}, he wants ${neededLevel} on your form`,
      missing: "others in your position are ahead of you",
    },
    {
      id: "fit",
      label: "Fit",
      ok: fit,
      detail: fit ? "Ready to play" : "Injured",
      missing: "you are injured",
    },
  ];
  const failed = criteria.filter((criterion) => !criterion.ok);
  return {
    criteria,
    called: failed.length === 0,
    close: failed.length === 1 && failed[0]!.id !== "club" && overall >= squadLevel - 5,
    squadLevel,
  };
}
