import { describe, expect, it } from "vitest";
import { chances } from "./aim";
import type { Risk } from "../dice";
import { createRng } from "../rng";
import { openPlay, TEMPLATES, WORST, type Template } from "./generate";
import {
  comesOff,
  decideOpen,
  drift,
  inRange,
  isOffside,
  meets,
  openBall,
  prospect,
  runnerAt,
  shotFrom,
  type Attack,
  type Decision,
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
  stray: 0.4,
  reach: 0.7,
  past: 0.8,
  finish: { safe: 0.3, balanced: 0.5, risky: 0.7 },
};
const LOST: readonly Ending[] = ["cut out", "offside", "tackled", "astray"];
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const plays = new Map<Template, OpenPlay[]>(
  TEMPLATES.map((template) => [
    template,
    SEEDS.map((seed) => openPlay(template, createRng(seed * 31))),
  ]),
);
const ALL = [...plays.values()].flat();

/** What somebody who means this would point at. */
function meant(play: OpenPlay, risk: Risk): Decision {
  const act = play.acts[risk];
  if (act.kind === "shoot") return { target: { goal: AIM } };
  if (act.kind === "pass") return { target: { grass: meets(play, act.to) }, then: AIM };
  const [x, , z] = spotOf(play.runners.player!.line, play.holds);
  return { target: { grass: { x: x - play.pressed * 1.8, z: z - 1.6 } }, then: AIM };
}
const choose = (play: OpenPlay, risk: Risk, skill = WORST, seed = 1): Attack =>
  decideOpen(play, meant(play, risk), skill, createRng(seed));
const goes = 12;
const kept = (play: OpenPlay, risk: Risk, skill = WORST) =>
  SEEDS.slice(0, goes).filter((seed) => !LOST.includes(choose(play, risk, skill, seed).ending))
    .length;

