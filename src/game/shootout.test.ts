import { describe, expect, it } from "vitest";
import {
  finishMatch,
  isFullTime,
  kickOff,
  matchView,
  playMoment,
  playSave,
  playShot,
  prepareMatch,
} from "./matchplay";
import type { Fixture } from "./competitions";
import { newGame } from "./game";
import { choices, startClub } from "./playthrough";
import type { Position } from "./player";
import { createRng } from "./rng";
import { seasonFor } from "./seasonData";
import { isMine, nextKick, sideOf, stakes, tally, turnFor, winnerOf } from "./shootout";
import { parseSave, type Save, type ShootOut, type Standing } from "./state";

const kicks = (text: string, more: Partial<ShootOut> = {}): ShootOut => ({
  first: "home",
  kicks: [...text].map((kick) => kick === "o"),
  turn: null,
  edge: 0,
  ...more,
});

describe("the rules of a shoot-out", () => {
  it.each([
    ["", null],
    ["oxoxo", null],
    ["oxoxox", "home"],
    ["xoxoxo", "away"],
    // Four each, and the fifth is still to come.
    ["oooooooo", null],
    ["oooooooooo", null],
    ["ooooooooox", "home"],
    ["oooooooox", null],
    ["ooooooooxo", "away"],
    // One each from here on, and both have to take theirs.
    ["ooooooooooo", null],
    ["oooooooooox", null],
    ["ooooooooooox", "home"],
  ] as const)("after %s it is won by %s", (played, winner) => {
    expect(winnerOf(kicks(played))).toBe(winner);
  });

  it("takes turns, and counts for the right side", () => {
    const played = kicks("oxoxo", { first: "away" });
    expect([0, 1, 2].map((kick) => sideOf(played, kick))).toEqual(["away", "home", "away"]);
    expect(tally(played)).toEqual({ home: 0, away: 3 });
  });

  it("knows what a kick can decide", () => {
    expect(stakes(kicks(""))).toBeNull();
    expect(stakes(kicks("oxox"))).toBe(null);
    expect(stakes(kicks("oxoxxx"))).toBe("won");
    expect(stakes(kicks("oooooooox"))).toBe("won");
    expect(stakes(kicks("ooooooooo"))).toBe("lost");
  });

  it("always ends, with somebody ahead by what the rules ask for", () => {
    const lengths: number[] = [];
    for (let seed = 1; seed <= 500; seed++) {
      const rng = createRng(seed);
      const played = kicks("", { edge: 0.05 });
      while (!winnerOf(played)) played.kicks.push(nextKick(played, played.edge, rng));
      const { home, away } = tally(played);
      expect(home).not.toBe(away);
      expect(played.kicks.length).toBeGreaterThanOrEqual(6);
      expect(played.kicks.length).toBeLessThanOrEqual(40);
      lengths.push(played.kicks.length);
    }
    expect(new Set(lengths).size).toBeGreaterThan(5);
  });

  it("asks the best first, and those not on the list only when the five are done", () => {
    const turns = (standing: Standing) =>
      Array.from({ length: 60 }, (_, seed) => turnFor(standing, createRng(seed)));
    expect(Math.max(...turns("first"))).toBe(4);
    expect(Math.max(...turns("second"))).toBeLessThan(5);
    expect(Math.min(...turns("none"))).toBe(5);
    expect(Math.max(...turns("none"))).toBeLessThan(11);
    // The second kick of the home side is the third of all.
    expect(isMine(kicks("oo", { turn: 1 }), "home")).toBe(true);
    expect(isMine(kicks("oo", { turn: 1 }), "away")).toBe(false);
  });
});

const isTie = ({ decider, home, away }: Fixture) =>
  decider === "single" && [home, away].includes(startClub);
const bases = new Map<Position, Save>();
const career = (position: Position): Save => {
  if (!bases.has(position)) bases.set(position, newGame(choices(position), startClub, 5));
  return structuredClone(bases.get(position)!);
};

/** A match that is level after ninety minutes, and nothing else has happened in. */
function level(
  position: Position,
  standing: Standing,
  { of = isTie, exitMinute = null as number | null } = {},
): Save {
  const save = career(position);
  // Straight to penalties; what comes before them has tests of its own.
  save.extraTime = false;
  const season = seasonFor(save, 40);
  const fixture = season.fixtures.find(of)!;
  save.week = fixture.week;
  save.takers.penalties = standing;
  prepareMatch(save, fixture, season, { involvement: "started", enterMinute: 0 });
  Object.assign(save.match!, { exitMinute, timeline: [], base: { home: 1, away: 1 } });
  kickOff(save);
  return save;
}

