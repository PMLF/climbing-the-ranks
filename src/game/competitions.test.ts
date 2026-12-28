import { describe, expect, it } from "vitest";
import {
  EUROPEAN_CUPS,
  buildTable,
  getSeason,
  leagueFixtures,
  mayGoUp,
  playSeason,
  settle,
  tableIn,
  type Fixture,
  type SeasonSetup,
} from "./competitions";
import {
  COUNTRIES,
  clubsInDivision,
  divisionId,
  getClub,
  getCountry,
  initialClubStates,
  initialEurope,
  initialInvited,
  parentOf,
} from "./world";

const setup = (seed: number): SeasonSetup => ({
  seed,
  clubs: initialClubStates(),
  europe: initialEurope(),
  invited: initialInvited(),
});

describe("league fixtures", () => {
  const ids = clubsInDivision("POR", 1).map((club) => club.id);
  const slots = getCountry("POR").divisions[0]!.matchdays;
  const fixtures = leagueFixtures(1, "POR-1", ids, slots);

  it("has every pair meet twice, once at home each, over 34 matchdays", () => {
    expect(fixtures).toHaveLength(306);
    expect(slots).toHaveLength(34);
    for (const home of ids) {
      for (const away of ids) {
        if (home === away) continue;
        expect(fixtures.filter((f) => f.home === home && f.away === away)).toHaveLength(1);
      }
    }
  });
});

describe("home and away", () => {
  it.each([4, 10, 18, 20, 24])("come in turn in a league of %s", (size) => {
    const ids = Array.from({ length: size }, (_, i) => `c${i}`);
    const slots = Array.from({ length: 2 * (size - 1) }, (_, week) => ({ week }));
    const fixtures = leagueFixtures(3, "L", ids, slots as never);
    for (const id of ids) {
      const homes = fixtures
        .filter((f) => f.home === id || f.away === id)
        .map((f) => f.home === id);
      const run = homes.map((_, i) => homes.slice(i, i + 4));
      // Never four in a row at home, or away.
      for (const four of run.filter(({ length }) => length === 4)) {
        expect(new Set(four).size, `${id}: ${homes.join()}`).toBe(2);
      }
      const half = homes.slice(0, size - 1).filter(Boolean).length;
      expect(Math.abs(half - (size - 1) / 2)).toBeLessThan(1);
    }
  });

  it("leave a season begun before that as it was", () => {
    const ids = ["a", "b", "c", "d"];
    const slots = Array.from({ length: 6 }, (_, week) => ({ week })) as never;
    expect(leagueFixtures(3, "L", ids, slots, true)).not.toEqual(
      leagueFixtures(3, "L", ids, slots),
    );
  });
});

