import { describe, expect, it } from "vitest";
import { newGame } from "./game";
import { isOnPitch, kickOff, marked, matchView, prepareMatch, skipTarget } from "./matchplay";
import { momentsFor } from "./moments";
import { choices, startClub, step } from "./playthrough";
import { emptyPoints } from "./player";
import { nextFixture } from "./seasonData";
import type { MatchState, Save } from "./state";

const base = newGame(
  {
    firstName: "Test",
    lastName: "Player",
    nationality: "Portugal",
    position: "CM",
    backgroundId: "academy",
    strengthId: "silky",
    flawId: "shy",
    points: { ...emptyPoints(), vision: 5 },
  },
  "torrense-sc",
  1,
);

const match = (over: Partial<MatchState>): MatchState =>
  ({ involvement: "started", enterMinute: 0, exitMinute: null, ...over }) as MatchState;

describe("skipping ahead", () => {
  it("is never offered while the player is on the pitch", () => {
    for (const minute of [0, 45, 89]) expect(skipTarget(match({}), minute)).toBeNull();
    const sub = match({ involvement: "substitute", enterMinute: 60 });
    expect(skipTarget(sub, 60)).toBeNull();
    expect(skipTarget(sub, 75)).toBeNull();
  });

  it("takes a substitute on the bench to the moment they come on", () => {
    expect(skipTarget(match({ involvement: "substitute", enterMinute: 60 }), 10)).toBe(60);
  });

  it("takes anyone who will not play, or was taken off, to the end", () => {
    expect(skipTarget(match({ involvement: "unused" }), 10)).toBe(90);
    expect(skipTarget(match({ involvement: "injured" }), 10)).toBe(90);
    expect(skipTarget(match({ exitMinute: 70 }), 71)).toBe(90);
    expect(isOnPitch(match({ exitMinute: 70 }), 69)).toBe(true);
    expect(isOnPitch(match({ exitMinute: 70 }), 70)).toBe(false);
  });
});

describe("substitutions", () => {
  // Week 3 is the first league matchday. Working out its season is slow, so it is done once.
  const found = nextFixture({ ...base, week: 3 })!;
  const prepared = (seed: number, energy: number): Save => {
    const save: Save = structuredClone({ ...base, seed });
    save.player.energy = energy;
    save.week = 3;
    prepareMatch(save, found.fixture, found.season, { involvement: "started", enterMinute: 0 });
    return save;
  };
  const taken = (energy: number) =>
    Array.from({ length: 200 }, (_, seed) => prepared(seed, energy)).filter(
      (save) => save.match?.exitMinute !== null,
    );

  it("takes tired starters off more often than fresh ones", () => {
    expect(taken(30).length).toBeGreaterThan(taken(90).length);
  });

  it("gives no decisions after the player is off", () => {
    for (const save of taken(30)) {
      const exit = save.match!.exitMinute!;
      const moments = save.match!.timeline.filter((entry) => entry.kind === "moment");
      expect(moments.length).toBeGreaterThan(0);
      for (const entry of moments) expect(entry.minute).toBeLessThan(exit);
      kickOff(save);
    }
  });
});

describe("a season of moments", () => {
  it("shows every kind, told in every way, before it repeats itself", () => {
    for (const position of ["LW", "CB", "CM"] as const) {
      let save = newGame(choices(position), startClub, 8);
      const told: Record<string, string[]> = {};
      let seen = "";
      while (save.phase !== "done") {
        const moment = matchView(save)?.moment;
        const now = `${save.match?.fixtureId}/${save.match?.cursor}`;
        if (moment && now !== seen) {
          seen = now;
          const text = moment.segments.map((segment) => segment.text).join("");
          (told[moment.moment.id] ??= []).push(text);
        }
        save = step(save, () => "safe");
      }
      const usual = momentsFor(position);
      const times = usual.map(({ id }) => told[id]?.length ?? 0);
      expect(Math.min(...times)).toBeGreaterThan(0);
      expect(Math.max(...times) - Math.min(...times)).toBeLessThanOrEqual(2);
      for (const { id, openings } of usual) {
        const first = told[id]!.slice(0, openings.length);
        expect(new Set(first).size, id).toBe(first.length);
      }
    }
  });
});

describe("the mark out of ten", () => {
  it("keeps the order of matches, and leaves the extremes for what is really extreme", () => {
    const marks = [1, 3, 5, 6.3, 7, 7.5, 9, 11, 14].map(marked);
    expect(marks).toEqual([...marks].sort((a, b) => a - b));
    expect(marked(6.3)).toBe(6.3);
    expect(marked(7)).toBe(7);
    expect(marked(4)).toBeGreaterThanOrEqual(5);
    expect(marked(9)).toBeLessThan(9);
    expect(marked(14)).toBe(10);
    expect(marked(-5)).toBe(3);
  });
});

describe("the minutes of the goals", () => {
  it("leaves time to restart between them, and does not score during the player's moments", () => {
    const save = structuredClone(base);
    const next = nextFixture(save)!;
    for (let game = 0; game < 40; game++) {
      const fixture = { ...next.fixture, id: `goals-${game}` };
      const results = { [fixture.id]: { home: 5, away: 4 } };
      prepareMatch(
        save,
        fixture,
        { ...next.season, results },
        {
          involvement: "started",
          enterMinute: 0,
        },
      );
      const { timeline } = save.match!;
      const minutes = (kind: string) =>
        timeline.filter((entry) => entry.kind === kind).map(({ minute }) => minute);
      const goals = minutes("goal");
      // The others only come with the way the player plays.
      const sure = timeline.filter(({ kind, extra }) => kind === "goal" && !extra);
      expect(sure).toHaveLength(9);
      goals.forEach((minute, index) => {
        if (index > 0) expect(minute - goals[index - 1]!).toBeGreaterThan(1);
        for (const moment of minutes("moment")) expect(minute).not.toBe(moment);
      });
    }
  });
});
