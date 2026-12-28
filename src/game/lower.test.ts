import { describe, expect, it } from "vitest";
import { playSeason, tableIn, type Season, type SeasonSetup } from "./competitions";
import { newGame, startNextSeason } from "./game";
import { districtDown, fallers } from "./lower";
import { choices, playSeason as playThrough } from "./playthrough";
import { overallRating } from "./player";
import { leagueOf, nextWorld, standings, tableIdOf, zonesOf } from "./season";
import { seasonFor } from "./seasonData";
import { saveSchema, type Save } from "./state";
import { clubCompetitions, competitionRuns, seasonSummary, tableOfClub } from "./views";
import {
  belowFourth,
  CLUBS,
  clubsInDivision,
  DISTRICTS,
  districtCup,
  districtLeague,
  FOURTH_GROUPS,
  FOURTH_SERIES,
  getClub,
  getCountry,
  hasLowerLeagues,
  initialClubStates,
  initialEurope,
  initialInvited,
  leagueClubs,
  type ClubStates,
} from "./world";

const first: SeasonSetup = {
  seed: 11,
  clubs: initialClubStates(),
  europe: initialEurope(),
  invited: initialInvited(),
  extraTime: true,
};
const season = playSeason(first, 40);
const order = (id: string, of: Season = season) => tableIn(of, id).map((row) => row.clubId);
const tier = (states: ClubStates, id: string) => states[id]!.division;
const portugal = getCountry("POR");

describe("the fourth Portuguese division", () => {
  it("is played in the four series of 2026/27, from north to south", () => {
    for (const { id } of FOURTH_SERIES) {
      expect(order(id)).toHaveLength(14);
      for (const row of tableIn(season, id)) expect(row.played).toBe(26);
    }
    expect(order("POR-4-a")).toContain("braganca-brigantina-gd");
    expect(order("POR-4-b")).toContain("aveiro-beira-ria");
    expect(order("POR-4-c")).toContain("elvas-alentejano-cad");
    expect(order("POR-4-d")).toContain("setubal-sadina");
  });

  it("sends the first two of each series to a promotion group, and the group winners to a final", () => {
    for (const { id, from } of FOURTH_GROUPS) {
      const tops = from.flatMap((series) => order(series.id).slice(0, 2));
      expect([...order(id)].sort()).toEqual([...tops].sort());
      for (const row of tableIn(season, id)) expect(row.played).toBe(6);
    }
    const final = season.fixtures.find((fixture) => fixture.id === "POR-4-playoffs-final")!;
    expect([final.home, final.away]).toEqual(FOURTH_GROUPS.map(({ id }) => order(id)[0]));
    expect(final.neutral).toBe(true);
    expect(standings(season, "POR", 4)[0]!.clubId).toBe(season.winners["POR-4"]);
    expect(standings(season, "POR", 4)).toHaveLength(56);
  });

  it("drops the last two of each series and the four that lose the ties for survival", () => {
    const ties = season.fixtures.filter(({ competition }) => competition === "POR-4-playout");
    expect(ties).toHaveLength(8);
    const inTies = new Set(ties.flatMap(({ home, away }) => [home, away]));
    const expected = FOURTH_SERIES.flatMap(({ id }) => order(id).slice(10, 12));
    expect([...inTies].sort()).toEqual(expected.sort());
    const out = fallers(season);
    expect(new Set(out).size).toBe(12);
    for (const { id } of FOURTH_SERIES)
      expect(out).toEqual(expect.arrayContaining(order(id).slice(-2)));
    const next = nextWorld(season, first.clubs, first.seed);
    const reserves = out.filter((id) => tier(next.clubs, id) === 4);
    expect(reserves.length).toBeLessThanOrEqual(1);
    for (const id of out) {
      if (!reserves.includes(id)) expect(tier(next.clubs, id), id).toBe(belowFourth(id));
    }
  });

  it("marks its places in the table, and follows a club into the promotion phase", () => {
    const series = zonesOf(season, first.clubs, portugal, 4, "POR-4-a");
    expect(series).toEqual([
      ...["phase", "phase"],
      ...Array<null>(8).fill(null),
      ...["playout", "playout", "relegation", "relegation"],
    ]);
    const group = zonesOf(season, first.clubs, portugal, 4, "POR-4-up-north");
    expect(group.filter((zone) => zone === "promotion")).toHaveLength(2);
    const top = order("POR-4-a")[0]!;
    expect(tableIdOf(playSeason(first, 20), first.clubs, top)).toBe("POR-4-a");
    expect(tableIdOf(season, first.clubs, top)).toBe("POR-4-up-north");
  });

  it("grows to 64 clubs the year after, with thirty matchdays and twenty going down", () => {
    const { clubs, europe, invited } = nextWorld(season, first.clubs, first.seed);
    const second = playSeason({ seed: 12, clubs, europe, invited, extraTime: true }, 40);
    for (const { id } of FOURTH_SERIES) {
      expect(order(id, second)).toHaveLength(16);
      for (const row of tableIn(second, id)) expect(row.played).toBe(30);
    }
    expect(new Set(fallers(second)).size).toBe(20);
  });
});

