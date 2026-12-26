import { BREAKS } from "../calendar";
import {
  buildTable,
  roundRobin,
  settle,
  simulateMatch,
  type Fixture,
  type MatchResult,
  type Overrides,
  type SeasonSetup,
  type TableRow,
} from "../competitions";
import { createRng, hashSeed } from "../rng";
import { getNation, NATIONS, type Nation } from "./nations";

/**
 * What a national team plays in one season. As in real life it runs in two-year cycles:
 * one season has the Nations Cup, the next one has qualifying and a summer tournament,
 * which is in turn that of the continent and that of the world.
 *
 * Matches are numbered in order, 1 to 14, across the breaks of the season (see WINDOWS).
 */

export const WINDOWS = [
  { id: "autumn", name: "September and October", afterWeek: BREAKS.autumn, from: 1, to: 4 },
  { id: "november", name: "November", afterWeek: BREAKS.november, from: 5, to: 6 },
  { id: "march", name: "March", afterWeek: BREAKS.march, from: 7, to: 8 },
  { id: "summer", name: "June", afterWeek: BREAKS.summer, from: 9, to: 14 },
] as const;
export type Window = (typeof WINDOWS)[number];
export type WindowId = Window["id"];

export const NATIONS_CUP = "nations-cup";
export const QUALIFYING = "qualifying";
export const FINALS = "finals";
export const FRIENDLY = "friendly";

const CONTINENT: Record<Nation["region"], string> = {
  Europe: "European Finals",
  Africa: "African Finals",
  Americas: "Americas Finals",
  Asia: "Asian Finals",
};

export interface NationalSetup {
  seed: number;
  nationId: string;
  /** The year the season starts in. */
  startYear: number;
  extraTime?: boolean;
}

export interface NationalSeason {
  /** What its matches are settled with. */
  setup: SeasonSetup;
  nationId: string;
  /** The nations in the player's group in the autumn, the player's included. */
  group: string[];
  /** Every match of that group, and every other match of the player's nation. */
  fixtures: Fixture[];
  results: Record<string, MatchResult>;
  names: Record<string, string>;
  /** Whether there is a summer tournament this season. */
  tournament: boolean;
  /** Whether the nation reaches it. */
  qualified: boolean;
  /** The competitions the nation wins. */
  won: string[];
}

export const playsIn = (fixture: Fixture, id: string): boolean =>
  fixture.home === id || fixture.away === id;

const byRating = (a: Nation, b: Nation) => b.rating - a.rating || a.id.localeCompare(b.id);

