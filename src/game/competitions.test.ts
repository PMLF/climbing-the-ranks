import { describe, expect, it } from "vitest";
import { buildTable, getSeason, leagueFixtures, playSeason } from "./competitions";
import { LEAGUE_WEEKS } from "./calendar";
import { chooseQualifiers, clubsInDivision } from "./world";

const qualifiers = chooseQualifiers();

describe("league fixtures", () => {
  const ids = clubsInDivision("POR", 1).map((club) => club.id);
  const fixtures = leagueFixtures(1, "POR-1", ids);

  it("has 90 matches over 18 matchdays, 5 per matchday", () => {
    expect(fixtures).toHaveLength(90);
    for (const week of LEAGUE_WEEKS) {
      expect(fixtures.filter((fixture) => fixture.week === week)).toHaveLength(5);
    }
  });

  it("has every club play once per matchday", () => {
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
  const season = playSeason(7, qualifiers, 40);

  it("is the same for the same seed and different for another", () => {
    expect(playSeason(7, qualifiers, 40).results).toEqual(season.results);
    expect(playSeason(8, qualifiers, 40).results).not.toEqual(season.results);
  });

  it("gives the same early results whether or not later weeks are played", () => {
    const early = playSeason(7, qualifiers, 10);
    for (const [id, result] of Object.entries(early.results))
      expect(season.results[id]).toEqual(result);
  });

  it("finishes every domestic cup with one winner after five rounds", () => {
    for (const country of ["ENG", "ESP", "ITA", "POR"]) {
      const cup = season.knockouts[`cup-${country}`];
      expect(cup?.rounds).toHaveLength(5);
      expect(cup?.rounds.map((round) => round.length)).toEqual([4, 8, 4, 2, 1]);
      expect(cup?.winner).toBeTruthy();
    }
  });

  it("finishes both continental competitions with one winner among qualifiers", () => {
    const main = season.knockouts["continental-main"];
    const shield = season.knockouts["continental-shield"];
    expect(main?.rounds.map((round) => round.length)).toEqual([4, 2, 1]);
    expect(qualifiers.main).toContain(main?.winner);
    expect(qualifiers.shield).toContain(shield?.winner);
  });

  it("decides every knockout match with a winner", () => {
    for (const knockout of Object.values(season.knockouts)) {
      for (const round of knockout.rounds) {
        for (const fixture of round) expect(season.results[fixture.id]?.winner).toBeTruthy();
      }
    }
  });

  it("builds a table where points add up", () => {
    const ids = clubsInDivision("ENG", 1).map((club) => club.id);
    const table = buildTable(ids, season.leagues["ENG-1"] ?? [], season.results);
    expect(table).toHaveLength(10);
    for (const row of table) {
      expect(row.played).toBe(18);
      expect(row.points).toBe(row.won * 3 + row.drawn);
    }
    expect(table.reduce((sum, row) => sum + row.goalsFor, 0)).toBe(
      table.reduce((sum, row) => sum + row.goalsAgainst, 0),
    );
  });

  it("lets stronger leagues beat weaker ones more often (strength shows in results)", () => {
    let eng = 0;
    let por = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = playSeason(seed, qualifiers, 40);
      for (const id of ["continental-main"]) {
        const winner = s.knockouts[id]?.winner ?? "";
        if (winner.includes("lincoln") || winner.includes("exeter")) eng += 1;
        if (winner.includes("evora") || winner.includes("santarem")) por += 1;
      }
    }
    expect(eng).toBeGreaterThan(por);
  });

  it("remembers recent seasons", () => {
    expect(getSeason(3, qualifiers, 5)).toBe(getSeason(3, qualifiers, 5));
  });
});
