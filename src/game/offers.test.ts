import { describe, expect, it } from "vitest";
import { clubChoices, clubOffers } from "./offers";
import { COUNTRIES } from "./world";

describe("club offers", () => {
  it("gives three different clubs from the lowest league of the chosen country", () => {
    for (const country of COUNTRIES) {
      const offers = clubOffers("Test Player", country.id, "CM");
      expect(offers).toHaveLength(3);
      expect(new Set(offers.map((club) => club.id)).size).toBe(3);
      for (const club of offers) {
        expect(club.division).toBe(country.divisions.length);
        expect(club.country).toBe(country.id);
      }
    }
  });

  it("gives the same offers to the same player and different ones to another", () => {
    expect(clubOffers("A B", "ENG", "GK")).toEqual(clubOffers("A B", "ENG", "GK"));
    const names = new Set(
      ["A", "B", "C", "D", "E", "F"].map((n) =>
        clubOffers(n, "ENG", "GK")
          .map((c) => c.id)
          .join(),
      ),
    );
    expect(names.size).toBeGreaterThan(1);
  });

  it("lists every club once for the picker", () => {
    expect(clubChoices().flatMap((group) => group.clubs)).toHaveLength(230);
  });
});
