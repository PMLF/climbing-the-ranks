import {
  CUP_WEEKS,
  EUROPEAN_FINAL_WEEK,
  EUROPEAN_SUPER_CUP_WEEK,
  LEAGUE_PHASE_WEEKS,
  LEAGUE_WEEKS,
  PLAYOFF_WEEKS,
  SEMI_FINAL_WEEKS,
  SUPER_CUP_WEEK,
} from "./calendar";
import { createRng, hashSeed } from "./rng";
import {
  COUNTRIES,
  clubsInCountry,
  clubsInDivision,
  divisionId,
  divisionName,
  type ClubStates,
  type Europe,
  type SuperCups,
} from "./world";

/** Home advantage in rating points. */
const HOME_ADVANTAGE = 4;

export const CHAMPIONS_CUP = "champions";
export const EUROPA_CUP = "europa";
export const EUROPEAN_SUPER_CUP = "super-europe";
export const CHAMPIONS_CUP_NAME = "Champions Cup";
export const EUROPA_CUP_NAME = "Europa Cup";

export interface Fixture {
  id: string;
  /** A division id, "cup-XXX", "super-XXX", "champions" or "europa". */
  competition: string;
  week: number;
  roundName: string;
  home: string;
  away: string;
  /** Whether somebody has to go through: never, in this match, or over two legs. */
  decider: "none" | "single" | "second-leg";
  /** The first leg's fixture id, for a second leg. */
  firstLeg?: string;
}

export interface MatchResult {
  home: number;
  away: number;
  /** Penalty shoot-out score, only when a tie was level. */
  penalties?: { home: number; away: number };
  /** The club that went through. */
  winner?: string;
}

/** Everything a season is played from. The same setup always gives the same season. */
export interface SeasonSetup {
  seed: number;
  clubs: ClubStates;
  europe: Europe;
  superCups: SuperCups;
}

/** Results the player decided by playing a match, by fixture id. They replace the simulation. */
export type Overrides = Record<string, MatchResult>;