describe("a season", () => {
  const season = playSeason(setup(7), 40);
  const of = (id: string) => season.fixtures.filter((fixture) => fixture.competition === id);
  const rounds = (id: string) => {
    const counts = new Map<string, number>();
    for (const { roundName } of of(id)) {
      const round = roundName.split(",")[0]!;
      counts.set(round, (counts.get(round) ?? 0) + 1);
    }
    return Object.fromEntries(counts);
  };

  it("never asks a club to play twice on the same day, even when a cup tie falls on a matchday", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const days = new Set<string>();
      for (const { home, away, week, midweek, id } of playSeason(setup(seed), 40).fixtures) {
        for (const club of [home, away]) {
          const day = `${club} ${week} ${midweek ?? false}`;
          expect(days.has(day), `${id}: ${day}`).toBe(false);
          days.add(day);
        }
      }
    }
  });

  it("is the same for the same setup and different for another", () => {
    expect(playSeason(setup(7), 40).results).toEqual(season.results);
    expect(playSeason(setup(8), 40).results).not.toEqual(season.results);
  });

  it("gives the same early results whether or not later weeks are played", () => {
    for (const week of [1, 12, 21, 37, 39]) {
      const early = playSeason(setup(7), week);
      for (const [id, result] of Object.entries(early.results)) {
        expect(season.results[id]).toEqual(result);
      }
      expect(Object.keys(early.results)).toHaveLength(
        season.fixtures.filter((fixture) => fixture.week <= week).length,
      );
    }
  });

  it("gives the same answers from memory as when worked out again", () => {
    const decided = { [of("ENG-1")[0]!.id]: { home: 9, away: 0 } };
    getSeason(setup(7), 40);
    expect(getSeason(setup(7), 40, decided)).toEqual(playSeason(setup(7), 40, decided));
    expect(getSeason(setup(3), 5)).toBe(getSeason(setup(3), 5));
  });

  it("plays each league as many times as in real life", () => {
    const games = { "ENG-1": 38, "ENG-2": 46, "ENG-3": 46, "ENG-4": 46, "ESP-1": 38 };
    const more = { "ESP-2": 42, "ITA-1": 38, "ITA-2": 38, "POR-1": 34, "POR-2": 34 };
    for (const [id, played] of Object.entries({ ...games, ...more })) {
      const table = tableIn(season, id);
      for (const row of table) {
        expect(row.played, id).toBe(played);
        expect(row.points).toBe(row.won * 3 + row.drawn);
      }
      expect(season.winners[id]).toBe(table[0]?.clubId);
    }
  });

  it("splits the third Portuguese division in two, then in a promotion and a survival phase", () => {
    const north = tableIn(season, "POR-3-north");
    const south = tableIn(season, "POR-3-south");
    for (const series of [north, south]) {
      expect(series).toHaveLength(10);
      expect(series[0]!.played).toBe(18);
    }
    const latitude = (id: string) => getClub(id).latitude!;
    expect(Math.min(...north.map((row) => latitude(row.clubId)))).toBeGreaterThanOrEqual(
      Math.max(...south.map((row) => latitude(row.clubId))),
    );
    const up = tableIn(season, "POR-3-up");
    expect(up).toHaveLength(8);
    expect(up[0]!.played).toBe(14);
    expect(new Set(up.map((row) => row.clubId))).toEqual(
      new Set([...north.slice(0, 4), ...south.slice(0, 4)].map((row) => row.clubId)),
    );
    const survival = tableIn(season, "POR-3-stay-north");
    expect(survival).toHaveLength(6);
    expect(season.tables["POR-3-stay-north"]!.carried![north[4]!.clubId]).toBe(6);
    expect(season.tables["POR-3-stay-north"]!.carried![north[9]!.clubId]).toBe(1);
  });

  it("plays the cups by the real rounds", () => {
    expect(rounds("cup-ENG")).toEqual({
      "First round": 40,
      "Second round": 20,
      "Third round": 32,
      "Fourth round": 16,
      "Fifth round": 8,
      "Quarter-final": 4,
      "Semi-final": 2,
      Final: 1,
    });
    expect(rounds("league-cup-ENG")).toMatchObject({
      "Third round": 16,
      "Fourth round": 8,
      "Quarter-final": 4,
      "Semi-final": 4,
      Final: 1,
    });
    expect(rounds("cup-ESP")).toMatchObject({ "Last 32": 16, "Semi-final": 4, Final: 1 });
    expect(rounds("cup-ITA")).toEqual({
      "Preliminary round": 4,
      "First round": 16,
      "Second round": 8,
      "Last 16": 8,
      "Quarter-final": 4,
      "Semi-final": 4,
      Final: 1,
    });
    expect(rounds("cup-POR")).toEqual({
      "First round": 36,
      "Second round": 46,
      "Third round": 32,
      "Fourth round": 16,
      "Fifth round": 8,
      "Quarter-final": 4,
      "Semi-final": 2,
      Final: 1,
    });
    expect(rounds("league-cup-POR")).toEqual({ "Quarter-final": 4, "Semi-final": 2, Final: 1 });
    for (const id of ["super-ESP", "super-ITA"]) {
      expect(rounds(id)).toEqual({ "Semi-final": 2, Final: 1 });
    }
    for (const id of ["super-ENG", "super-POR", "super-europe"]) expect(of(id)).toHaveLength(1);
  });

  it("keeps clubs out of the English league cup until their round", () => {
    const { entries } = season;
    const busy = new Set(Object.values(initialEurope()).flat());
    for (const { id } of clubsInDivision("ENG", 1)) {
      expect(entries["league-cup-ENG"]![id]).toBe(busy.has(id) ? 6 : 3);
      expect(entries["cup-ENG"]![id]).toBe(21);
    }
  });

  it("leaves reserve teams out of the cups", () => {
    for (const { id } of COUNTRIES) {
      for (const { home, away } of of(`cup-${id}`)) {
        expect(parentOf(home)).toBeFalsy();
        expect(parentOf(away)).toBeFalsy();
      }
    }
  });

  for (const id of Object.keys(EUROPEAN_CUPS) as (keyof typeof EUROPEAN_CUPS)[]) {
    it(`runs the ${id} cup from a league phase of 36 to a final`, () => {
      const games = id === "conference" ? 6 : 8;
      const table = tableIn(season, id);
      expect(table).toHaveLength(36);
      for (const row of table) expect(row.played).toBe(games);
      expect(rounds(id)).toEqual({
        "League phase": games * 18,
        "Play-off": 16,
        "Last 16": 16,
        "Quarter-final": 8,
        "Semi-final": 4,
        Final: 1,
      });
      const inRound = (name: string) =>
        new Set(of(id).flatMap((f) => (f.roundName.startsWith(name) ? [f.home, f.away] : [])));
      const places = (from: number, to: number) => table.slice(from, to).map((row) => row.clubId);
      expect(inRound("Play-off")).toEqual(new Set(places(8, 24)));
      for (const club of places(0, 8)) expect(inRound("Last 16")).toContain(club);
      expect(places(0, 24)).toContain(season.winners[id]);
      expect(of(id).at(-1)).toMatchObject({ roundName: "Final", neutral: true });
    });
  }

  it("sends the right places to the play-offs of each league", () => {
    const placed = (league: string, id: string) => {
      const country = COUNTRIES.find((entry) => league.startsWith(entry.id))!;
      const tier = Number(league.at(-1));
      const eligible = tableIn(season, league)
        .map((row) => row.clubId)
        .filter((club) => mayGoUp(setup(7).clubs, club, tier - 1));
      expect(league).toBe(divisionId(country.id, tier));
      return [...new Set(of(id).flatMap((f) => [f.home, f.away]))]
        .map((club) => eligible.indexOf(club) + 1)
        .sort((a, b) => a - b);
    };
    expect(placed("ENG-2", "ENG-2-playoffs")).toEqual([3, 4, 5, 6, 7, 8]);
    expect(placed("ENG-3", "ENG-3-playoffs")).toEqual([3, 4, 5, 6]);
    expect(placed("ENG-4", "ENG-4-playoffs")).toEqual([4, 5, 6, 7]);
    expect(placed("ESP-2", "ESP-2-playoffs")).toEqual([3, 4, 5, 6]);
    expect(rounds("ENG-2-playoffs")).toEqual({ Eliminator: 2, "Semi-final": 4, Final: 1 });
    expect(rounds("ESP-2-playoffs")).toEqual({ "Semi-final": 4, Final: 2 });
    for (const id of ["POR-1-playoffs", "POR-2-playoffs"]) expect(rounds(id)).toEqual({ Tie: 2 });
    const holder = tableIn(season, "POR-1").at(-3)!.clubId;
    expect(of("POR-1-playoffs")[0]!.away).toBe(holder);
  });

  it("skips the Italian play-offs and the survival tie when the gaps are too big", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const played = playSeason(setup(seed), 40);
      const table = tableIn(played, "ITA-2");
      const has = (id: string) => played.fixtures.some((f) => f.competition === id);
      const clear = table[2]!.points - table[3]!.points >= 14;
      const settled = table.at(-5)!.points - table.at(-4)!.points > 4;
      expect(has("ITA-2-playoffs")).toBe(!clear);
      expect(has("ITA-2-playout")).toBe(!settled);
      expect(played.winners["ITA-2-playoffs"]).toBeTruthy();
      expect(played.winners["ITA-2-playout"]).toBeTruthy();
      seen.add(`${settled}`);
    }
    expect(seen.size).toBe(2);
  });

  it("decides a two-legged tie on both matches together, with penalties if level", () => {
    const [X, Y] = ["man-ufc", "torrense-sc"];
    const first = { id: "a", home: X, away: Y, decider: "none" } as Fixture;
    const second = {
      id: "b",
      home: Y,
      away: X,
      decider: "second-leg",
      firstLeg: "a",
    } as Fixture;
    const results = { [first.id]: { home: 3, away: 0 } };
    // y lost the first leg 3-0, so winning the second 1-0 is not enough.
    expect(settle(setup(1), second, { home: 1, away: 0 }, results).winner).toBe(X);
    const level = settle(setup(1), second, { home: 3, away: 0 }, results);
    expect(level.penalties).toBeDefined();
    expect([X, Y]).toContain(level.winner);
  });

  it("adds points brought along from an earlier phase", () => {
    const table = buildTable(["a", "b"], [], {}, { b: 3 });
    expect(table.map((row) => [row.clubId, row.points])).toEqual([
      ["b", 3],
      ["a", 0],
    ]);
  });

  it("lets stronger leagues win Europe more often", () => {
    const wins = { ENG: 0, POR: 0 };
    for (let seed = 1; seed <= 40; seed++) {
      const { country } = getClub(playSeason(setup(seed), 40).winners.champions!);
      if (country === "ENG" || country === "POR") wins[country] += 1;
    }
    expect(wins.ENG).toBeGreaterThan(wins.POR);
  });
});