/** The same match with other kicks before the player's own, or null if it never gets there. */
function another(position: Position, standing: Standing, seed: number): Save | null {
  const save = level(position, standing);
  const match = save.match!;
  const rng = createRng(seed);
  const turn = position === "GK" ? null : turnFor(standing, rng);
  const shootOut = kicks("", { first: rng.pick(["home", "away"] as const), turn });
  while (!isMine(shootOut, match.playerSide)) {
    if (winnerOf(shootOut)) return null;
    shootOut.kicks.push(nextKick(shootOut, 0, rng));
  }
  if (winnerOf(shootOut)) return null;
  const momentId = position === "GK" ? "their-kick" : "shoot-out";
  Object.assign(match, {
    shootOut,
    cursor: 0,
    timeline: [{ minute: 90, kind: "moment", momentId, telling: seed }],
  });
  return save;
}

/** Plays on until the end, always choosing the same. */
const playOut = (save: Save, option: string) => {
  for (let mine = 0; !isFullTime(save.match!); mine++) {
    expect(playMoment(save, option)).toBe(true);
    expect(mine).toBeLessThan(12);
  }
};

describe("playing it", () => {
  it("starts when a tie is level, and says so", () => {
    const { shootOut, log } = level("ST", "first").match!;
    expect(shootOut!.turn).toBeLessThan(5);
    expect(log.map(({ text }) => text).join(" ")).toContain("It goes to penalties.");
    expect(level("GK", "none").match!.shootOut!.turn).toBeNull();
  });

  it.each(["ST", "CB", "GK"] as const)("is decided, and the tie with it, for a %s", (position) => {
    const seen = new Set<boolean>();
    for (let seed = 1; seed <= 25; seed++) {
      const save = another(position, "first", seed);
      if (!save) continue;
      playOut(save, position === "GK" ? "wait-late" : "same-side");
      const match = save.match!;
      // Kicks in a shoot-out are not goals.
      expect([match.goals, match.addedFor, match.addedAgainst]).toEqual([0, 0, 0]);
      expect(match.log.filter(({ tone }) => tone === "goal" || tone === "concede")).toEqual([]);
      const winner = winnerOf(match.shootOut!)!;
      const won = winner === match.playerSide;
      const last = match.log.at(-1)!;
      expect(last.text).toMatch(/^You (win|lose) the shoot-out \d+–\d+\.$/);
      expect(last.tone).toBe(won ? "good" : "bad");
      expect(parseSave(JSON.parse(JSON.stringify(save)))).not.toBeNull();
      const penalties = tally(match.shootOut!);
      const report = finishMatch(save)!;
      const [result] = Object.values(save.overrides);
      expect(result).toMatchObject({ home: 1, away: 1, penalties });
      expect(result!.winner).toBe(winner === "home" ? report.homeId : report.awayId);
      expect(report.score).toContain("on penalties");
      seen.add(won);
    }
    expect(seen.size).toBe(2);
  });

  it("can be taken and saved in 3D, and counts the same", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const save = another("ST", "first", seed);
      if (!save) continue;
      const before = save.match!.shootOut!.kicks.length;
      const shot = playShot(save, "same-side", { first: { x: 2, y: 0.6 } })!;
      // Nobody may follow it in.
      expect(shot.loose).toBeNull();
      expect(save.match!.shootOut!.kicks[before]).toBe(shot.play.result === "goal");
      const keeper = another("GK", "none", seed);
      if (!keeper) continue;
      const from = keeper.match!.shootOut!.kicks.length;
      const play = playSave(keeper, "wait-late", { at: 0, x: 2, y: 0.6 })!;
      expect(keeper.match!.shootOut!.kicks[from]).toBe(!play.saved);
    }
  });

  it("says so when the kick can win it, or lose it", () => {
    const told: Record<string, Set<string>> = { won: new Set(), lost: new Set(), null: new Set() };
    for (let seed = 1; seed <= 120; seed++) {
      const save = another("ST", "first", seed);
      if (!save) continue;
      const text = matchView(save)!
        .moment!.segments.map((segment) => segment.text)
        .join("");
      told[`${stakes(save.match!.shootOut!)}`]!.add(text);
    }
    expect([...told.won!].every((text) => /over|won it|win it/.test(text))).toBe(true);
    for (const kind of ["won", "lost", "null"]) expect(told[kind]!.size, kind).toBeGreaterThan(0);
    expect([...told.won!].filter((text) => told.lost!.has(text))).toEqual([]);
  });

  it("is not for league matches, nor for somebody who has gone off", () => {
    const league = ({ decider, home }: Fixture) => decider === "none" && home === startClub;
    for (const save of [
      level("ST", "first", { of: league }),
      level("ST", "first", { exitMinute: 70 }),
    ]) {
      expect(save.match!.shootOut).toBeUndefined();
      expect(isFullTime(save.match!)).toBe(true);
    }
  });
});
