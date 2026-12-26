import { describe, expect, it } from "vitest";
import { afterNinety, settle, type Fixture } from "./competitions";
import { newGame } from "./game";
import { finishMatch, isFullTime, kickOff, lastMinute, matchView, prepareMatch } from "./matchplay";
import { choices, startClub } from "./playthrough";
import { seasonFor, setupOf } from "./seasonData";
import { parseSave, type Save } from "./state";

const start = newGame(choices(), startClub, 77);
const setup = setupOf(start);
const [home, away] = ["man-ufc", start.clubId];
const tie = (competition: string, roundName: string, id = "tie"): Fixture => ({
  id,
  competition,
  roundName,
  week: 10,
  home: home!,
  away: away!,
  neutral: false,
  decider: "single",
});
const level = { home: 1, away: 1 };

describe("a level tie", () => {
  it.each([
    ["cup-ENG", "Third round", true],
    ["cup-ITA", "Quarter-finals", false],
    ["cup-ITA", "Semi-finals", true],
    ["league-cup-ENG", "Third round", false],
    ["league-cup-ENG", "Final", true],
    ["league-cup-POR", "Final", false],
    ["super-ENG", "Final", false],
    ["super-europe", "Final", false],
    ["champions", "Final", true],
  ])("in %s, %s, has extra time: %s", (competition, round, played) => {
    expect(settle(setup, tie(competition, round), level, {}).extra !== undefined).toBe(played);
  });

  it("is settled by the goals of extra time, and by penalties without them", () => {
    const cup = tie("cup-ENG", "Third round");
    const won = settle(setup, cup, level, {}, { home: 0, away: 1 });
    expect(won).toEqual({ home: 1, away: 2, extra: { home: 0, away: 1 }, winner: away });
    expect(afterNinety(won)).toBe(" after extra time");
    const goalless = settle(setup, cup, level, {}, { home: 1, away: 1 });
    expect(goalless).toMatchObject({ home: 2, away: 2 });
    expect(goalless.penalties).toBeDefined();
    expect(afterNinety(goalless)).toMatch(/on penalties/);
  });

  it("is decided before penalties about half of the time", () => {
    const all = Array.from({ length: 400 }, (_, i) =>
      settle(setup, tie("cup-ENG", "Third round", `tie-${i}`), level, {}),
    );
    const decided = all.filter((result) => !result.penalties).length / all.length;
    expect(decided).toBeGreaterThan(0.4);
    expect(decided).toBeLessThan(0.7);
  });

  it("goes straight to penalties in a season begun before there was extra time", () => {
    const old = parseSave({ ...start, extraTime: undefined })!;
    expect(old.extraTime).toBe(false);
    expect(settle(setupOf(old), tie("cup-ENG", "Third round"), level, {}).extra).toBeUndefined();
  });
});

/** The player's own cup ties, all level after ninety minutes. */
function levelTies(): Save[] {
  return Array.from({ length: 30 }, (_, i) => newGame(choices(), startClub, 500 + i)).flatMap(
    (save) => {
      const season = seasonFor(save, 40);
      const cup = season.fixtures.find(
        ({ competition, home, away }) =>
          competition.startsWith("cup-") && [home, away].includes(save.clubId),
      );
      if (!cup || cup.decider !== "single") return [];
      save.week = cup.week;
      prepareMatch(save, cup, season, { involvement: "started", enterMinute: 0 });
      Object.assign(save.match!, { exitMinute: null, timeline: [], base: { home: 1, away: 1 } });
      kickOff(save);
      return [save];
    },
  );
}

describe("extra time with the player in it", () => {
  const ties = levelTies().filter((save) => save.match!.extra);

  it("plays on to the 120th minute, with goals and a chance of the player's own", () => {
    expect(ties.length).toBeGreaterThan(5);
    for (const save of ties) {
      const match = save.match!;
      expect(lastMinute(match)).toBe(120);
      for (const { kind, minute } of match.timeline) {
        expect(minute, kind).toBeGreaterThan(90);
        expect(minute).toBeLessThanOrEqual(120);
      }
      expect(match.log.some(({ text }) => text.includes("thirty more"))).toBe(true);
      expect(parseSave(structuredClone(save))).not.toBeNull();
    }
    expect(ties.some((save) => matchView(save)?.moment)).toBe(true);
  });

  it("counts the minutes, and the score adds up", () => {
    const over = ties.filter((save) => isFullTime(save.match!));
    expect(over.length).toBeGreaterThan(0);
    for (const save of over) {
      const { log, extra, playerSide } = save.match!;
      const goals = (tone: string) => log.filter((line) => line.tone === tone).length;
      const report = finishMatch(save)!;
      expect(report.minutes).toBe(120);
      expect(report.score).toMatch(/after extra time|on penalties/);
      const [forUs, against] = playerSide === "home" ? ["goal", "concede"] : ["concede", "goal"];
      expect(goals(forUs!)).toBe(extra!.home);
      expect(goals(against!)).toBe(extra!.away);
    }
  });
});
