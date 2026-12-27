import { describe, expect, it } from "vitest";
import { clubChoices, clubOffers } from "./offers";
import { COUNTRIES } from "./world";

describe("club offers", () => {
  it("gives three different clubs from the lowest league of the chosen country", () => {
    for (const country of COUNTRIES) {
      const offers = clubOffers(7, country.id, "CM");
      expect(offers).toHaveLength(3);
      expect(new Set(offers.map((club) => club.id)).size).toBe(3);
      for (const club of offers) {
        expect(club.division).toBe(country.divisions.length);
        expect(club.country).toBe(country.id);
      }
    }
  });

  it("keeps its offers for one career and has different ones for the next", () => {
    expect(clubOffers(1, "ENG", "GK")).toEqual(clubOffers(1, "ENG", "GK"));
    const drawn = new Set(
      [1, 2, 3, 4, 5, 6].map((n) =>
        clubOffers(n, "ENG", "GK")
          .map((c) => c.id)
          .join(),
      ),
    );
    expect(drawn.size).toBeGreaterThan(1);
  });

  it("lists every club once for the picker", () => {
    expect(clubChoices().flatMap((group) => group.clubs)).toHaveLength(230);
  });
});
