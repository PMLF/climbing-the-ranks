import { CONTINENTAL_WEEKS, CUP_WEEKS, LEAGUE_WEEKS } from "./calendar";
import { createRng, hashSeed } from "./rng";
import {
  COUNTRIES,
  type CountryId,
  clubsInCountry,
  clubsInDivision,
  divisionId,
  getClub,
} from "./world";

/** Home advantage in rating points. */
const HOME_ADVANTAGE = 4;

export interface Fixture {
  id: string;
  /** The competition this belongs to: a division id, a cup id or a continental id. */
  competition: string;
  week: number;
  round: number;
  home: string;
  away: string;
}

export interface MatchResult {
  home: number;
  away: number;
  /** Penalty shoot-out score, only when a knockout match was level. */
  penalties?: { home: number; away: number };
  /** The club that went through (knockouts only). */
  winner?: string;
}

/** Plays one match between two ratings. The seed decides the result. */
export function simulateMatch(
  seed: number,
  homeRating: number,
  awayRating: number,
): { home: number; away: number } {
  const rng = createRng(seed);
  const diff = homeRating - awayRating + HOME_ADVANTAGE;
  const homeAverage = 1.35 * Math.exp(diff / 40);
  const awayAverage = 1.1 * Math.exp(-diff / 40);
  return { home: rng.poisson(homeAverage), away: rng.poisson(awayAverage) };
}

/** Turns a final score into a knockout result: a level score goes to penalties. */
export function decideKnockout(
  worldSeed: number,
  fixture: Fixture,
  score: { home: number; away: number },
): MatchResult {
  const home = getClub(fixture.home);
  const away = getClub(fixture.away);
  if (score.home !== score.away) {
    return { ...score, winner: score.home > score.away ? home.id : away.id };
  }
  const rng = createRng(hashSeed(worldSeed, "penalties", fixture.id));
  const homeChance = 0.5 + (home.rating - away.rating) / 400;
  let homePens = 0;
  let awayPens = 0;
  for (let kick = 0; kick < 5; kick++) {
    if (rng.chance(0.75 + (homeChance - 0.5) / 2)) homePens += 1;
    if (rng.chance(0.75 - (homeChance - 0.5) / 2)) awayPens += 1;
  }
  while (homePens === awayPens) {
    if (rng.chance(homeChance)) homePens += 1;
    else awayPens += 1;
  }
  return {
    ...score,
    penalties: { home: homePens, away: awayPens },
    winner: homePens > awayPens ? home.id : away.id,
  };
}

/** Results the player decided by playing a match, by fixture id. They replace the simulation. */
export type Overrides = Record<string, MatchResult>;

function playFixture(worldSeed: number, fixture: Fixture, knockout: boolean): MatchResult {
  const score = simulateMatch(
    hashSeed(worldSeed, "match", fixture.id),
    getClub(fixture.home).rating,
    getClub(fixture.away).rating,
  );
  return knockout ? decideKnockout(worldSeed, fixture, score) : score;
}

/** Double round-robin schedule for one division (the circle method). */
export function leagueFixtures(
  worldSeed: number,
  competition: string,
  clubIds: string[],
): Fixture[] {
  const rng = createRng(hashSeed(worldSeed, "league", competition));
  const teams = rng.shuffle(clubIds);
  const count = teams.length;
  const rounds = count - 1;
  const fixtures: Fixture[] = [];
  const rotating = teams.slice(1);
  for (let round = 0; round < rounds; round++) {
    const order = [teams[0] as string, ...rotating];
    for (let i = 0; i < count / 2; i++) {
      const a = order[i] as string;
      const b = order[count - 1 - i] as string;
      const flip = (round + i) % 2 === 0;
      const [home, away] = flip ? [a, b] : [b, a];
      fixtures.push({
        id: `${competition}-r${round + 1}-${i}`,
        competition,
        week: LEAGUE_WEEKS[round] as number,
        round,
        home,
        away,
      });
      fixtures.push({
        id: `${competition}-r${round + 1 + rounds}-${i}`,
        competition,
        week: LEAGUE_WEEKS[round + rounds] as number,
        round: round + rounds,
        home: away,
        away: home,
      });
    }
    rotating.unshift(rotating.pop() as string);
  }
  return fixtures;
}

