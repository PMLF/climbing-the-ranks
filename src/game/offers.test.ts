import { describe, expect, it } from "vitest";
import { clubChoices, clubOffers } from "./offers";

describe("club offers", () => {
  it("gives three different second-division clubs", () => {
    const offers = clubOffers("Test Player", "Portugal", "CM");
    expect(offers).toHaveLength(3);
    expect(new Set(offers.map((club) => club.id)).size).toBe(3);
    for (const club of offers) expect(club.division).toBe(2);
  });

  it("includes a club from the player's own country when there is one", () => {
    expect(clubOffers("Test Player", "Portugal", "CM")[0]?.country).toBe("POR");
    expect(clubOffers("Test Player", "England", "ST")[0]?.country).toBe("ENG");
  });

  it("gives the same offers to the same player", () => {
    expect(clubOffers("A B", "Brazil", "GK")).toEqual(clubOffers("A B", "Brazil", "GK"));
  });

  it("lists every club once for the picker", () => {
    expect(clubChoices().flatMap((group) => group.clubs)).toHaveLength(80);
  });
});
