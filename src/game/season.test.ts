import { describe, expect, it } from "vitest";
import { playSeason, tableIn, type SeasonSetup } from "./competitions";
import {
  europeanPlaces,
  isOutside,
  nextWorld,
  standings,
  tableIdOf,
  transferOffers,
  zonesOf,
} from "./season";
import {
  CLUBS,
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

const table = Array.from("abcdefghijklmnopqrst");
const first: SeasonSetup = {
  seed: 11,
  clubs: initialClubStates(),
  europe: initialEurope(),
  invited: initialInvited(),
};

describe("European places", () => {
  const england = getCountry("ENG");

  it("adds the cup winners to the places of the league", () => {
    expect(europeanPlaces(england, table, { cup: "m", leagueCup: "n" }, true)).toEqual({
      champions: ["a", "b", "c", "d", "e"],
      europa: ["f", "m"],
      conference: ["n"],
    });
  });

  it("gives the place to the next in the league when a cup winner is already in", () => {
    expect(europeanPlaces(england, table, { cup: "a", leagueCup: "f" }, true)).toEqual({
      champions: ["a", "b", "c", "d", "e"],
      europa: ["f", "g"],
      conference: ["h"],
    });
  });

  it("does not promise the place of a cup that is still being played", () => {
    const places = europeanPlaces(england, table, { cup: null, leagueCup: null }, false);
    expect(places.europa).toEqual(["f"]);
    expect(places.conference).toEqual([]);
  });
});

describe("table zones", () => {
  const season = playSeason(first, 40);
  const zones = (country: "ENG" | "ESP" | "ITA" | "POR", division: number, id?: string) =>
    zonesOf(
      season,
      first.clubs,
      getCountry(country),
      division,
      id ?? divisionId(country, division),
    );
  const count = (list: unknown[], zone: string) => list.filter((entry) => entry === zone).length;

  it("mark the title, Europe and relegation in a first division", () => {
    const england = zones("ENG", 1);
    expect(england.slice(0, 5)).toEqual([
      "champion",
      "champions",
      "champions",
      "champions",
      "champions",
    ]);
    expect(count(england, "relegation")).toBeGreaterThanOrEqual(2);
    expect(zones("POR", 1).slice(-3)).toEqual(["playout", "relegation", "relegation"]);
  });

  it("mark promotion, the play-offs and relegation further down", () => {
    const second = zones("ENG", 2);
    expect(second.slice(0, 9)).toEqual([
      "champion",
      "promotion",
      ...Array<string>(6).fill("playoff"),
      null,
    ]);
    expect(count(second, "relegation")).toBe(3);
    expect(count(zones("ENG", 4), "relegation")).toBe(2);
    expect(zones("ITA", 2).slice(-5)).toEqual([
      "playout",
      "playout",
      "relegation",
      "relegation",
      "relegation",
    ]);
  });

  it("mark the phases of the third Portuguese division", () => {
    const early = zones("POR", 3, "POR-3-north");
    expect(early).toEqual([...Array<string>(4).fill("phase"), ...Array<null>(6).fill(null)]);
    expect(zones("POR", 3, "POR-3-up")).not.toContain("relegation");
    expect(zones("POR", 3, "POR-3-stay-south").slice(-3)).toEqual([
      null,
      "relegation",
      "relegation",
    ]);
  });

  it("follow a club from one phase to the next", () => {
    const club = clubsInDivision("POR", 3, first.clubs)[0]!.id;
    expect(tableIdOf(playSeason(first, 10), first.clubs, club)).toMatch(/^POR-3-(north|south)$/);
    expect(tableIdOf(season, first.clubs, club)).toMatch(/^POR-3-(up|stay-)/);
  });
});

describe("the next season", () => {
  const seasons = [first];
  const worlds = Array.from({ length: 15 }, (_, year) => {
    const setup = seasons.at(-1)!;
    const season = playSeason(setup, 40);
    const next = nextWorld(season, setup.clubs, setup.seed);
    const { clubs, europe, invited } = next;
    seasons.push({ seed: 100 + year, clubs, europe, invited });
    return { setup, season, next };
  });

  it("keeps every division at its size, year after year", () => {
    for (const { next } of worlds) {
      for (const country of COUNTRIES) {
        for (const { tier } of country.divisions) {
          expect(
            clubsInDivision(country.id, tier, next.clubs),
            `${country.id} ${tier}`,
          ).toHaveLength(
            // The fourth Portuguese division grows after 2026/27.
            country.id === "POR" && tier === 4 ? 64 : clubsInDivision(country.id, tier).length,
          );
        }
      }
    }
  });

  it("moves clubs by one division at most, and never the champion down", () => {
    for (const { setup, season, next } of worlds) {
      for (const { id } of CLUBS) {
        const [from, to] = [setup.clubs[id]!.division, next.clubs[id]!.division];
        // Most Portuguese districts have no league in the game, so there is nothing in between.
        const step = getClub(id).country === "POR" && Math.max(from, to) === 6 ? 2 : 1;
        expect(Math.abs(to - from), id).toBeLessThanOrEqual(step);
      }
      for (const country of COUNTRIES) {
        const order = standings(season, country.id, 1);
        expect(next.clubs[order[0]!.clubId]!.division).toBe(1);
        expect(next.clubs[order.at(-1)!.clubId]!.division).toBe(2);
        for (const { tier } of country.divisions.slice(1)) {
          const winner = season.winners[`${divisionId(country.id, tier)}-playoffs`];
          if (country.id !== "POR") expect(next.clubs[winner!]!.division).toBe(tier - 1);
        }
        const [best] = standings(season, country.id, 2).filter((row) => !parentOf(row.clubId));
        expect(next.clubs[best!.clubId]!.division).toBe(1);
      }
    }
  });

  it("keeps reserve teams below their club", () => {
    for (const { next } of worlds) {
      for (const { id } of CLUBS) {
        const parent = parentOf(id);
        if (!parent) continue;
        const [own, above] = [next.clubs[id]!.division, next.clubs[parent]!.division];
        // Below the leagues there is nothing to share.
        if (own < 6) expect(own, id).toBeGreaterThan(above);
      }
    }
  });

  it("fills the three European competitions with 36 different clubs each", () => {
    for (const { season, next } of worlds) {
      const { champions, europa, conference } = next.europe;
      for (const cup of [champions, europa, conference]) expect(cup).toHaveLength(36);
      expect(new Set([...champions, ...europa, ...conference]).size).toBe(108);
      expect(champions).toContain(season.winners.champions);
      expect(champions).toContain(season.winners.europa);
      expect([...champions, ...europa]).toContain(season.winners.conference);
      for (const country of COUNTRIES) {
        const order = tableIn(season, `${country.id}-1`);
        for (const row of order.slice(0, country.europe.champions)) {
          expect(champions).toContain(row.clubId);
        }
      }
    }
  });

  it("invites champions and cup winners to the super cups", () => {
    for (const { season, next } of worlds) {
      for (const { id } of COUNTRIES) {
        const invited = next.invited[`super-${id}`]!;
        expect(new Set(invited).size).toBe(id === "ESP" || id === "ITA" ? 4 : 2);
        expect(invited[0]).toBe(season.winners[`${id}-1`]);
        expect(invited).toContain(season.winners[`cup-${id}`]);
      }
      expect(new Set(next.invited["league-cup-POR"]).size).toBe(8);
      expect(next.invited["super-europe"]).toEqual([
        season.winners.champions,
        season.winners.europa,
      ]);
    }
  });
});

describe("transfer offers", () => {
  const states = first.clubs;
  const offers = (own: string, overall: number, appearances = 20, clubs = states) =>
    transferOffers(
      1,
      own,
      clubs,
      {
        overall,
        averageRating: 7,
        appearances,
        reputation: 20,
        age: 20,
      },
      { free: false, stranded: false },
    );

  it("are better for better players, and few for those who barely played", () => {
    const average = (ids: string[]) =>
      ids.reduce((sum, id) => sum + states[id]!.rating, 0) / ids.length;
    expect(offers("torrense-sc", 75).length).toBeGreaterThan(0);
    expect(average(offers("torrense-sc", 75))).toBeGreaterThan(average(offers("torrense-sc", 52)));
    expect(offers("torrense-sc", 50, 0).length).toBeLessThanOrEqual(1);
  });

  it("always include a club when the player's own has left the leagues", () => {
    const clubs = { ...states, "torrense-sc": { division: 6, rating: 40 } };
    expect(isOutside(clubs, "torrense-sc")).toBe(true);
    expect(isOutside(states, "torrense-sc")).toBe(false);
    const [offer] = offers("torrense-sc", 5, 0, clubs);
    expect(isOutside(clubs, offer!)).toBe(false);
  });
});
