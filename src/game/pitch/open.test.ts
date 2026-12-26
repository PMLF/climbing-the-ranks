import { describe, expect, it } from "vitest";
import type { Risk } from "../dice";
import { createRng } from "../rng";
import { openPlay, TEMPLATES, WORST, type Template } from "./generate";
import {
  decideOpen,
  isOffside,
  lastCall,
  openBall,
  runnerAt,
  spell,
  timing,
  type Attack,
  type Ending,
  type OpenPlay,
  type Skill,
} from "./open";
import { WIND_UP } from "./kick";
import { spotOf } from "./runners";
import { distance } from "./vec";

const RISKS: readonly Risk[] = ["safe", "balanced", "risky"];
const AIM = { x: -2.4, y: 0.6 };
const GOOD: Skill = {
  unsteady: 1,
  reach: 0.7,
  window: 0.6,
  finish: { safe: 0.3, balanced: 0.5, risky: 0.7 },
};
const LOST: readonly Ending[] = ["cut out", "offside", "tackled"];
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const plays = new Map<Template, OpenPlay[]>(
  TEMPLATES.map((template) => [
    template,
    SEEDS.map((seed) => openPlay(template, createRng(seed * 31))),
  ]),
);
const ALL = [...plays.values()].flat();

const choose = (play: OpenPlay, choice: Risk, at: number, skill = WORST, seed = 1): Attack =>
  decideOpen(play, { choice, at, aim: AIM }, skill, createRng(seed));
const middle = (play: OpenPlay, choice: Risk, skill = WORST) => {
  const { from, to } = spell(play, choice, skill);
  return (from + to) / 2;
};

describe.each(TEMPLATES)("a made-up play of the kind %s", (template) => {
  const made = plays.get(template)!;

  it("can be won in all three ways, even by the worst player there is", () => {
    for (const play of made) {
      for (const choice of RISKS) {
        const { ending } = choose(play, choice, middle(play, choice));
        expect(LOST, `${template} ${choice}`).not.toContain(ending);
      }
    }
  });

  it("moves without a jump or a broken number from beginning to end", () => {
    for (const play of made.slice(0, 6)) {
      for (const choice of RISKS) {
        for (const at of [middle(play, choice), 0.25]) {
          const attack = choose(play, choice, at);
          let before: ReturnType<typeof openBall> | null = null;
          for (let time = -0.9; time < attack.settled + 1.9; time += 1 / 30) {
            // Nothing is known before it is chosen.
            const known = time < at ? null : attack;
            const ball = openBall(play, time, known);
            expect(ball.every(Number.isFinite)).toBe(true);
            // Nobody hits a ball at more than thirty metres a second.
            if (before) expect(distance(ball, before)).toBeLessThan(1);
            before = ball;
          }
          for (const name of Object.keys(play.runners)) {
            for (const time of [0, at + 0.3, attack.settled + 1]) {
              const { pose } = runnerAt(play, name, time, attack);
              expect([...pose.head, ...pose.ankles.flat()].every(Number.isFinite)).toBe(true);
            }
          }
        }
      }
    }
  });
});

describe("open play", () => {
  it("is different every time, and the same for the same seed", () => {
    expect(new Set(ALL.map((play) => JSON.stringify(play))).size).toBe(ALL.length);
    expect(openPlay("break", createRng(7))).toEqual(openPlay("break", createRng(7)));
    expect(new Set(ALL.map(({ pressed }) => pressed)).size).toBe(2);
  });

  it("gives the bigger risks less time", () => {
    const long = (choice: Risk) =>
      plays.get("midfield")!.reduce((sum, play) => {
        const { from, to } = spell(play, choice, WORST);
        return sum + to - from;
      }, 0);
    expect(long("safe")).toBeGreaterThan(long("risky"));
  });

  it("calls offside exactly when the runner is behind the last defender and the ball", () => {
    let flags = 0;
    for (const play of plays.get("midfield")!) {
      for (let at = 0; at < play.lastChoice; at += 0.2) {
        const time = at + WIND_UP;
        const last = Math.min(
          ...Object.values(play.runners)
            .filter(({ ours }) => !ours)
            .map(({ line }) => spotOf(line, time)[2]),
        );
        const past = last - spotOf(play.runners.runner!.line, time)[2];
        // Level is on, and so is a shoulder.
        if (past < 0) expect(isOffside(play, "runner", time)).toBe(false);
        if (past > 0.5) expect(isOffside(play, "runner", time)).toBe(true);
        if (isOffside(play, "runner", time)) {
          flags++;
          expect(choose(play, "risky", at).ending).toBe("offside");
          expect(timing(play, "risky", at, WORST)).toBe(0);
        }
      }
    }
    expect(flags).toBeGreaterThan(0);
  });

  it("loses the ball to a real defender when the circle is not full", () => {
    let cut = 0;
    for (const play of plays.get("midfield")!) {
      for (let at = 0.2; at < play.lastChoice; at += 0.2) {
        const { ending, pass } = choose(play, "risky", at);
        if (ending !== "cut out") continue;
        cut++;
        expect(timing(play, "risky", at, WORST)).toBeLessThan(1);
        expect(play.runners[pass!.cut!.by]!.ours).toBe(false);
      }
    }
    expect(cut).toBeGreaterThan(0);
  });

  it("is over when nothing is chosen in time", () => {
    for (const play of ALL) {
      expect(decideOpen(play, null, GOOD, createRng(1)).ending).toBe("tackled");
      const late = lastCall(play, GOOD) + 0.1;
      for (const choice of RISKS) expect(choose(play, choice, late, GOOD).ending).toBe("tackled");
    }
  });

  it("gives a better player more time and more goals", () => {
    let [more, less] = [0, 0];
    for (const [i, play] of ALL.entries()) {
      for (const choice of RISKS) {
        const [good, bad] = [spell(play, choice, GOOD), spell(play, choice, WORST)];
        expect(good.to - good.from).toBeGreaterThanOrEqual(bad.to - bad.from - 0.001);
        const at = middle(play, choice);
        for (let seed = 1; seed <= 6; seed++) {
          const scored = (skill: Skill) =>
            ["goal", "assist"].includes(choose(play, choice, at, skill, seed + i * 100).ending)
              ? 1
              : 0;
          more += scored(GOOD);
          less += scored(WORST);
        }
      }
    }
    expect(more).toBeGreaterThan(less * 1.2);
  });
});
