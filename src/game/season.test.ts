import { describe, expect, it } from "vitest";
import { playSeason } from "./competitions";
import { europeanPlaces, nextWorld, tableOf, transferOffers, zonesFor } from "./season";
import {
  COUNTRIES,
  clubsInDivision,
  initialClubStates,
  initialEurope,
  initialSuperCups,
} from "./world";

const table = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];

describe("European places", () => {
  it("sends the top two to the Champions Cup and third plus the cup winner to the Europa Cup", () => {
    expect(europeanPlaces(table, "g")).toEqual({ champions: ["a", "b"], europa: ["c", "g"] });
  });

  it("gives fourth the place when the cup winner already qualified through the league", () => {
    for (const winner of ["a", "b", "c"]) {
      expect(europeanPlaces(table, winner).europa).toEqual(["c", "d"]);
    }
    expect(europeanPlaces(table, "d").europa).toEqual(["c", "d"]);
  });
});

describe("table zones", () => {
  it("marks the title, Europe and relegation in a first division", () => {
    expect(zonesFor(table, 1, null)).toEqual([
      "champion",
      "champions",
      "europa",
      null,
      null,
      null,
      null,
      null,
      "relegation",
      "relegation",
    ]);
  });

  it("marks fourth, or the cup winner, once the cup is decided", () => {
    expect(zonesFor(table, 1, "a")[3]).toBe("europa");
    expect(zonesFor(table, 1, "g")[6]).toBe("europa");
    expect(zonesFor(table, 1, "g")[3]).toBeNull();
    expect(zonesFor(table, 1, "j")[9]).toBe("europa");
  });

  it("marks the title and promotion in a second division, with no relegation", () => {
    const zones = zonesFor(table, 2, null);
    expect(zones.slice(0, 3)).toEqual(["champion", "promotion", null]);
    expect(zones).not.toContain("relegation");
  });
});

describe("the next season", () => {
  const states = initialClubStates();
  const season = playSeason(
    { seed: 11, clubs: states, europe: initialEurope(), superCups: initialSuperCups() },
    40,
  );
  const next = nextWorld(season, states, 11);

  it("swaps two clubs between the divisions of every country", () => {
    expect(next.promoted).toHaveLength(8);
    expect(next.relegated).toHaveLength(8);
    for (const country of COUNTRIES) {
      expect(clubsInDivision(country.id, 1, next.clubs)).toHaveLength(10);
      expect(clubsInDivision(country.id, 2, next.clubs)).toHaveLength(10);
      const first = tableOf(season, states, country.id, 1);
      expect(next.clubs[first.at(-1)!.clubId]?.division).toBe(2);
      const second = tableOf(season, states, country.id, 2);
      expect(next.clubs[second[0]!.clubId]?.division).toBe(1);
    }
  });

  it("takes Europe from the tables and cups, and sets up super cups from the winners", () => {
    expect(next.europe.champions).toHaveLength(8);
    expect(next.europe.europa).toHaveLength(8);
    expect(new Set([...next.europe.champions, ...next.europe.europa]).size).toBe(16);
    for (const country of COUNTRIES) {
      const [champion, other] = next.superCups[`super-${country.id}`]!;
      expect(champion).toBe(season.winners[`${country.id}-1`]);
      expect(other).not.toBe(champion);
    }
    expect(next.superCups["super-europe"]).toEqual([
      season.winners.champions,
      season.winners.europa,
    ]);
  });

  it("offers better players better clubs, and few offers to those who barely played", () => {
    const rating = (id: string) => states[id]!.rating;
    const offers = (overall: number) =>
      transferOffers(1, "cd-elvas", states, {
        overall,
        averageRating: 7,
        appearances: 20,
        reputation: 20,
      });
    const average = (ids: string[]) => ids.reduce((s, id) => s + rating(id), 0) / ids.length;
    expect(offers(75).length).toBeGreaterThan(0);
    expect(average(offers(75))).toBeGreaterThan(average(offers(48)));
    expect(
      transferOffers(1, "cd-elvas", states, {
        overall: 50,
        averageRating: 0,
        appearances: 0,
        reputation: 0,
      }).length,
    ).toBeLessThanOrEqual(1);
  });
});
