import { midweek, SEASON_WEEKS, weekend, type Slot } from "./calendar";
import { drawPhase } from "./europe";
import { createRng, hashSeed } from "./rng";
import {
  COUNTRIES,
  DISTRICTS,
  FOURTH,
  FOURTH_GROUPS,
  FOURTH_SERIES,
  SERIES,
  clubsInDivision,
  districtCup,
  districtDays,
  districtLeague,
  divisionId,
  divisionsIn,
  getClub,
  hasLowerLeagues,
  parentOf,
  playedDistrict,
  ratingIn,
  type ClubStates,
  type Country,
  type CountryId,
  type Europe,
  type EuropeanCup,
  type Invited,
} from "./world";

/** Home advantage in rating points. */
const HOME_ADVANTAGE = 4;

export const EUROPEAN_SUPER_CUP = "super-europe";
export const EUROPEAN_CUPS: Record<EuropeanCup, string> = {
  champions: "Champions Cup",
  europa: "Europa Cup",
  conference: "Conference Cup",
};
export const isEuropean = (id: string): id is EuropeanCup => id in EUROPEAN_CUPS;

export interface Fixture {
  id: string;
  /** What it belongs to: a league or one of its phases, play-offs, a cup or Europe. */
  competition: string;
  week: number;
  /** Played in midweek, after the weekend of the same week. */
  midweek?: boolean;
  /** On neutral ground, as finals are. */
  neutral?: boolean;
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
  /** The part of the score that came in extra time, if there was any. */
  extra?: { home: number; away: number };
  /** Penalty shoot-out score, only when a tie was level. */
  penalties?: { home: number; away: number };
  /** The club that went through. */
  winner?: string;
}

/** What follows a score that ninety minutes did not decide. */
export function afterNinety({ extra, penalties }: MatchResult): string {
  if (penalties) return ` (${penalties.home}–${penalties.away} on penalties)`;
  return extra ? " after extra time" : "";
}

/** Everything a season is played from. The same setup always gives the same season. */
export interface SeasonSetup {
  seed: number;
  clubs: ClubStates;
  europe: Europe;
  invited: Invited;
  /** Seasons begun before this was put right had clubs away for months, then home for months. */
  oldOrder?: boolean;
  /** Whether level ties go to extra time. Seasons begun before there was any end without it. */
  extraTime?: boolean;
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
  /** Who is in each league table, by competition id, with any points brought along. */
  tables: Record<string, Table>;
  /** The weeks a cup is played in, by competition id. */
  dates: Record<string, number[]>;
  /** The week each club comes into a domestic cup, by competition id. */
  entries: Record<string, Record<string, number>>;
}

export interface Table {
  clubs: string[];
  /** Points from an earlier phase, by club. */
  carried?: Record<string, number>;
}

export type Score = { home: number; away: number };

/** Plays one match between two ratings. The seed decides the result. */
export function simulateMatch(
  seed: number,
  homeRating: number,
  awayRating: number,
  neutral = false,
  /** How much of a match is played. */
  share = 1,
): Score {
  const rng = createRng(seed);
  const diff = homeRating - awayRating + (neutral ? 0 : HOME_ADVANTAGE);
  const homeAverage = 1.35 * Math.exp(diff / 40);
  const awayAverage = 1.1 * Math.exp(-diff / 40);
  return { home: rng.poisson(homeAverage * share), away: rng.poisson(awayAverage * share) };
}

const ratingOf = (setup: SeasonSetup, id: string): number => ratingIn(setup.clubs, id);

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

/** Competitions that go straight to penalties, and the rounds of them that do not. */
const STRAIGHT_TO_PENALTIES: Record<string, RegExp | null> = {
  "league-cup-ENG": /^(Semi-final|Final)/,
  "cup-ITA": /^(Semi-final|Final)/,
  "league-cup-POR": null,
  "super-ENG": null,
  [EUROPEAN_SUPER_CUP]: null,
};

function hasExtraTime(setup: SeasonSetup, { competition, roundName }: Fixture): boolean {
  if (!setup.extraTime) return false;
  const except = STRAIGHT_TO_PENALTIES[competition];
  return except === undefined || Boolean(except?.test(roundName));
}

/** Tired legs: thirty minutes bring a little less than a third of the goals of a match. */
const EXTRA_SHARE = 0.3;

const extraTime = (setup: SeasonSetup, fixture: Fixture): Score =>
  simulateMatch(
    hashSeed(setup.seed, "extra-time", fixture.id),
    ratingOf(setup, fixture.home),
    ratingOf(setup, fixture.away),
    fixture.neutral,
    EXTRA_SHARE,
  );

/**
 * Turns the score after ninety minutes into a result. A tie that is level goes to extra time,
 * where the competition has it, and then to penalties; a second leg is judged on both matches
 * together. `extra` is what happened in extra time, if the player was there to see it.
 */
