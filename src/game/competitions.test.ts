import { describe, expect, it } from "vitest";
import {
  CUP_WEEKS,
  EUROPEAN_FINAL_WEEK,
  LEAGUE_PHASE_WEEKS,
  LEAGUE_WEEKS,
  PLAYOFF_WEEKS,
  SEMI_FINAL_WEEKS,
} from "./calendar";
import {
  buildTable,
  getSeason,
  leagueFixtures,
  playSeason,
  settle,
  type Fixture,
  type SeasonSetup,
} from "./competitions";
import { clubsInDivision, initialClubStates, initialEurope, initialSuperCups } from "./world";

const setup = (seed: number): SeasonSetup => ({
  seed,
  clubs: initialClubStates(),
  europe: initialEurope(),
  superCups: initialSuperCups(),
});

describe("calendar", () => {
  it("never asks a club to play two matches in one week", () => {
    const europe = [
      ...LEAGUE_PHASE_WEEKS,
      ...PLAYOFF_WEEKS,
      ...SEMI_FINAL_WEEKS,
      EUROPEAN_FINAL_WEEK,
    ];
    const all = [1, 2, ...LEAGUE_WEEKS, ...CUP_WEEKS, ...europe];
    expect(new Set(all).size).toBe(all.length);
    expect(Math.max(...all)).toBeLessThanOrEqual(40);
  });
});

describe("league fixtures", () => {
  const ids = clubsInDivision("POR", 1).map((club) => club.id);
  const fixtures = leagueFixtures(1, "POR-1", ids);

  it("has 90 matches over 18 matchdays, each club once a matchday", () => {
    expect(fixtures).toHaveLength(90);
    for (const week of LEAGUE_WEEKS) {
      const clubs = fixtures.filter((f) => f.week === week).flatMap((f) => [f.home, f.away]);
      expect(new Set(clubs).size).toBe(10);
    }
  });

  it("has every pair meet twice, once at home each", () => {
    for (const home of ids) {
      for (const away of ids) {
        if (home === away) continue;
        expect(fixtures.filter((f) => f.home === home && f.away === away)).toHaveLength(1);
      }
    }
  });
});

describe("a season", () => {
  const season = playSeason(setup(7), 40);
  const of = (id: string) => season.fixtures.filter((fixture) => fixture.competition === id);

  it("is the same for the same setup and different for another", () => {
    expect(playSeason(setup(7), 40).results).toEqual(season.results);
    expect(playSeason(setup(8), 40).results).not.toEqual(season.results);
  });

  it("gives the same early results whether or not later weeks are played", () => {
    const early = playSeason(setup(7), 12);
    for (const [id, result] of Object.entries(early.results)) {
      expect(season.results[id]).toEqual(result);
    }
  });

  it("finishes every domestic cup after five rounds", () => {
    for (const country of ["ENG", "ESP", "ITA", "POR"]) {
      const byWeek = CUP_WEEKS.map((w) => of(`cup-${country}`).filter((f) => f.week === w).length);
      expect(byWeek).toEqual([4, 8, 4, 2, 1]);
      expect(season.winners[`cup-${country}`]).toBeTruthy();
    }
  });

  it("opens with a super cup in each country and one for Europe", () => {
    for (const id of ["super-ENG", "super-ESP", "super-ITA", "super-POR", "super-europe"]) {
      expect(of(id)).toHaveLength(1);
      expect(season.winners[id]).toBeTruthy();
    }
    expect(of("super-europe")[0]?.week).toBe(2);
  });

  for (const id of ["champions", "europa"]) {
    it(`runs the ${id} competition like the Champions League with eight clubs`, () => {
      const fixtures = of(id);
      const phase = fixtures.filter((f) => f.roundName.startsWith("League phase"));
      expect(phase).toHaveLength(24);
      const entrants = id === "champions" ? setup(7).europe.champions : setup(7).europe.europa;
      const table = buildTable(entrants, phase, season.results);
      for (const row of table) expect(row.played).toBe(6);

      const playoffs = fixtures.filter((f) => f.roundName.startsWith("Play-off"));
      expect(playoffs).toHaveLength(4);
      const inPlayoffs = new Set(playoffs.flatMap((f) => [f.home, f.away]));
      expect([...inPlayoffs].sort()).toEqual(
        table
          .slice(2, 6)
          .map((r) => r.clubId)
          .sort(),
      );

      const semis = fixtures.filter((f) => f.roundName.startsWith("Semi-final"));
      expect(semis).toHaveLength(4);
      const inSemis = new Set(semis.flatMap((f) => [f.home, f.away]));
      for (const row of table.slice(0, 2)) expect(inSemis).toContain(row.clubId);
      for (const row of table.slice(6)) expect(inSemis).not.toContain(row.clubId);

      expect(fixtures.filter((f) => f.roundName === "Final")).toHaveLength(1);
      expect(entrants).toContain(season.winners[id]);
    });
  }

  it("decides a two-legged tie on both matches together, with penalties if level", () => {
    const first = { id: "a", home: "x", away: "y", decider: "none" } as Fixture;
    const second = {
      id: "b",
      home: "y",
      away: "x",
      decider: "second-leg",
      firstLeg: "a",
    } as Fixture;
    const results = { [first.id]: { home: 3, away: 0 } };
    // y lost the first leg 3-0, so winning the second 1-0 is not enough.
    expect(settle(setup(1), second, { home: 1, away: 0 }, results).winner).toBe("x");
    const level = settle(setup(1), second, { home: 3, away: 0 }, results);
    expect(level.penalties).toBeDefined();
    expect(["x", "y"]).toContain(level.winner);
  });

  it("builds league tables where points add up", () => {
    const ids = clubsInDivision("ENG", 1).map((club) => club.id);
    const table = buildTable(ids, of("ENG-1"), season.results);
    for (const row of table) {
      expect(row.played).toBe(18);
      expect(row.points).toBe(row.won * 3 + row.drawn);
    }
    expect(season.winners["ENG-1"]).toBe(table[0]?.clubId);
  });

  it("lets stronger leagues win Europe more often", () => {
    let english = 0;
    let portuguese = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const winner = playSeason(setup(seed), 40).winners.champions ?? "";
      if (setup(seed).clubs[winner] && /lincoln|exeter/.test(winner)) english += 1;
      if (/evora|santarem/.test(winner)) portuguese += 1;
    }
    expect(english).toBeGreaterThan(portuguese);
  });

  it("remembers recent seasons", () => {
    expect(getSeason(setup(3), 5)).toBe(getSeason(setup(3), 5));
  });
});