export interface Season {
  throughWeek: number;
  results: Record<string, MatchResult>;
  /** League fixtures for the whole season, and every cup tie drawn so far. */
  fixtures: Fixture[];
  names: Record<string, string>;
  winners: Record<string, string>;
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

const ratingOf = (setup: SeasonSetup, id: string): number => setup.clubs[id]?.rating ?? 50;

function shootOut(
  setup: SeasonSetup,
  fixture: Fixture,
): { penalties: { home: number; away: number }; winner: string } {
  const rng = createRng(hashSeed(setup.seed, "penalties", fixture.id));
  const edge = (ratingOf(setup, fixture.home) - ratingOf(setup, fixture.away)) / 400;
  let home = 0;
  let away = 0;
  for (let kick = 0; kick < 5; kick++) {
    if (rng.chance(0.75 + edge / 2)) home += 1;
    if (rng.chance(0.75 - edge / 2)) away += 1;
  }
  while (home === away) {
    if (rng.chance(0.5 + edge)) home += 1;
    else away += 1;
  }
  return { penalties: { home, away }, winner: home > away ? fixture.home : fixture.away };
}

/**
 * Turns a final score into a result. A single tie that is level goes to penalties; a
 * second leg is judged on both matches together.
 */
export function settle(
  setup: SeasonSetup,
  fixture: Fixture,
  score: { home: number; away: number },
  results: Record<string, MatchResult>,
): MatchResult {
  if (fixture.decider === "none") return score;
  const first = fixture.firstLeg ? results[fixture.firstLeg] : undefined;
  // The first leg was played the other way round.
  const home = score.home + (first?.away ?? 0);
  const away = score.away + (first?.home ?? 0);
  if (home !== away) return { ...score, winner: home > away ? fixture.home : fixture.away };
  return { ...score, ...shootOut(setup, fixture) };
}

/** A schedule in which everyone meets everyone once (the circle method). */
export function roundRobin(clubIds: string[]): [string, string][][] {
  const rounds: [string, string][][] = [];
  const rotating = clubIds.slice(1);
  for (let round = 0; round < clubIds.length - 1; round++) {
    const order = [clubIds[0] as string, ...rotating];
    const matches: [string, string][] = [];
    for (let i = 0; i < clubIds.length / 2; i++) {
      const a = order[i] as string;
      const b = order[clubIds.length - 1 - i] as string;
      matches.push((round + i) % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(matches);
    rotating.unshift(rotating.pop() as string);
  }
  return rounds;
}

/** Double round-robin schedule for one division. */
export function leagueFixtures(seed: number, competition: string, clubIds: string[]): Fixture[] {
  const rng = createRng(hashSeed(seed, "league", competition));
  const rounds = roundRobin(rng.shuffle(clubIds));
  const both = [...rounds, ...rounds.map((r) => r.map(([h, a]) => [a, h] as [string, string]))];
  return both.flatMap((matches, round) =>
    matches.map(([home, away], i): Fixture => ({
      id: `${competition}-r${round + 1}-${i}`,
      competition,
      week: LEAGUE_WEEKS[round] as number,
      roundName: `Matchday ${round + 1}`,
      home,
      away,
      decider: "none",
    })),
  );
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

/** Plays a season's matches as they come due, keeping the results. */
class Playing {
  readonly results: Record<string, MatchResult> = {};
  readonly fixtures: Fixture[] = [];
  readonly names: Record<string, string> = {};
  readonly winners: Record<string, string> = {};

  constructor(
    readonly setup: SeasonSetup,
    readonly throughWeek: number,
    private readonly overrides: Overrides,
  ) {}

  /** Adds fixtures and plays those whose week has come. Returns their results. */
  play(fixtures: Fixture[]): void {
    for (const fixture of fixtures) {
      this.fixtures.push(fixture);
      if (fixture.week > this.throughWeek) continue;
      const decided = this.overrides[fixture.id];
      this.results[fixture.id] =
        decided ??
        settle(
          this.setup,
          fixture,
          simulateMatch(
            hashSeed(this.setup.seed, "match", fixture.id),
            ratingOf(this.setup, fixture.home),
            ratingOf(this.setup, fixture.away),
          ),
          this.results,
        );
    }
  }

  superCup(id: string, name: string, week: number): void {
    this.names[id] = name;
    const clubs = this.setup.superCups[id];
    if (!clubs || week > this.throughWeek) return;
    const [home, away] = clubs;
    const fixture: Fixture = {
      id: `${id}-final`,
      competition: id,
      week,
      roundName: "Final",
      home,
      away,
      decider: "single",
    };
    this.play([fixture]);
    this.winners[id] = this.results[fixture.id]?.winner as string;
  }

  /** The domestic cup: single matches, drawn round by round. */
  cup(id: string, name: string, entrants: string[]): void {
    this.names[id] = name;
    const roundNames = ["Preliminary round", "Last 16", "Quarter-final", "Semi-final", "Final"];
    let alive = [...entrants];
    for (let round = 0; round < CUP_WEEKS.length; round++) {
      const week = CUP_WEEKS[round] as number;
      if (week > this.throughWeek) return;
      let waiting: string[] = [];
      let playing = alive;
      if (round === 0) {
        // The eight weakest play a preliminary round; the other twelve wait.
        const ranked = [...alive].sort(
          (a, b) => ratingOf(this.setup, a) - ratingOf(this.setup, b) || a.localeCompare(b),
        );
        playing = ranked.slice(0, 8);
        waiting = ranked.slice(8);
      }
      const drawn = createRng(hashSeed(this.setup.seed, "draw", id, round)).shuffle(playing);
      const ties: Fixture[] = [];
      for (let i = 0; i + 1 < drawn.length; i += 2) {
        ties.push({
          id: `${id}-r${round}-${i / 2}`,
          competition: id,
          week,
          roundName: roundNames[round] as string,
          home: drawn[i] as string,
          away: drawn[i + 1] as string,
          decider: "single",
        });
      }
      this.play(ties);
      alive = [...waiting, ...ties.map((tie) => this.results[tie.id]?.winner as string)];
    }
    this.winners[id] = alive[0] as string;
  }

  /** A two-legged tie; `top` plays the second leg at home. */
  private tie(
    id: string,
    roundName: string,
    weeks: readonly [number, number],
    top: string,
    other: string,
  ): string | null {
    const first: Fixture = {
      id: `${id}-leg1`,
      competition: id.split(":")[0] as string,
      week: weeks[0],
      roundName: `${roundName}, first leg`,
      home: other,
      away: top,
      decider: "none",
    };
    const second: Fixture = {
      id: `${id}-leg2`,
      competition: first.competition,
      week: weeks[1],
      roundName: `${roundName}, second leg`,
      home: top,
      away: other,
      decider: "second-leg",
      firstLeg: first.id,
    };
    if (weeks[0] > this.throughWeek) return null;
    this.play([first, second]);
    return this.results[second.id]?.winner ?? null;
  }

  /**
   * A European competition for eight clubs, shaped like the Champions League: everyone
   * plays six league-phase games in one table; the top two go straight to the semi-finals,
   * third to sixth play off for the other two places, and the last two go out.
   */
  european(id: string, name: string, entrants: string[]): void {
    this.names[id] = name;
    if (entrants.length < 8) return;
    const drawn = createRng(hashSeed(this.setup.seed, "league-phase", id)).shuffle(entrants);
    const phase = roundRobin(drawn)
      .slice(0, LEAGUE_PHASE_WEEKS.length)
      .flatMap((matches, round) =>
        matches.map(([home, away], i): Fixture => ({
          id: `${id}:phase-${round + 1}-${i}`,
          competition: id,
          week: LEAGUE_PHASE_WEEKS[round] as number,
          roundName: `League phase, game ${round + 1}`,
          home,
          away,
          decider: "none",
        })),
      );
    this.play(phase);
    if (this.throughWeek < (LEAGUE_PHASE_WEEKS.at(-1) as number)) return;

    const seeds = buildTable(entrants, phase, this.results).map((row) => row.clubId);
    const [one, two, three, four, five, six] = seeds as [
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    const upper = this.tie(`${id}:playoff-a`, "Play-off", PLAYOFF_WEEKS, three, six);
    const lower = this.tie(`${id}:playoff-b`, "Play-off", PLAYOFF_WEEKS, four, five);
    if (!upper || !lower) return;
    const left = this.tie(`${id}:semi-a`, "Semi-final", SEMI_FINAL_WEEKS, one, lower);
    const right = this.tie(`${id}:semi-b`, "Semi-final", SEMI_FINAL_WEEKS, two, upper);
    if (!left || !right || EUROPEAN_FINAL_WEEK > this.throughWeek) return;
    const final: Fixture = {
      id: `${id}:final`,
      competition: id,
      week: EUROPEAN_FINAL_WEEK,
      roundName: "Final",
      home: left,
      away: right,
      decider: "single",
    };
    this.play([final]);
    this.winners[id] = this.results[final.id]?.winner as string;
  }
}

/** Plays the whole world up to the end of the given week. */
export function playSeason(
  setup: SeasonSetup,
  throughWeek: number,
  overrides: Overrides = {},
): Season {
  const season = new Playing(setup, throughWeek, overrides);
  for (const country of COUNTRIES) {
    for (const division of [1, 2] as const) {
      const id = divisionId(country.id, division);
      season.names[id] = divisionName(country.id, division);
      const clubs = clubsInDivision(country.id, division, setup.clubs).map((club) => club.id);
      season.play(leagueFixtures(setup.seed, id, clubs));
      if (throughWeek >= (LEAGUE_WEEKS.at(-1) as number)) {
        const own = season.fixtures.filter((fixture) => fixture.competition === id);
        season.winners[id] = buildTable(clubs, own, season.results)[0]?.clubId as string;
      }
    }
    season.superCup(`super-${country.id}`, country.cup.replace("Cup", "Super Cup"), SUPER_CUP_WEEK);
    season.cup(
      `cup-${country.id}`,
      country.cup,
      clubsInCountry(country.id).map((club) => club.id),
    );
  }
  season.superCup(EUROPEAN_SUPER_CUP, "European Super Cup", EUROPEAN_SUPER_CUP_WEEK);
  season.european(CHAMPIONS_CUP, CHAMPIONS_CUP_NAME, setup.europe.champions);
  season.european(EUROPA_CUP, EUROPA_CUP_NAME, setup.europe.europa);
  const { results, fixtures, names, winners } = season;
  return { throughWeek, results, fixtures, names, winners };
}

/** Every fixture played in a given week. */
export function fixturesInWeek(season: Season, week: number): Fixture[] {
  return season.fixtures.filter((fixture) => fixture.week === week);
}

const seasonCache = new Map<string, Season>();

/** The same as `playSeason`, remembering the last few answers. */
export function getSeason(
  setup: SeasonSetup,
  throughWeek: number,
  overrides: Overrides = {},
): Season {
  const decided = Object.entries(overrides)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, result]) => `${id}=${result.home}-${result.away}`)
    .join(",");
  const world = hashSeed(JSON.stringify([setup.clubs, setup.europe, setup.superCups]));
  const key = `${setup.seed}:${world}:${throughWeek}:${decided}`;
  const cached = seasonCache.get(key);
  if (cached) return cached;
  if (seasonCache.size > 12) seasonCache.clear();
  const season = playSeason(setup, throughWeek, overrides);
  seasonCache.set(key, season);
  return season;
}