describe("the district leagues", () => {
  it("have the size and the number of matchdays of the real ones", () => {
    const played = DISTRICTS.map(({ id }) => {
      const table = tableIn(season, districtLeague(id));
      return [table.length, table[0]!.played];
    });
    expect(played).toEqual([
      [16, 30],
      [16, 30],
      [18, 34],
      [16, 30],
    ]);
  });

  it("never ask a club to play twice on one day", () => {
    const seen = new Set<string>();
    const local = new Set(clubsInDivision("POR", 5).map((club) => club.id));
    for (const { home, away, week, midweek = false } of season.fixtures) {
      for (const club of [home, away].filter((id) => local.has(id))) {
        const day = `${club} ${week} ${midweek}`;
        expect(seen.has(day), day).toBe(false);
        seen.add(day);
      }
    }
  });

  it("have a cup each, for clubs of that district only", () => {
    for (const { id } of DISTRICTS) {
      const ties = season.fixtures.filter(({ competition }) => competition === districtCup(id));
      for (const { home, away } of ties) {
        expect([getClub(home).district, getClub(away).district]).toEqual([id, id]);
      }
      expect(ties.filter(({ roundName }) => roundName === "Last 16")).toHaveLength(8);
      expect(ties.at(-1)!.roundName).toBe("Final");
      expect(getClub(season.winners[districtCup(id)]!).district).toBe(id);
    }
  });

  it("send their champion up, and lose more clubs the more fall to them", () => {
    let setup = first;
    for (let year = 0; year < 12; year++) {
      const played = playSeason(setup, 40);
      const next = nextWorld(played, setup.clubs, setup.seed);
      for (const { id } of DISTRICTS) {
        const league = order(districtLeague(id), played);
        const zones = zonesOf(played, setup.clubs, portugal, 5, districtLeague(id));
        const up = league.filter((club) => tier(next.clubs, club) === 4);
        expect(up.length, id).toBeLessThanOrEqual(1);
        const promoted = zones.findIndex((zone) => zone === "champion" || zone === "promotion");
        if (up[0]) expect(league[promoted]).toBe(up[0]);
        expect(zones.filter((zone) => zone === "relegation")).toHaveLength(
          districtDown(played, id),
        );
        const own = clubsInDivision("POR", 5, next.clubs).filter((club) => club.district === id);
        expect(own).toHaveLength(league.length);
      }
      expect(clubsInDivision("POR", 4, next.clubs)).toHaveLength(64);
      const { clubs, europe, invited } = next;
      setup = { seed: 200 + year, clubs, europe, invited, extraTime: true };
    }
  });

  it("send clubs to the Portuguese cup, each cup winner first", () => {
    const next = nextWorld(season, first.clubs, first.seed);
    const asked = next.invited["cup-POR"]!;
    expect(asked).toHaveLength(8);
    for (const { id } of DISTRICTS) expect(asked).toContain(season.winners[districtCup(id)]);
    const entered = season.fixtures.filter(
      ({ competition, roundName }) => competition === "cup-POR" && roundName === "First round",
    );
    const clubs = new Set(entered.flatMap(({ home, away }) => [home, away]));
    for (const id of first.invited["cup-POR"]!) expect(clubs).toContain(id);
  });
});

