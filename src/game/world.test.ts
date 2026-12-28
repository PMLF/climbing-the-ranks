import { describe, expect, it } from "vitest";
import { difference, CLASH, kit, kitsFor, type Kit } from "./clubs/kits";
import { NATIONS } from "./national/nations";
import {
  ABROAD_CLUBS,
  CLUBS,
  COUNTRIES,
  DISTRICTS,
  clubsInDivision,
  getClub,
  initialEurope,
  initialInvited,
  leagueClubs,
  leagueName,
  initialClubStates,
  parentOf,
} from "./world";

const ALL = [...CLUBS, ...ABROAD_CLUBS];

describe("world", () => {
  it("has the real number of clubs in every division", () => {
    const sizes = Object.fromEntries(
      COUNTRIES.map(({ id, divisions }) => [
        id,
        divisions.map(({ tier }) => clubsInDivision(id, tier).length),
      ]),
    );
    expect(sizes).toEqual({
      ENG: [20, 24, 24, 24],
      ESP: [20, 22],
      ITA: [20, 20],
      POR: [18, 18, 20, 56, 66],
    });
    expect(leagueClubs(initialClubStates())).toHaveLength(352);
  });

  it("gives every club a unique id and name, and a short badge name", () => {
    expect(new Set(ALL.map((club) => club.id)).size).toBe(ALL.length);
    expect(new Set(ALL.map((club) => club.name)).size).toBe(ALL.length);
    for (const club of ALL) expect(club.short).toMatch(/^[A-Z]{3}$/);
    for (const { id, divisions } of COUNTRIES) {
      for (const { tier } of divisions) {
        const shorts = clubsInDivision(id, tier).map((club) => club.short);
        expect(new Set(shorts).size, `${id} ${tier}`).toBe(shorts.length);
      }
    }
  });

  it("makes leagues of different strength, as in real life", () => {
    const average = (id: "ENG" | "ESP" | "ITA" | "POR", tier: number) => {
      const clubs = clubsInDivision(id, tier);
      return clubs.reduce((sum, club) => sum + club.rating, 0) / clubs.length;
    };
    expect(average("ENG", 1)).toBeGreaterThan(average("ESP", 1));
    expect(average("ESP", 1)).toBeGreaterThan(average("ITA", 1) - 1);
    expect(average("ITA", 1)).toBeGreaterThan(average("POR", 1));
    for (const { id, divisions } of COUNTRIES) {
      for (const { tier } of divisions.slice(1)) {
        expect(average(id, tier)).toBeLessThan(average(id, tier - 1) - 3);
      }
    }
  });

  it("puts every Portuguese club in a district, and on a map where it can be needed", () => {
    for (const club of CLUBS.filter((entry) => entry.country === "POR")) {
      expect(club.district, club.name).toMatch(/^[a-z-]+$/);
      expect(club.latitude, club.name).toBeGreaterThan(30);
    }
    const sizes = DISTRICTS.map(
      ({ id }) => clubsInDivision("POR", 5).filter((club) => club.district === id).length,
    );
    expect(sizes).toEqual([16, 16, 18, 16]);
    expect(leagueName(getClub("aparecida-de-lousada-fc"))).toBe("Porto District League");
    expect(leagueName(getClub("setubal-sadina"))).toBe("Portuguese Fourth Division");
  });

  it("starts with 36 different clubs in each European competition", () => {
    const { champions, europa, conference } = initialEurope();
    for (const cup of [champions, europa, conference]) expect(cup).toHaveLength(36);
    expect(new Set([...champions, ...europa, ...conference]).size).toBe(108);
    for (const id of [...champions, ...europa, ...conference]) expect(getClub(id).id).toBe(id);
    for (const id of Object.values(initialInvited()).flat()) expect(getClub(id).id).toBe(id);
  });

  it("keeps reserve teams below their club to begin with", () => {
    for (const club of CLUBS) {
      const parent = parentOf(club.id);
      if (parent) expect(club.division).toBeGreaterThan(getClub(parent).division);
    }
    expect(CLUBS.filter((club) => parentOf(club.id)).length).toBeGreaterThan(0);
  });

  it("never uses the name of a well-known real club", () => {
    const real = [
      "Manchester United",
      "Manchester City",
      "Liverpool",
      "Arsenal",
      "Chelsea",
      "Real Madrid",
      "Barcelona",
      "FC Barcelona",
      "Juventus",
      "Inter Milan",
      "Benfica",
      "SL Benfica",
      "Porto",
      "FC Porto",
      "Sporting",
      "Sporting CP",
    ];
    for (const club of ALL) expect(real).not.toContain(club.name);
  });
});

describe("kits", () => {
  it("are read from a short description", () => {
    const parsed = kit("red white stripes black");
    expect(parsed).toMatchObject({ pattern: "stripes" });
    expect(parsed.primary).toMatch(/^#[0-9a-f]{6}$/);
    expect(() => kit("red white zigzag black")).toThrow();
    expect(() => kit("reddish white stripes black")).toThrow();
  });

  it("give every team an away shirt that looks different from the home one", () => {
    for (const team of [...ALL, ...NATIONS]) {
      const same =
        difference(team.home.primary, team.away.primary) < 60 &&
        team.home.pattern === team.away.pattern;
      expect(same, team.name).toBe(false);
    }
  });

  it("never clash in a match, and the home side always wears its own", () => {
    for (const teams of [CLUBS, NATIONS]) {
      for (const home of teams) {
        for (const away of teams) {
          if (home === away) continue;
          const worn = kitsFor(home, away);
          expect(worn.home).toBe(home.home);
          expect(difference(worn.home.primary, worn.away.primary)).toBeGreaterThan(CLASH);
        }
      }
    }
  });

  it("let visitors wear their own shirt when they can", () => {
    const [red, blue] = [kit("red white solid white"), kit("blue white solid white")];
    const white = kit("white red solid white");
    const team = (home: Kit) => ({ home, away: white });
    expect(kitsFor(team(red), team(blue)).away).toBe(blue);
    expect(kitsFor(team(red), team(red)).away).toBe(white);
  });
});