export interface TableRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export function buildTable(
  clubIds: string[],
  fixtures: Fixture[],
  results: Record<string, MatchResult>,
): TableRow[] {
  const rows = new Map<string, TableRow>(
    clubIds.map((clubId) => [
      clubId,
      { clubId, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    ]),
  );
  for (const fixture of fixtures) {
    const result = results[fixture.id];
    const home = rows.get(fixture.home);
    const away = rows.get(fixture.away);
    if (!result || !home || !away) continue;
    home.played += 1;
    away.played += 1;
    home.goalsFor += result.home;
    home.goalsAgainst += result.away;
    away.goalsFor += result.away;
    away.goalsAgainst += result.home;
    if (result.home > result.away) {
      home.won += 1;
      home.points += 3;
      away.lost += 1;
    } else if (result.home < result.away) {
      away.won += 1;
      away.points += 3;
      home.lost += 1;
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
    }
  }
  return [...rows.values()].sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor ||
      a.clubId.localeCompare(b.clubId),
  );
}

export interface KnockoutDefinition {
  id: string;
  name: string;
  entrants: string[];
  roundWeeks: readonly number[];
  roundNames: readonly string[];
  /** When set, only this many of the weakest entrants play round one; the rest wait. */
  firstRoundPlayers?: number;
}

export interface KnockoutState {
  definition: KnockoutDefinition;
  rounds: Fixture[][];
  winner: string | null;
}

/** Plays a single-match knockout up to the given week, drawing each round when it starts. */
export function playKnockout(
  worldSeed: number,
  definition: KnockoutDefinition,
  throughWeek: number,
  results: Record<string, MatchResult>,
  overrides: Overrides = {},
): KnockoutState {
  let alive = [...definition.entrants];
  const rounds: Fixture[][] = [];
  let winner: string | null = null;

  for (let round = 0; round < definition.roundWeeks.length; round++) {
    const week = definition.roundWeeks[round] as number;
    if (week > throughWeek) break;
    let waiting: string[] = [];
    let playing = alive;
    if (round === 0 && definition.firstRoundPlayers) {
      const ranked = [...alive].sort((a, b) => getClub(a).rating - getClub(b).rating);
      playing = ranked.slice(0, definition.firstRoundPlayers);
      waiting = ranked.slice(definition.firstRoundPlayers);
    }
    const rng = createRng(hashSeed(worldSeed, "draw", definition.id, round));
    const drawn = rng.shuffle(playing);
    const fixtures: Fixture[] = [];
    for (let i = 0; i + 1 < drawn.length; i += 2) {
      fixtures.push({
        id: `${definition.id}-r${round}-${i / 2}`,
        competition: definition.id,
        week,
        round,
        home: drawn[i] as string,
        away: drawn[i + 1] as string,
      });
    }
    const winners: string[] = [];
    for (const fixture of fixtures) {
      const result = overrides[fixture.id] ?? playFixture(worldSeed, fixture, true);
      results[fixture.id] = result;
      winners.push(result.winner as string);
    }
    rounds.push(fixtures);
    alive = [...waiting, ...winners];
    if (alive.length === 1) winner = alive[0] as string;
  }
  return { definition, rounds, winner };
}

export interface Qualifiers {
  main: string[];
  shield: string[];
}

export const CONTINENTAL_ROUND_NAMES = ["Quarter-final", "Semi-final", "Final"] as const;
export const CUP_ROUND_NAMES = [
  "Preliminary round",
  "Last 16",
  "Quarter-final",
  "Semi-final",
  "Final",
] as const;