describe("a career in a district", () => {
  const club = "bombarral-escolar-sc";
  const save = newGame(choices("CM"), club, 4);

  it("starts from less, and in the club's own league", () => {
    const higher = newGame(choices("CM"), "torrense-sc", 4);
    expect(overallRating(save.player)).toBeLessThan(overallRating(higher.player) - 6);
    expect(tableOfClub(save, club)!.name).toBe("Leiria District League");
    expect(tableOfClub(save, club)!.rows).toHaveLength(16);
    expect(clubCompetitions(save, club)).toEqual(["Leiria District League", "Leiria District Cup"]);
  });

  it("can be played for a whole season, and ends in a place of that league", () => {
    const done = playThrough(save);
    const summary = seasonSummary(done);
    expect(summary.divisionName).toBe("Leiria District League");
    expect(summary.clubs).toBe(16);
    expect(done.history[0]!.position).toBe(summary.position);
    expect(competitionRuns(done).map((run) => run.name)).toContain("Leiria District Cup");
    expect(leagueOf(seasonFor(done, 40), done.clubStates, club)).toHaveLength(16);
    expect(saveSchema.safeParse(done).success).toBe(true);
  });
});

describe("a career from before the lower leagues", () => {
  /** The clubs there used to be under the third division. */
  const OLD = [
    ...["aveiro-beira-ria", "sanjoanino-ad", "amadora-1-o-dezembrista", "salgueiro-vidal"],
    ...["anadiense-fc", "oliveira-hospitalense", "vila-verde-minhoto", "barreiro-fabril"],
    ...["amora-azul", "montalegrense-cdc", "setubal-sadina", "olhao-rubro-negro"],
  ];
  const states: ClubStates = Object.fromEntries(
    CLUBS.filter(
      (club) => club.country !== "POR" || club.division < 4 || OLD.includes(club.id),
    ).map((club) => [
      club.id,
      { division: OLD.includes(club.id) ? 4 : club.division, rating: club.rating },
    ]),
  );
  // One of them had come up, in place of a club of the third.
  states["setubal-sadina"]!.division = 3;
  states["sernache-vitoria"]!.division = 4;
  const invited = initialInvited();
  delete invited["cup-POR"];

  it("ends its season as it began", () => {
    expect(hasLowerLeagues(states)).toBe(false);
    const old = playSeason({ ...first, clubs: states, invited }, 40);
    expect(Object.keys(old.tables).filter((id) => /^POR-[45]/.test(id))).toEqual([]);
    const second = old.fixtures.filter(
      ({ competition, roundName }) => competition === "cup-POR" && roundName === "Second round",
    );
    expect(second).toHaveLength(18);
    expect(leagueClubs(states).filter((club) => club.country === "POR")).toHaveLength(56);
  });

  it("finds the lower leagues complete in the next", () => {
    const old = playSeason({ ...first, clubs: states, invited }, 40);
    const next = nextWorld(old, states, 7);
    expect(hasLowerLeagues(next.clubs)).toBe(true);
    const size = (division: number) => clubsInDivision("POR", division, next.clubs).length;
    expect([1, 2, 3, 4, 5].map(size)).toEqual([18, 18, 20, 64, 66]);
    for (const { id } of DISTRICTS) {
      expect(
        clubsInDivision("POR", 5, next.clubs).filter((club) => club.district === id).length % 2,
      ).toBe(0);
    }
    const down = standings(old, "POR", 3).slice(-4);
    for (const { clubId } of down) expect(tier(next.clubs, clubId)).toBe(4);
  });

  it("goes on through the summer", () => {
    const save: Save = {
      ...newGame(choices("CM"), "torrense-sc", 4),
      clubStates: states,
      invited,
    };
    const done = playThrough(save);
    const next = startNextSeason(done, done.offers[0] ?? done.clubId);
    expect(next.season).toBe(1);
    expect(hasLowerLeagues(next.clubStates)).toBe(true);
    expect(saveSchema.safeParse(next).success).toBe(true);
  });
});