describe.each(TEMPLATES)("a made-up play of the kind %s", (template) => {
  const made = plays.get(template)!;

  it("always has something safe on, even for the worst player there is", () => {
    for (const play of made) expect(kept(play, "safe")).toBeGreaterThanOrEqual(goes - 4);
  });

  it("can be won the other ways too, unless he has gone too soon", () => {
    for (const play of made) {
      for (const risk of ["balanced", "risky"] as const) {
        const act = play.acts[risk];
        const trap = act.kind === "pass" && isOffside(play, act.to, play.holds + WIND_UP);
        if (trap) expect(risk).toBe("risky");
        else expect(kept(play, risk), `${template} ${risk}`).toBeGreaterThan(0);
      }
    }
  });

  it("moves without a jump or a broken number from beginning to end", () => {
    for (const play of made.slice(0, 6)) {
      const [x, , z] = spotOf(play.runners.player!.line, play.holds);
      const nowhere: Decision = { target: { grass: { x: x > 0 ? -30 : 30, z: z + 6 } } };
      for (const decision of [...RISKS.map((risk) => meant(play, risk)), nowhere]) {
        const attack = decideOpen(play, decision, WORST, createRng(3));
        let before: ReturnType<typeof openBall> | null = null;
        for (let time = -0.9; time < attack.settled + 1.9; time += 1 / 30) {
          // Nothing is known before it is chosen.
          const ball = openBall(play, time, time < play.holds ? null : attack);
          expect(ball.every(Number.isFinite)).toBe(true);
          // Nobody hits a ball at more than thirty metres a second.
          if (before) expect(distance(ball, before)).toBeLessThan(1);
          before = ball;
        }
        for (const name of Object.keys(play.runners)) {
          for (const time of [0, play.holds + 0.3, attack.settled + 1]) {
            const { pose } = runnerAt(play, name, time, attack);
            expect([...pose.head, ...pose.ankles.flat()].every(Number.isFinite)).toBe(true);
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

  it("calls offside exactly when the runner is behind the last defender and the ball", () => {
    let flags = 0;
    for (const play of ALL) {
      const time = play.holds + WIND_UP;
      const last = Math.min(
        ...Object.values(play.runners)
          .filter(({ ours }) => !ours)
          .map(({ line }) => spotOf(line, time)[2]),
      );
      for (const [name, { ours, line }] of Object.entries(play.runners)) {
        if (!ours || name === "player") continue;
        const past = last - spotOf(line, time)[2];
        // Level is on, and so is a shoulder.
        if (past < 0) expect(isOffside(play, name, time)).toBe(false);
        if (!isOffside(play, name, time)) continue;
        flags++;
        const target = { grass: meets(play, name) };
        expect(prospect(play, target, WORST).what).toBe("offside");
        expect(decideOpen(play, { target }, GOOD, createRng(1)).ending).not.toBe("assist");
      }
    }
    expect(flags).toBeGreaterThan(0);
  });

  it("tells beforehand how it will go, as often as it says", () => {
    let [said, came] = [0, 0];
    for (const play of ALL) {
      const act = play.acts.risky;
      if (act.kind !== "pass" || isOffside(play, act.to, play.holds + WIND_UP)) continue;
      said += comesOff(play, meets(play, act.to), WORST) * goes;
      came += kept(play, "risky");
    }
    expect(came / said).toBeGreaterThan(0.85);
    expect(came / said).toBeLessThan(1.15);
  });

  it("loses the ball to a real defender, or to nobody", () => {
    const seen = new Set<Ending>();
    for (const play of ALL) {
      for (const seed of SEEDS.slice(0, goes)) {
        const { ending, pass } = choose(play, "risky", WORST, seed);
        seen.add(ending);
        if (ending === "cut out") expect(play.runners[pass!.cut!.by]!.ours).toBe(false);
      }
    }
    expect([...seen]).toEqual(expect.arrayContaining(["cut out", "assist"]));
  });

  it("strays more the further away it is aimed, and less for a better player", () => {
    for (const play of ALL.slice(0, 40)) {
      const [x, , z] = spotOf(play.runners.player!.line, play.holds);
      const [near, far] = [
        { x, z: z - 5 },
        { x, z: z - 20 },
      ];
      expect(drift(play, far, WORST)).toBeGreaterThan(drift(play, near, WORST));
      expect(drift(play, far, GOOD)).toBeLessThan(drift(play, far, WORST));
    }
  });

  it("stops a second time to aim, once past the defender with the goal ahead", () => {
    let past = 0;
    for (const play of ALL) {
      for (const risk of RISKS) {
        const act = play.acts[risk];
        if (act.kind !== "carry") continue;
        const { target } = meant(play, risk);
        for (const seed of SEEDS.slice(0, 6)) {
          const attack = decideOpen(play, { target }, GOOD, createRng(seed));
          if (attack.onward === null) {
            expect(["tackled", "past"]).toContain(attack.ending);
            continue;
          }
          past++;
          expect(attack.onward).toBeGreaterThan(play.holds);
          const whole = decideOpen(play, { target, then: AIM }, GOOD, createRng(seed));
          expect(whole.onward).toBeNull();
          expect(whole.shot).toBeTruthy();
          expect(whole.carry).toEqual(attack.carry);
        }
      }
    }
    expect(past).toBeGreaterThan(5);
  });

  it("is over when nothing is chosen", () => {
    for (const play of ALL) {
      expect(decideOpen(play, null, GOOD, createRng(1)).ending).toBe("tackled");
    }
  });

  it("gives a better player more goals, and nobody certain ones", () => {
    let [more, less, shots, scored] = [0, 0, 0, 0];
    const won = (attack: Attack) => (["goal", "assist"].includes(attack.ending) ? 1 : 0);
    for (const [i, play] of ALL.entries()) {
      for (const risk of RISKS) {
        for (let seed = 1; seed <= 6; seed++) {
          more += won(choose(play, risk, GOOD, seed + i * 100));
          less += won(choose(play, risk, WORST, seed + i * 100));
        }
      }
      if (!inRange(play)) continue;
      shots++;
      scored += chances(AIM, shotFrom(play, GOOD.unsteady)).goal;
    }
    expect(more).toBeGreaterThan(less * 1.2);
    expect(scored / shots).toBeLessThan(0.75);
  });
});
