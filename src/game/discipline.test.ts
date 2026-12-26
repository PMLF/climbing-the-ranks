import { describe, expect, it } from "vitest";
import { afterCards, areaOf, banNote, forgetYellows, isSuspended } from "./discipline";
import { newGame, weekPreview } from "./game";
import { selectInvolvement } from "./match";
import { choices, startClub, step } from "./playthrough";
import { parseSave, type MatchState, type Save } from "./state";

const fresh = (): Save => newGame(choices(), startClub, 9);
const match = (more: Partial<MatchState>): MatchState =>
  ({ involvement: "started", booked: false, area: "domestic", ...more }) as MatchState;

describe("bans", () => {
  it("costs two matches for a straight red and one for two yellows", () => {
    const save = fresh();
    expect(afterCards(save, match({ booked: true, sentOff: "straight" }), true)).toBe(
      "Suspended for the next 2 league or cup matches",
    );
    const other = fresh();
    expect(afterCards(other, match({ booked: true, sentOff: "second" }), true)).toBe(
      "Suspended for the next league or cup match",
    );
    expect(other.discipline.domestic).toEqual({ yellows: 0, ban: 1 });
  });

  it.each([
    ["domestic", 5],
    ["europe", 4],
    ["country", 2],
  ] as const)("adds up yellow cards: %s, %i", (area, limit) => {
    const save = fresh();
    const booked = match({ booked: true, area });
    for (let card = 1; card < limit; card++) {
      const note = afterCards(save, booked, true);
      expect(note).toBe(card === limit - 1 ? "One more yellow card and you miss a match" : null);
    }
    expect(save.discipline[area].ban).toBe(0);
    expect(afterCards(save, booked, true)).toMatch(/^Suspended for the next/);
    expect(save.discipline[area]).toEqual({ yellows: 0, ban: 1 });
  });

  it("does not count yellow cards in domestic cups", () => {
    const save = fresh();
    afterCards(save, match({ booked: true }), false);
    expect(save.discipline.domestic.yellows).toBe(0);
  });

  it("is served where it was earned, even while injured", () => {
    const save = fresh();
    save.discipline.europe.ban = 2;
    const [league, europe] = [
      { competition: "league-ENG-1", home: "man-ufc" },
      { competition: "champions", home: "man-ufc" },
    ];
    expect(areaOf({ competition: "super-europe", home: "man-ufc" })).toBe("europe");
    expect(isSuspended(save, league)).toBe(false);
    expect(isSuspended(save, europe)).toBe(true);
    afterCards(save, match({ involvement: "suspended", area: "europe" }), false);
    expect(banNote(save, "europe")).toBe("Suspended for the next European match");
    afterCards(save, match({ involvement: "injured", area: "europe" }), false);
    expect(isSuspended(save, europe)).toBe(false);
  });

  it("outlives the summer, unlike yellow cards", () => {
    const save = fresh();
    save.discipline.domestic = { yellows: 4, ban: 1 };
    forgetYellows(save);
    expect(save.discipline.domestic).toEqual({ yellows: 0, ban: 1 });
  });

  it("keeps the player out of the match, and says so before training", () => {
    const context = {
      seed: 1,
      fixtureId: "x",
      player: fresh().player,
      clubRating: 20,
      injured: false,
      selectionBonus: 0,
    };
    expect(selectInvolvement({ ...context, suspended: true }).involvement).toBe("suspended");
    let save = fresh();
    save.phase = "training";
    save.scene = null;
    save.week = 8;
    save.discipline.domestic.ban = 5;
    const { matches } = weekPreview(save);
    expect(matches.length).toBeGreaterThan(0);
    // The club is in Europe too, where the ban does not count.
    for (const { competition, suspended } of matches)
      expect(suspended, competition).toBe(competition.startsWith("Portuguese"));
    for (let guard = 0; !save.match && guard < 30; guard++) save = step(save);
    expect(save.match?.involvement).toBe("suspended");
  });

  it("starts clean in an old save", () => {
    const old = parseSave({ ...fresh(), discipline: undefined })!;
    expect(old.discipline).toEqual(fresh().discipline);
  });
});