/** Plays out one national team's season. The same setup and results always give the same. */
export function nationalSeason(setup: NationalSetup, overrides: Overrides = {}): NationalSeason {
  const own = getNation(setup.nationId);
  const seed = hashSeed(setup.seed, "national", setup.startYear);
  const ratings: SeasonSetup = {
    seed,
    clubs: Object.fromEntries(NATIONS.map(({ id, rating }) => [id, { division: 1, rating }])),
    europe: { champions: [], europa: [], conference: [] },
    invited: {},
    extraTime: setup.extraTime,
  };
  const draw = (...what: (string | number)[]) => createRng(hashSeed(seed, ...what));
  const world = (setup.startYear + 1) % 4 !== 0;
  const tournament = setup.startYear % 2 === 1;
  const first = tournament ? QUALIFYING : NATIONS_CUP;
  const finals = world ? "World Finals" : CONTINENT[own.region];
  const results: Record<string, MatchResult> = {};
  const fixtures: Fixture[] = [];
  const won: string[] = [];

  function play(
    step: number,
    competition: string,
    roundName: string,
    home: string,
    away: string,
    decider: Fixture["decider"] = "none",
  ): string {
    const fixture: Fixture = {
      id: `nat-${setup.startYear}-${step}-${home}-${away}`,
      competition,
      week: step,
      roundName,
      home,
      away,
      decider,
    };
    const result =
      overrides[fixture.id] ??
      settle(
        ratings,
        fixture,
        simulateMatch(
          hashSeed(seed, "match", fixture.id),
          getNation(home).rating,
          getNation(away).rating,
        ),
        results,
      );
    results[fixture.id] = result;
    fixtures.push(fixture);
    return result.winner ?? home;
  }

  const table = (ids: string[], from: number) =>
    buildTable(
      ids,
      fixtures.filter((fixture) => fixture.week >= from),
      results,
    ).map((row) => row.clubId);

  // The autumn: a group of four, home and away. Groups keep the old order of matches, so that
  // a season under way does not change; the player's nation is put in turn below.
  const region = NATIONS.filter((nation) => nation.region === own.region).sort(byRating);
  const group = [own.id, ...opponents(own, region, tournament, draw("group"))];
  const rounds = roundRobin(draw("order").shuffle(group), true).map((matches, i) =>
    // The player's nation plays at home and away in turn.
    matches.map(([home, away]): [string, string] =>
      (i % 2 === 0 ? away : home) === own.id ? [away, home] : [home, away],
    ),
  );
  const both = [...rounds, ...rounds.map((r) => r.map(([h, a]) => [a, h] as [string, string]))];
  both.forEach((matches, i) => {
    for (const [home, away] of matches) play(i + 1, first, `Group game ${i + 1}`, home, away);
  });
  const place = table(group, 1).indexOf(own.id);

  // March: something to win or to rescue, or else friendlies.
  const strong = draw("spring").shuffle(
    region.filter((nation) => !group.includes(nation.id)).slice(0, 6),
  );
  const guests = draw("friendly").shuffle(
    NATIONS.filter(
      (nation) =>
        nation.id !== own.id &&
        nation.region !== own.region &&
        Math.abs(nation.rating - own.rating) <= 12,
    ),
  );
  const friendly = (step: number) =>
    play(step, FRIENDLY, "Friendly", ...sides(step, own.id, guests[step - 7]!.id));
  let qualified = tournament && place < 2;
  const [one, two] = [strong[0]!.id, strong[1]!.id];
  if (!tournament && place === 0) {
    const through = play(7, first, "Semi-final", ...sides(7, own.id, one), "single") === own.id;
    const round = through ? "Final" : "Third-place match";
    const winner = play(8, first, round, ...sides(8, own.id, two), "single");
    if (through && winner === own.id) won.push(first);
  } else if (tournament && place === 2) {
    const through =
      play(7, first, "Play-off semi-final", ...sides(7, own.id, one), "single") === own.id;
    if (through) {
      qualified = play(8, first, "Play-off final", ...sides(8, own.id, two), "single") === own.id;
    } else friendly(8);
  } else {
    friendly(7);
    friendly(8);
  }

  if (qualified) {
    const out = new Set(group.filter((id) => id !== own.id && table(group, 1).indexOf(id) > 1));
    playFinals(out);
  }

  /** Groups of four, then knockouts: sixteen nations, or eight on a smaller continent. */
  function playFinals(out: Set<string>): void {
    const near = (world ? [...NATIONS].sort(byRating) : region).filter(
      (nation) => nation.id !== own.id && !out.has(nation.id),
    );
    const size = near.length >= 15 ? 16 : 8;
    // The strongest usually get there, but not always.
    const form = draw("entrants");
    const ranked = near
      .map((nation) => ({ id: nation.id, level: nation.rating + form.int(-5, 5) }))
      .sort((a, b) => b.level - a.level || a.id.localeCompare(b.id))
      .map(({ id }) => id);
    const extra = NATIONS.filter((nation) => nation.region !== own.region).sort(byRating);
    const field = [...ranked, ...extra.map(({ id }) => id)].slice(0, size - 1);
    const entrants = draw("finals").shuffle([own.id, ...field]);
    const groups = Array.from({ length: size / 4 }, (_, i) => entrants.slice(i * 4, i * 4 + 4));
    const tops = groups.map((ids) => {
      roundRobin(ids, true).forEach((matches, i) => {
        for (const [home, away] of matches) play(9 + i, FINALS, `Group game ${i + 1}`, home, away);
      });
      return table(ids, 9).slice(0, 2) as [string, string];
    });
    // Winners meet runners-up of the group next to theirs.
    let alive = [0, 1].flatMap((half) =>
      tops.flatMap((_, i) => (i % 2 === half ? [] : [tops[i ^ 1]![0], tops[i]![1]])),
    );
    let step = 12;
    while (alive.length > 1) {
      const round = { 8: "Quarter-final", 4: "Semi-final", 2: "Final" }[alive.length]!;
      const next: string[] = [];
      for (let i = 0; i < alive.length; i += 2) {
        next.push(play(step, FINALS, round, alive[i]!, alive[i + 1]!, "single"));
      }
      alive = next;
      step += 1;
    }
    if (alive[0] === own.id) won.push(FINALS);
  }

  return {
    setup: ratings,
    nationId: own.id,
    group,
    fixtures: fixtures.filter(
      (fixture) => playsIn(fixture, own.id) || (fixture.week <= 6 && fixture.competition === first),
    ),
    results,
    names: {
      [NATIONS_CUP]: "Nations Cup",
      [QUALIFYING]: `${finals} qualifying`,
      [FINALS]: finals,
      [FRIENDLY]: "International",
    },
    tournament,
    qualified,
    won,
  };
}

/** Home and away in turn. */
const sides = (step: number, own: string, other: string): [string, string] =>
  step % 2 === 0 ? [own, other] : [other, own];

/**
 * Three others for the autumn group. The Nations Cup is played between equals; qualifying
 * draws one nation from each level of the continent.
 */
function opponents(
  own: Nation,
  region: Nation[],
  qualifying: boolean,
  rng: ReturnType<typeof createRng>,
): string[] {
  if (!qualifying) {
    const near = region
      .filter((nation) => nation.id !== own.id)
      .sort((a, b) => Math.abs(a.rating - own.rating) - Math.abs(b.rating - own.rating));
    return rng
      .shuffle(near.slice(0, 6))
      .slice(0, 3)
      .map((nation) => nation.id);
  }
  const pot = (index: number) => Math.min(3, Math.floor((index * 4) / region.length));
  const mine = pot(region.indexOf(own));
  return [0, 1, 2, 3]
    .filter((level) => level !== mine)
    .map((level) => rng.pick(region.filter((_, index) => pot(index) === level)).id);
}

/** The group as it stands after so many matches. */
export function groupTable(season: NationalSeason, played: number): TableRow[] {
  return buildTable(
    season.group,
    season.fixtures.filter((fixture) => fixture.week <= Math.min(6, played)),
    season.results,
  );
}

/** The nation's match with this number, if it has one. */
export function nationalFixture(season: NationalSeason, step: number): Fixture | null {
  return (
    season.fixtures.find((fixture) => fixture.week === step && playsIn(fixture, season.nationId)) ??
    null
  );
}