export function cupDefinition(country: CountryId): KnockoutDefinition {
  const entry = COUNTRIES.find((c) => c.id === country);
  return {
    id: `cup-${country}`,
    name: entry?.cup ?? "Cup",
    entrants: clubsInCountry(country).map((club) => club.id),
    roundWeeks: CUP_WEEKS,
    roundNames: CUP_ROUND_NAMES,
    firstRoundPlayers: 8,
  };
}

export function continentalDefinitions(qualifiers: Qualifiers): KnockoutDefinition[] {
  return [
    {
      id: "continental-main",
      name: "Continental Cup",
      entrants: qualifiers.main,
      roundWeeks: CONTINENTAL_WEEKS,
      roundNames: CONTINENTAL_ROUND_NAMES,
    },
    {
      id: "continental-shield",
      name: "Continental Shield",
      entrants: qualifiers.shield,
      roundWeeks: CONTINENTAL_WEEKS,
      roundNames: CONTINENTAL_ROUND_NAMES,
    },
  ];
}

export interface Season {
  throughWeek: number;
  results: Record<string, MatchResult>;
  /** Every league fixture of the season (all weeks), by division id. */
  leagues: Record<string, Fixture[]>;
  knockouts: Record<string, KnockoutState>;
}

/**
 * Plays the whole world up to the end of the given week. It only depends on the seed
 * and the qualifiers, so the same inputs always give the same season.
 */
export function playSeason(
  worldSeed: number,
  qualifiers: Qualifiers,
  throughWeek: number,
  overrides: Overrides = {},
): Season {
  const results: Record<string, MatchResult> = {};
  const leagues: Record<string, Fixture[]> = {};
  for (const country of COUNTRIES) {
    for (const division of [1, 2] as const) {
      const id = divisionId(country.id, division);
      const fixtures = leagueFixtures(
        worldSeed,
        id,
        clubsInDivision(country.id, division).map((club) => club.id),
      );
      leagues[id] = fixtures;
      for (const fixture of fixtures) {
        if (fixture.week <= throughWeek)
          results[fixture.id] = overrides[fixture.id] ?? playFixture(worldSeed, fixture, false);
      }
    }
  }
  const knockouts: Record<string, KnockoutState> = {};
  const definitions = [
    ...COUNTRIES.map((country) => cupDefinition(country.id)),
    ...continentalDefinitions(qualifiers),
  ];
  for (const definition of definitions) {
    knockouts[definition.id] = playKnockout(worldSeed, definition, throughWeek, results, overrides);
  }
  return { throughWeek, results, leagues, knockouts };
}

/** Every fixture (league and knockout) played in a given week. */
export function fixturesInWeek(season: Season, week: number): Fixture[] {
  const fixtures: Fixture[] = [];
  for (const list of Object.values(season.leagues)) {
    fixtures.push(...list.filter((fixture) => fixture.week === week));
  }
  for (const knockout of Object.values(season.knockouts)) {
    for (const round of knockout.rounds) {
      fixtures.push(...round.filter((fixture) => fixture.week === week));
    }
  }
  return fixtures;
}

const seasonCache = new Map<string, Season>();

/** The same as `playSeason`, remembering the last few answers. */
export function getSeason(
  worldSeed: number,
  qualifiers: Qualifiers,
  throughWeek: number,
  overrides: Overrides = {},
): Season {
  const decided = Object.entries(overrides)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, result]) => `${id}=${result.home}-${result.away}`)
    .join(",");
  const key = `${worldSeed}:${qualifiers.main.join(",")}:${qualifiers.shield.join(",")}:${throughWeek}:${decided}`;
  const cached = seasonCache.get(key);
  if (cached) return cached;
  if (seasonCache.size > 12) seasonCache.clear();
  const season = playSeason(worldSeed, qualifiers, throughWeek, overrides);
  seasonCache.set(key, season);
  return season;
}
