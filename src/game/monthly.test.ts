import { describe, expect, it } from "vitest";
import { monthOf } from "./calendar";
import { newGame } from "./game";
import { closeMonth, countForMonth, MONTH_AWARD } from "./monthly";
import { choices, startClub } from "./playthrough";
import { newMonth, parseSave, type MatchReport, type Save } from "./state";

const start = newGame(choices("ST"), startClub, 9);
/** The last week of a month. */
const last = Array.from({ length: 38 }, (_, i) => i + 2).find(
  (week) => monthOf(start.startYear, week) !== monthOf(start.startYear, week + 1),
)!;

function month(rating: number, goals: number, matches = 4, seed = 1): Save {
  const save = structuredClone(start);
  save.seed = seed;
  save.week = last;
  const report = { rating, goals, assists: 0 } as MatchReport;
  for (let i = 0; i < matches; i++) countForMonth(save, report, true);
  return save;
}
const tries = (rating: number, goals: number) =>
  Array.from({ length: 60 }, (_, seed) => closeMonth(month(rating, goals, 4, seed)));

describe("the player of the month", () => {
  it("is decided when the month is over", () => {
    const early = month(9, 2);
    early.week = last - 1;
    expect(closeMonth(early)).toBeNull();
    expect(early.month.matches).toBe(4);
    const save = month(9, 2);
    expect(closeMonth(save)).toMatchObject({ won: true });
    expect(save.trophies).toEqual([
      expect.objectContaining({ name: expect.stringContaining(MONTH_AWARD), kind: "individual" }),
    ]);
    expect(save.month).toEqual(newMonth());
  });

  it("is never an ordinary player, sometimes a good one and always the best", () => {
    expect(tries(6.5, 0).every((news) => news === null)).toBe(true);
    const good = tries(7.5, 0.5).map((news) => news?.won);
    expect(good).toContain(true);
    expect(good.some((won) => !won)).toBe(true);
    expect(tries(9, 1).every((news) => news?.won)).toBe(true);
  });

  it("names somebody at another club when it is close", () => {
    const close = tries(7.5, 0.5).filter((news) => news && !news.won);
    expect(close.length).toBeGreaterThan(0);
    for (const news of close) {
      expect(news!.text).toMatch(/It goes to .+ of .+\.$/);
      expect(news!.text).not.toContain("Torrense");
    }
  });

  it("takes more than two matches, and only those played", () => {
    expect(closeMonth(month(10, 3, 2))).toBeNull();
    const save = structuredClone(start);
    countForMonth(save, { rating: null, goals: 0, assists: 0 } as MatchReport, true);
    expect(save.month).toEqual(newMonth());
  });

  it("starts from nothing in an old save", () => {
    const old = parseSave({ ...start, month: undefined, loan: undefined, loanOffers: undefined });
    expect(old).toMatchObject({ month: newMonth(), loan: null, loanOffers: [] });
  });
});
