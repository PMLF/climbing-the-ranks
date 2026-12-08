import { describe, expect, it } from "vitest";
import { CLUBS, COUNTRIES, shortName, initialEurope, clubsInDivision, getClub } from "./world";

describe("world", () => {
  it("has four countries with 20 clubs each, 10 per division", () => {
    expect(CLUBS).toHaveLength(80);
    for (const country of COUNTRIES) {
      expect(clubsInDivision(country.id, 1)).toHaveLength(10);
      expect(clubsInDivision(country.id, 2)).toHaveLength(10);
    }
  });

  it("gives every club a unique id and name", () => {
    expect(new Set(CLUBS.map((club) => club.id)).size).toBe(80);
    expect(new Set(CLUBS.map((club) => club.name)).size).toBe(80);
  });

  it("makes leagues of different strength, as in real life", () => {
    const average = (id: "ENG" | "ESP" | "ITA" | "POR") => {
      const clubs = clubsInDivision(id, 1);
      return clubs.reduce((sum, club) => sum + club.rating, 0) / clubs.length;
    };
    expect(average("ENG")).toBeGreaterThan(average("ESP"));
    expect(average("ESP")).toBeGreaterThan(average("ITA"));
    expect(average("ITA")).toBeGreaterThan(average("POR"));
  });

  it("makes every second division weaker than its first", () => {
    for (const country of COUNTRIES) {
      const best2 = Math.max(...clubsInDivision(country.id, 2).map((club) => club.rating));
      const worst1 = Math.min(...clubsInDivision(country.id, 1).map((club) => club.rating));
      expect(best2).toBeLessThan(worst1 + 6);
    }
  });

  it("puts the strongest clubs of each country in Europe to begin with", () => {
    const { champions, europa } = initialEurope();
    expect(champions).toHaveLength(8);
    expect(europa).toHaveLength(8);
    expect(new Set([...champions, ...europa]).size).toBe(16);
    for (const country of COUNTRIES) {
      const ranked = clubsInDivision(country.id, 1).sort((a, b) => b.rating - a.rating);
      expect(champions).toContain(ranked[0]?.id);
      expect(champions).toContain(ranked[1]?.id);
      expect(europa).toContain(ranked[2]?.id);
      expect(champions).not.toContain(ranked[2]?.id);
    }
    for (const id of [...champions, ...europa]) expect(getClub(id).division).toBe(1);
  });

  it("does not reuse the names of a few very well-known real clubs", () => {
    const real = [
      "Manchester United",
      "Liverpool",
      "Arsenal",
      "Chelsea",
      "Real Madrid",
      "Barcelona",
      "Juventus",
      "Benfica",
      "Porto",
      "Sporting",
    ];
    for (const club of CLUBS) expect(real).not.toContain(club.name);
  });

  it("gives every club its own kit: no two share colours and pattern", () => {
    const kits = CLUBS.map(
      (club) => `${club.colors.primary}-${club.colors.secondary}-${club.pattern}`,
    );
    expect(new Set(kits).size).toBe(CLUBS.length);
  });

  it("gives every club a three-letter badge name", () => {
    for (const club of CLUBS) expect(club.short).toMatch(/^[A-Z]{3}$/);
    expect(shortName("FC Évora")).toBe("EVO");
    expect(shortName("Real Segovia CF")).toBe("SEG");
    expect(shortName("Lincoln Utd")).toBe("LIN");
  });

  it("names clubs the way each country does", () => {
    const names = (country: string) =>
      CLUBS.filter((club) => club.country === country)
        .map((club) => club.name)
        .join(" ");
    expect(names("ENG")).toMatch(/Utd/);
    expect(names("ENG")).toMatch(/AFC/);
    expect(names("ESP")).toMatch(/CF/);
    expect(names("ESP")).not.toMatch(/\bFC\b/);
    expect(names("POR")).toMatch(/FC /);
    expect(names("POR")).toMatch(/União/);
    expect(names("ITA")).toMatch(/AC /);
    expect(names("ITA")).toMatch(/US /);
  });
});