export function settle(
  setup: SeasonSetup,
  fixture: Fixture,
  score: Score,
  results: Record<string, MatchResult>,
  extra?: Score,
): MatchResult {
  if (fixture.decider === "none") return score;
  const first = fixture.firstLeg ? results[fixture.firstLeg] : undefined;
  // The first leg was played the other way round.
  const home = score.home + (first?.away ?? 0);
  const away = score.away + (first?.home ?? 0);
  if (home !== away) return { ...score, winner: home > away ? fixture.home : fixture.away };
  if (!hasExtraTime(setup, fixture)) return { ...score, ...shootOut(setup, fixture) };
  const more = extra ?? extraTime(setup, fixture);
  const total = { home: score.home + more.home, away: score.away + more.away, extra: more };
  if (more.home === more.away) return { ...total, ...shootOut(setup, fixture) };
  return { ...total, winner: more.home > more.away ? fixture.home : fixture.away };
}

/** A schedule in which everyone meets everyone once (the circle method). */
/** Every club against every other once, at home and away in turn. */
export function roundRobin(clubIds: string[], oldOrder = false): [string, string][][] {
  const rounds: [string, string][][] = [];
  const rotating = clubIds.slice(1);
  for (let round = 0; round < clubIds.length - 1; round++) {
    const order = [clubIds[0] as string, ...rotating];
    const matches: [string, string][] = [];
    for (let i = 0; i < clubIds.length / 2; i++) {
      const a = order[i] as string;
      const b = order[clubIds.length - 1 - i] as string;
      // The first club stays where it is, and the others move up one place in each round.
      const turn = oldOrder || i === 0 ? round + i : i;
      matches.push(turn % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(matches);
    rotating.unshift(rotating.pop() as string);
  }
  return rounds;
}

/** Double round-robin schedule for one division. */
export function leagueFixtures(
  seed: number,
  competition: string,
  clubIds: string[],
  slots: readonly Slot[],
  oldOrder = false,
): Fixture[] {
  const rng = createRng(hashSeed(seed, "league", competition));
  const rounds = roundRobin(rng.shuffle(clubIds), oldOrder);
  const both = [...rounds, ...rounds.map((r) => r.map(([h, a]) => [a, h] as [string, string]))];
  return both.flatMap((matches, round) =>
    matches.map(([home, away], i): Fixture => ({
      id: `${competition}-r${round + 1}-${i}`,
      competition,
      ...slots[round]!,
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
  carried: Record<string, number> = {},
): TableRow[] {
  const rows = new Map<string, TableRow>(
    clubIds.map((clubId) => [
      clubId,
      {
        clubId,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: carried[clubId] ?? 0,
      },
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

/** A domestic cup round: who joins, how many are left after it and who plays at home. */
interface CupRound {
  name: string;
  at: Slot | Legs;
  joins?: string[];
  /** Clubs left once it is over. If there are too many byes to give, the weakest play. */
  left: number;
  host?: "weaker" | "stronger";
}

/** The two matches of a tie. */
type Legs = readonly [Slot, Slot];

/** The dates of the European competitions. */
const PHASE_WEEKS: Record<EuropeanCup, number[]> = {
  champions: [5, 8, 10, 12, 14, 16, 22, 23],
  europa: [5, 8, 10, 12, 14, 16, 22, 23],
  conference: [8, 10, 12, 14, 16, 17],
};
const legs = (first: number, second: number): Legs => [midweek(first), midweek(second)];
const KNOCKOUTS = [
  { id: "playoff", name: "Play-off", at: legs(26, 27) },
  { id: "last16", name: "Last 16", at: legs(29, 30) },
  { id: "quarter", name: "Quarter-final", at: legs(32, 33) },
  { id: "semi", name: "Semi-final", at: legs(35, 36) },
] as const;
const FINAL_WEEKS: Record<EuropeanCup, number> = { champions: 40, europa: 39, conference: 39 };

/** Goes straight to the last 16, plays off for it, or is out. */
export const PHASE_DIRECT = 8;
export const PHASE_PLAYOFF = 24;

/** The gaps in points that make the Italian second division skip its play-offs. */
const NO_PLAYOFFS = 14;
const NO_PLAYOUT = 4;

/** How many clubs of the districts play in the Portuguese cup. */
const DISTRICT_PLACES = 42;

/** Reserve teams cannot reach the first division, or play in the same one as their club. */
export function mayGoUp(clubs: ClubStates, id: string, division: number): boolean {
  const parent = parentOf(id);
  return !parent || (division > 1 && (clubs[parent]?.division ?? 1) < division);
}

/**
 * What can be worked out once for a world and used for every week of its season: the league
 * fixtures, and how a match goes when the player has no part in it.
 */
export interface Memory {
  fixtures: Map<string, Fixture[]>;
  scores: Map<string, { home: number; away: number }>;
}
const newMemory = (): Memory => ({ fixtures: new Map(), scores: new Map() });

function remembered<T>(known: Map<string, T>, key: string, work: () => T): T {
  const found = known.get(key);
  if (found) return found;
  const made = work();
  known.set(key, made);
  return made;
}

/** Days in order: the weekend of a week, then its midweek. */
const slotNumber = ({ week, midweek }: Pick<Fixture, "week" | "midweek">): number =>
  week * 2 + (midweek ? 1 : 0);
const sharesClub = (a: Fixture, b: Fixture): boolean =>
  a.home === b.home || a.home === b.away || a.away === b.home || a.away === b.away;

/** Plays a season's matches as they come due, keeping the results. */
class Playing {
  readonly results: Record<string, MatchResult> = {};
  readonly fixtures: Fixture[] = [];
  readonly names: Record<string, string> = {};
  readonly winners: Record<string, string> = {};
  readonly tables: Record<string, Table> = {};
  readonly dates: Record<string, number[]> = {};
  readonly entries: Record<string, Record<string, number>> = {};

  constructor(
    readonly setup: SeasonSetup,
    readonly throughWeek: number,
    private readonly overrides: Overrides,
    private readonly memory: Memory,
  ) {}

  /** The clubs with a cup tie or a European match on a day. */
  private readonly ties = new Map<number, Set<string>>();

  /** Notes who is busy with the matches so far, which are those of the cups. */
  noteTies(): void {
    for (const fixture of this.fixtures) {
      const slot = slotNumber(fixture);
      const clubs = this.ties.get(slot) ?? new Set();
      this.ties.set(slot, clubs.add(fixture.home).add(fixture.away));
    }
  }

  /** Adds fixtures and plays those whose week has come. */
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
          // Who meets in a cup can still change, so the clubs are part of the key.
          remembered(this.memory.scores, `${fixture.id} ${fixture.home} ${fixture.away}`, () =>
            simulateMatch(
              hashSeed(this.setup.seed, "match", fixture.id),
              ratingOf(this.setup, fixture.home),
              ratingOf(this.setup, fixture.away),
              fixture.neutral,
            ),
          ),
          this.results,
        );
    }
  }

  private winnerOf(fixture: Fixture): string {
    return this.results[fixture.id]!.winner!;
  }

  private draw(...what: (string | number)[]) {
    return createRng(hashSeed(this.setup.seed, ...what));
  }

  /** One match in which somebody goes through. */
  private single(
    competition: string,
    id: string,
    roundName: string,
    at: Slot,
    home: string,
    away: string,
    neutral = false,
  ): string | null {
    if (at.week > this.throughWeek) return null;
    const fixture: Fixture = {
      id: `${competition}-${id}`,
      competition,
      ...at,
      ...(neutral ? { neutral } : {}),
      roundName,
      home,
      away,
      decider: "single",
    };
    this.play([fixture]);
    return this.winnerOf(fixture);
  }

  private final(competition: string, at: Slot, clubs: (string | null)[]): void {
    const [home, away] = clubs;
    if (!home || !away) return;
    const winner = this.single(competition, "final", "Final", at, home, away, true);
    if (winner) this.winners[competition] = winner;
  }

  /** A two-legged tie; `top` plays the second leg at home. Null until it is over. */
  private tie(
    competition: string,
    id: string,
    roundName: string,
    at: Legs,
    top: string,
    other: string,
  ): string | null {
    if (at[0].week > this.throughWeek) return null;
    const first: Fixture = {
      id: `${competition}-${id}-leg1`,
      competition,
      ...at[0],
      roundName: `${roundName}, first leg`,
      home: other,
      away: top,
      decider: "none",
    };
    const second: Fixture = {
      id: `${competition}-${id}-leg2`,
      competition,
      ...at[1],
      roundName: `${roundName}, second leg`,
      home: top,
      away: other,
      decider: "second-leg",
      firstLeg: first.id,
    };
    this.play([first, second]);
    return this.results[second.id]?.winner ?? null;
  }

  /** The clubs of a league or one of its phases, first to last. */
  ranking(id: string): string[] {
    return tableIn(this, id).map((row) => row.clubId);
  }

  /**
   * League matches on the day of a cup tie move to the next midweek both clubs have free,
   * before the last matchday. The cups are played first, so their ties are known. A day is
   * only certain once its week has come, and a match is not played before that.
   */
  private postponed(fixtures: Fixture[], last: Slot): Fixture[] {
    const placed = [...fixtures];
    fixtures.forEach((fixture, index) => {
      const { home, away } = fixture;
      const inCup = (slot: number) =>
        Boolean(this.ties.get(slot)?.has(home) || this.ties.get(slot)?.has(away));
      if (!inCup(slotNumber(fixture))) return;
      const taken = new Set(
        placed.filter((other) => sharesClub(other, fixture)).map((other) => slotNumber(other)),
      );
      for (let week = fixture.week; week <= last.week; week++) {
        const slot = midweek(week);
        const number = slotNumber(slot);
        if (number <= slotNumber(fixture) || number > slotNumber(last)) continue;
        if (taken.has(number) || inCup(number)) continue;
        placed[index] = { ...fixture, ...slot };
        return;
      }
    });
    return placed;
  }

  /** A league, or a phase of one. Returns whether it is over. */
  league(
    id: string,
    name: string,
    clubs: string[],
    slots: readonly Slot[],
    carried?: Record<string, number>,
  ): boolean {
    this.names[id] = name;
    this.tables[id] = { clubs, ...(carried ? { carried } : {}) };
    const fixtures = remembered(this.memory.fixtures, `${id} ${clubs.join(" ")}`, () =>
      leagueFixtures(this.setup.seed, id, clubs, slots, this.setup.oldOrder),
    );
    this.play(this.postponed(fixtures, slots.at(-1)!));
    return slots.at(-1)!.week <= this.throughWeek;
  }

  /** Two clubs meet once; four play semi-finals first. */
  superCup(id: string, name: string, at: readonly Slot[]): void {
    this.names[id] = name;
    this.dates[id] = at.map((slot) => slot.week);
    const clubs = this.setup.invited[id] ?? [];
    const [one, two, three, four] = clubs;
    if (!one || !two) return;
    if (!three || !four) return this.final(id, at.at(-1)!, [one, two]);
    this.final(id, at[1]!, [
      this.single(id, "semi-a", "Semi-final", at[0]!, one, four, true),
      this.single(id, "semi-b", "Semi-final", at[0]!, two, three, true),
    ]);
  }

  /** A domestic cup, drawn round by round. */
  cup(id: string, name: string, rounds: CupRound[]): void {
    this.names[id] = name;
    const level = (club: string) => {
      const division = this.setup.clubs[club]?.division ?? 1;
      return ratingOf(this.setup, club) - division * 1000;
    };
    const slots = rounds.map(({ at }): readonly Slot[] => ("week" in at ? [at] : at));
    this.dates[id] = slots.flat().map((slot) => slot.week);
    this.entries[id] = Object.fromEntries(
      rounds.flatMap((round, i) => (round.joins ?? []).map((club) => [club, slots[i]![0]!.week])),
    );
    let alive: string[] = [];
    for (const [index, round] of rounds.entries()) {
      alive.push(...(round.joins ?? []));
      const [first, second] = slots[index] as [Slot, Slot?];
      if (first.week > this.throughWeek) return;
      const ties = alive.length - round.left;
      if (ties <= 0) continue;
      const ranked = [...alive].sort((a, b) => level(a) - level(b) || a.localeCompare(b));
      const drawn = this.draw("draw", id, index).shuffle(ranked.slice(0, ties * 2));
      const through: string[] = ranked.slice(ties * 2);
      for (let i = 0; i + 1 < drawn.length; i += 2) {
        let [home, away] = [drawn[i]!, drawn[i + 1]!];
        const homeIsStronger = level(home) > level(away);
        if (round.host && homeIsStronger !== (round.host === "stronger")) {
          [home, away] = [away, home];
        }
        if (round.left === 1) return this.final(id, first, [home, away]);
        const key = `r${index}-${i / 2}`;
        const winner = second
          ? this.tie(id, key, round.name, [first, second], home, away)
          : this.single(id, key, round.name, first, home, away);
        if (winner) through.push(winner);
      }
      // Between two legs nobody knows yet who goes on.
      if (through.length < round.left) return;
      alive = through;
    }
  }

  /**
   * A European competition: the league phase, a play-off for places 9 to 24, and two-legged
   * ties up to a final on neutral ground. The bracket is fixed by the places in the table.
   */
  european(id: EuropeanCup): void {
    this.names[id] = EUROPEAN_CUPS[id];
    const clubs = this.setup.europe[id];
    if (clubs.length === 0) return;
    const entrants = clubs.map((club) => ({
      id: club,
      rating: ratingOf(this.setup, club),
      country: getClub(club).country,
    }));
    this.tables[id] = { clubs };
    const weeks = PHASE_WEEKS[id];
    const ties = KNOCKOUTS.flatMap(({ at }) => at.map((slot) => slot.week));
    this.dates[id] = [...weeks, ...ties, FINAL_WEEKS[id]];
    const phase = remembered(this.memory.fixtures, id, () =>
      drawPhase(this.setup.seed, id, entrants).flatMap((matches, round) =>
        matches.map(([home, away], i): Fixture => ({
          id: `${id}-phase-${round + 1}-${i}`,
          competition: id,
          ...midweek(weeks[round]!),
          roundName: `League phase, game ${round + 1}`,
          home,
          away,
          decider: "none",
        })),
      ),
    );
    this.play(phase);
    if (weeks.at(-1)! > this.throughWeek) return;

    const seeds = this.ranking(id);
    const knockout = (round: number, pairs: [string, string][]): string[] | null => {
      const { id: key, name, at } = KNOCKOUTS[round]!;
      const winners = pairs.map(([top, other], i) =>
        this.tie(id, `${key}-${i + 1}`, name, at, top, other),
      );
      return winners.includes(null) ? null : (winners as string[]);
    };
    const eight = Array.from({ length: 8 }, (_, i) => i);
    const playoffs = knockout(
      0,
      eight.map((i) => [seeds[15 - i]!, seeds[16 + i]!]),
    );
    if (!playoffs) return;
    const last16 = knockout(
      1,
      eight.map((i) => [seeds[i]!, playoffs[i]!]),
    );
    if (!last16) return;
    const last8 = knockout(
      2,
      [
        [0, 7],
        [3, 4],
        [1, 6],
        [2, 5],
      ].map(([a, b]) => [last16[a!]!, last16[b!]!]),
    );
    if (!last8) return;
    const last4 = knockout(3, [
      [last8[0]!, last8[1]!],
      [last8[2]!, last8[3]!],
    ]);
    if (last4) this.final(id, midweek(FINAL_WEEKS[id]), last4);
  }

  /** The clubs of a league that may go up, best first, after those who already have. */
  private contenders(tier: number, order: string[], up: number): string[] {
    return order.filter((club) => mayGoUp(this.setup.clubs, club, tier - 1)).slice(up);
  }

  /** Semi-finals over two legs and a final, for clubs placed best first. */
  private fourUp(id: string, clubs: (string | null)[], semis: Legs, last: Slot | Legs): void {
    const [one, two, three, four] = clubs;
    if (!one || !two || !three || !four) return;
    const left = this.tie(id, "semi-a", "Semi-final", semis, one, four);
    const right = this.tie(id, "semi-b", "Semi-final", semis, two, three);
    if (!left || !right) return;
    if ("week" in last) return this.final(id, last, [left, right]);
    // The better placed club has the second leg at home.
    const [top, other] = clubs.indexOf(left) < clubs.indexOf(right) ? [left, right] : [right, left];
    const winner = this.tie(id, "final", "Final", last, top, other);
    if (winner) this.winners[id] = winner;
  }

  /** The play-offs that follow a finished league, by the rules of its country. */
  private playoffs(country: Country, tier: number): void {
    const league = divisionId(country.id, tier);
    const id = `${league}-playoffs`;
    const { up, name } = country.divisions[tier - 1]!;
    const order = this.ranking(league);
    const clubs = this.contenders(tier, order, up);
    this.names[id] = `${name} play-offs`;

    if (league === "ENG-2") {
      const [three, fourth, five, six, seven, eight] = clubs as [string, ...string[]];
      const out = [
        this.single(id, "first-a", "Eliminator", weekend(37), five!, eight!),
        this.single(id, "first-b", "Eliminator", weekend(37), six!, seven!),
      ];
      // Third meets the lowest placed club still in it.
      const left = out.filter((club) => club !== null);
      left.sort((a, b) => clubs.indexOf(a) - clubs.indexOf(b));
      this.fourUp(
        id,
        [three, fourth!, left[0] ?? null, left[1] ?? null],
        [midweek(38), weekend(39)],
        weekend(40),
      );
    } else if (league === "ENG-3" || league === "ENG-4") {
      this.fourUp(id, clubs, legs(37, 38), weekend(39));
    } else if (league === "ESP-2") {
      this.fourUp(id, clubs, [weekend(38), midweek(38)], [weekend(39), weekend(40)]);
    } else if (league === "ITA-2") {
      const points = new Map(tableIn(this, league).map((row) => [row.clubId, row.points]));
      const gap = (a: string, b: string) => points.get(a)! - points.get(b)!;
      const [three, fourth, five, six, seven, eight] = clubs as [string, ...string[]];
      if (gap(three, fourth!) >= NO_PLAYOFFS) this.winners[id] = three;
      else {
        const out = [
          this.single(id, "first-a", "Preliminary round", weekend(38), five!, eight!),
          this.single(id, "first-b", "Preliminary round", weekend(38), six!, seven!),
        ];
        const left = out.filter((club) => club !== null);
        left.sort((a, b) => clubs.indexOf(a) - clubs.indexOf(b));
        this.fourUp(
          id,
          [three, fourth!, left[0] ?? null, left[1] ?? null],
          [midweek(38), weekend(39)],
          [midweek(39), weekend(40)],
        );
      }
      const survival = `${league}-playout`;
      this.names[survival] = `${name} survival play-off`;
      const [safe, lower] = order.slice(-5) as [string, string];
      if (gap(safe, lower) > NO_PLAYOUT) this.winners[survival] = safe;
      else {
        const stays = this.tie(survival, "tie", "Tie", [weekend(39), midweek(39)], safe, lower);
        if (stays) this.winners[survival] = stays;
      }
    }
  }

  /** In Portugal the third from bottom defends its place against third of the tier below. */
  private defend(country: Country, tier: number): void {
    const league = divisionId(country.id, tier);
    const below = divisionId(country.id, tier + 1);
    const { down, name } = country.divisions[tier - 1]!;
    const id = `${league}-playoffs`;
    this.names[id] = `${name} play-off`;
    const holder = this.ranking(league).at(-down - 1)!;
    const lower = tier + 1 === 3 ? this.ranking("POR-3-up") : this.ranking(below);
    const { up } = country.divisions[tier]!;
    const challenger = this.contenders(tier + 1, lower, up)[0]!;
    const winner = this.tie(id, "tie", "Tie", [weekend(39), midweek(39)], holder, challenger);
    if (winner) this.winners[id] = winner;
  }

  /** The third Portuguese division: two series, then a promotion and a survival phase. */
  private seriesLeague(country: Country): boolean {
    const { name } = country.divisions[2]!;
    const clubs = this.fromNorth(3);
    const half = clubs.length / 2;
    const series = [
      { id: "north", name: "North", clubs: clubs.slice(0, half) },
      { id: "south", name: "South", clubs: clubs.slice(half) },
    ];
    let over = true;
    for (const part of series) {
      const done = this.league(
        `POR-3-${part.id}`,
        `${name}, ${part.name}`,
        part.clubs,
        SERIES.first,
      );
      over = over && done;
    }
    if (!over) return false;
    const tops = series.flatMap((part) => this.ranking(`POR-3-${part.id}`).slice(0, 4));
    const finished = this.league("POR-3-up", `${name}, promotion phase`, tops, SERIES.promotion);
    if (finished) this.winners["POR-3"] = this.ranking("POR-3-up")[0]!;
    for (const part of series) {
      const rest = this.ranking(`POR-3-${part.id}`).slice(4);
      // The better they did, the more points they bring along.
      const carried = Object.fromEntries(rest.map((club, i) => [club, rest.length - i]));
      this.league(
        `POR-3-stay-${part.id}`,
        `${name}, ${part.name}, survival phase`,
        rest,
        SERIES.survival,
        carried,
      );
    }
    return finished;
  }

  /** The clubs of a Portuguese division from north to south. */
  private fromNorth(tier: number): string[] {
    return clubsInDivision("POR", tier, this.setup.clubs)
      .sort((a, b) => (b.latitude ?? 0) - (a.latitude ?? 0) || a.id.localeCompare(b.id))
      .map((club) => club.id);
  }

  /**
   * The fourth: four series, two promotion groups whose winners meet for the title, and ties
   * between the clubs just above the last places to stay up.
   */
  private fourthLeague(name: string): boolean {
    const clubs = this.fromNorth(4);
    const size = clubs.length / FOURTH_SERIES.length;
    const slots = FOURTH.first.slice(0, (size - 1) * 2);
    const done = FOURTH_SERIES.map((series, i) =>
      this.league(
        series.id,
        `${name}, ${series.name}`,
        clubs.slice(i * size, (i + 1) * size),
        slots,
      ),
    );
    if (done.includes(false)) return false;

    const playout = "POR-4-playout";
    this.names[playout] = `${name} survival play-off`;
    const orders = FOURTH_SERIES.map(({ id }) => this.ranking(id));
    orders.forEach((order, i) => {
      // The eleventh of a series meets the twelfth of its neighbour.
      const other = orders[i % 2 === 0 ? i + 1 : i - 1]!;
      this.tie(playout, `tie-${i + 1}`, "Tie", [weekend(36), weekend(37)], order[10]!, other[11]!);
    });

    const finished = FOURTH_GROUPS.map(({ id, name: phase, from }) => {
      const tops = from.flatMap((series) => this.ranking(series.id).slice(0, 2));
      return this.league(id, `${name}, ${phase}`, tops, FOURTH.promotion);
    });
    if (finished.includes(false)) return false;
    const title = "POR-4-playoffs";
    this.names[title] = `${name} title play-off`;
    this.final(
      title,
      weekend(40),
      FOURTH_GROUPS.map(({ id }) => this.ranking(id)[0]!),
    );
    if (this.winners[title]) this.winners["POR-4"] = this.winners[title];
    return Boolean(this.winners[title]);
  }

  /** The fifth: a league in each of the districts the game plays. */
  private districtLeagues(): boolean {
    const clubs = clubsInDivision("POR", 5, this.setup.clubs);
    return DISTRICTS.map(({ id: district, name }) => {
      const id = districtLeague(district);
      const own = clubs.filter((club) => club.district === district).map((club) => club.id);
      const done = this.league(id, `${name} District League`, own, districtDays(own.length));
      if (done) this.winners[id] = this.ranking(id)[0]!;
      return done;
    }).every(Boolean);
  }

  /** Every league of a country, and what is decided after them. */
  leagues(country: Country): void {
    const divisions = divisionsIn(country, this.setup.clubs);
    const over = divisions.map(({ tier, name, matchdays }) => {
      const id = divisionId(country.id, tier);
      this.names[id] = name;
      if (id === "POR-3") return this.seriesLeague(country);
      if (id === "POR-4") return this.fourthLeague(name);
      if (id === "POR-5") return this.districtLeagues();
      const clubs = clubsInDivision(country.id, tier, this.setup.clubs).map((club) => club.id);
      const done = this.league(id, name, clubs, matchdays);
      if (done) this.winners[id] = this.ranking(id)[0]!;
      return done;
    });
    divisions.forEach(({ tier }, index) => {
      if (country.id === "POR") {
        if (tier < 3 && over[index] && over[index + 1]) this.defend(country, tier);
      } else if (tier > 1 && over[index]) this.playoffs(country, tier);
    });
  }

  /** The clubs of some divisions that play in cups: all but the reserve teams. */
  private cupClubs(country: CountryId, ...tiers: number[]): string[] {
    return tiers
      .flatMap((tier) => clubsInDivision(country, tier, this.setup.clubs))
      .map((club) => club.id)
      .filter((club) => !parentOf(club));
  }

  englishCups(country: Country): void {
    const { europe } = this.setup;
    const busy = new Set([...europe.champions, ...europe.europa, ...europe.conference]);
    const top = this.cupClubs("ENG", 1);
    const late = top.filter((club) => busy.has(club));
    const lower = this.cupClubs("ENG", 2, 3, 4);
    this.superCup("super-ENG", country.superCup, [weekend(2)]);
    this.cup("cup-ENG", country.cup, [
      { name: "First round", at: weekend(13), joins: this.cupClubs("ENG", 3, 4, 5), left: 40 },
      { name: "Second round", at: weekend(16), left: 20 },
      { name: "Third round", at: weekend(21), joins: this.cupClubs("ENG", 1, 2), left: 32 },
      { name: "Fourth round", at: weekend(26), left: 16 },
      { name: "Fifth round", at: weekend(29), left: 8 },
      { name: "Quarter-final", at: weekend(32), left: 4 },
      { name: "Semi-final", at: weekend(34), left: 2 },
      { name: "Final", at: weekend(38), left: 1 },
    ]);
    // Clubs in Europe come in at the third round, so how many others are needed varies.
    const others = 32 - late.length;
    const early = top.filter((club) => !busy.has(club));
    const first = others * 2 - early.length;
    this.cup("league-cup-ENG", country.leagueCup!, [
      { name: "Preliminary round", at: weekend(1), joins: lower, left: first * 2 },
      { name: "First round", at: midweek(1), left: first },
      { name: "Second round", at: midweek(3), joins: early, left: others },
      { name: "Third round", at: midweek(6), joins: late, left: 16 },
      { name: "Fourth round", at: midweek(11), left: 8 },
      { name: "Quarter-final", at: midweek(18), left: 4 },
      { name: "Semi-final", at: [midweek(21), midweek(24)], left: 2 },
      { name: "Final", at: weekend(31), left: 1 },
    ]);
  }

  spanishCups(country: Country): void {
    this.superCup("super-ESP", country.superCup, [midweek(24), weekend(25)]);
    const late = this.setup.invited["super-ESP"] ?? [];
    const early = this.cupClubs("ESP", 1, 2, 3).filter((club) => !late.includes(club));
    this.cup("cup-ESP", country.cup, [
      { name: "Second round", at: midweek(11), joins: early, left: 28, host: "weaker" },
      { name: "Last 32", at: midweek(18), joins: late, left: 16, host: "weaker" },
      { name: "Last 16", at: midweek(20), left: 8, host: "weaker" },
      { name: "Quarter-final", at: midweek(21), left: 4, host: "weaker" },
      { name: "Semi-final", at: [midweek(25), midweek(28)], left: 2 },
      { name: "Final", at: weekend(35), left: 1 },
    ]);
  }

  italianCups(country: Country): void {
    const strongest = (clubs: string[]) =>
      [...clubs].sort((a, b) => ratingOf(this.setup, b) - ratingOf(this.setup, a));
    const top = strongest(this.cupClubs("ITA", 1));
    const second = strongest(this.cupClubs("ITA", 2));
    const third = strongest(this.cupClubs("ITA", 3)).slice(0, 4);
    this.superCup("super-ITA", country.superCup, [midweek(18), midweek(19)]);
    const early = [...second.slice(16), ...third];
    const middle = [...top.slice(8), ...second.slice(0, 16)];
    this.cup("cup-ITA", country.cup, [
      { name: "Preliminary round", at: weekend(1), joins: early, left: 4, host: "stronger" },
      { name: "First round", at: weekend(2), joins: middle, left: 16, host: "stronger" },
      { name: "Second round", at: midweek(4), left: 8, host: "stronger" },
      { name: "Last 16", at: midweek(15), joins: top.slice(0, 8), left: 8, host: "stronger" },
      { name: "Quarter-final", at: midweek(25), left: 4, host: "stronger" },
      { name: "Semi-final", at: [midweek(28), midweek(34)], left: 2 },
      { name: "Final", at: midweek(37), left: 1 },
    ]);
  }

  /** Who begins the Portuguese cup: the third and fourth divisions, and 42 district clubs. */
  private firstRound(): string[] {
    const national = this.cupClubs("POR", 3, 4);
    const asked = (this.setup.invited["cup-POR"] ?? []).filter((club) => !national.includes(club));
    const rest = this.cupClubs("POR", 6)
      .filter((club) => !playedDistrict(club))
      .sort((a, b) => ratingOf(this.setup, b) - ratingOf(this.setup, a) || (a < b ? -1 : 1));
    return [...national, ...asked, ...rest.slice(0, DISTRICT_PLACES - asked.length)];
  }

  /** Each district's cup, for its league and the clubs that are just below it. */
  districtCups(): void {
    if (!hasLowerLeagues(this.setup.clubs)) return;
    const clubs = this.cupClubs("POR", 5, 6);
    for (const { id: district, name } of DISTRICTS) {
      const joins = clubs.filter((club) => getClub(club).district === district);
      this.cup(districtCup(district), `${name} District Cup`, [
        { name: "First round", at: weekend(4), joins, left: 16 },
        { name: "Last 16", at: weekend(12), left: 8 },
        { name: "Quarter-final", at: weekend(21), left: 4 },
        { name: "Semi-final", at: weekend(28), left: 2 },
        { name: "Final", at: weekend(40), left: 1 },
      ]);
    }
  }

  portugueseCups(country: Country): void {
    this.superCup("super-POR", country.superCup, [weekend(1)]);
    const top = this.cupClubs("POR", 1);
    const early: CupRound[] = hasLowerLeagues(this.setup.clubs)
      ? [
          { name: "First round", at: weekend(5), joins: this.firstRound(), left: 77 },
          { name: "Second round", at: weekend(6), joins: this.cupClubs("POR", 2), left: 46 },
          { name: "Third round", at: weekend(10), joins: top, left: 32 },
          { name: "Fourth round", at: weekend(14), left: 16 },
        ]
      : [
          { name: "Second round", at: weekend(6), joins: this.cupClubs("POR", 2, 3, 4), left: 28 },
          { name: "Third round", at: weekend(10), left: 14 },
          { name: "Fourth round", at: weekend(14), joins: top, left: 16 },
        ];
    this.cup("cup-POR", country.cup, [
      ...early,
      { name: "Fifth round", at: weekend(17), left: 8 },
      { name: "Quarter-final", at: midweek(25), left: 4 },
      { name: "Semi-final", at: midweek(34), left: 2 },
      { name: "Final", at: weekend(40), left: 1 },
    ]);
    const id = "league-cup-POR";
    this.names[id] = country.leagueCup!;
    this.dates[id] = [11, 20, 21];
    const clubs = this.setup.invited[id] ?? [];
    if (clubs.length < 8) return;
    const last = [0, 1, 2, 3].map((i) =>
      this.single(id, `quarter-${i}`, "Quarter-final", midweek(11), clubs[i]!, clubs[7 - i]!),
    );
    const [one, two, three, four] = last;
    if (!one || !two || !three || !four) return;
    this.final(id, midweek(21), [
      this.single(id, "semi-a", "Semi-final", midweek(20), one, four, true),
      this.single(id, "semi-b", "Semi-final", midweek(20), two, three, true),
    ]);
  }
}

/** The table of a league, of one of its phases, or of a European league phase. */
export function tableIn(
  season: Pick<Season, "fixtures" | "results" | "tables">,
  id: string,
): TableRow[] {
  const table = season.tables[id];
  if (!table) return [];
  const own = season.fixtures.filter(
    (fixture) => fixture.competition === id && fixture.decider === "none" && !isLeg(fixture),
  );
  return buildTable(table.clubs, own, season.results, table.carried);
}

const isLeg = (fixture: Fixture): boolean => fixture.id.endsWith("-leg1");

/** Plays the whole world up to the end of the given week. */
export function playSeason(
  setup: SeasonSetup,
  throughWeek: number,
  overrides: Overrides = {},
  memory: Memory = newMemory(),
): Season {
  const season = new Playing(setup, Math.min(throughWeek, SEASON_WEEKS), overrides, memory);
  const cups: Record<CountryId, (country: Country) => void> = {
    ENG: (country) => season.englishCups(country),
    ESP: (country) => season.spanishCups(country),
    ITA: (country) => season.italianCups(country),
    POR: (country) => season.portugueseCups(country),
  };
  for (const country of COUNTRIES) cups[country.id](country);
  season.districtCups();
  season.superCup(EUROPEAN_SUPER_CUP, "European Super Cup", [midweek(1)]);
  for (const id of Object.keys(EUROPEAN_CUPS) as EuropeanCup[]) season.european(id);
  season.noteTies();
  for (const country of COUNTRIES) season.leagues(country);
  const { results, fixtures, names, winners, tables, dates, entries } = season;
  return { throughWeek, results, fixtures, names, winners, tables, dates, entries };
}

/** Every fixture in a given week, in the order they are played. */
export function fixturesInWeek(season: Season, week: number): Fixture[] {
  return season.fixtures
    .filter((fixture) => fixture.week === week)
    .sort((a, b) => Number(a.midweek ?? false) - Number(b.midweek ?? false));
}

const seasonCache = new Map<string, Season>();
const memories = new Map<string, Memory>();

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
  const world = hashSeed(
    JSON.stringify([setup.clubs, setup.europe, setup.invited, setup.oldOrder, setup.extraTime]),
  );
  const key = `${setup.seed}:${world}:${throughWeek}:${decided}`;
  const cached = seasonCache.get(key);
  if (cached) return cached;
  if (seasonCache.size > 12) seasonCache.clear();
  const id = `${setup.seed}:${world}`;
  if (!memories.has(id) && memories.size > 2) memories.clear();
  const season = playSeason(setup, throughWeek, overrides, remembered(memories, id, newMemory));
  seasonCache.set(key, season);
  return season;
}
