import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { chances } from "./aim";
import {
  attackBall,
  decideAttack,
  drawn,
  isOffside,
  poseOf,
  shotFrom,
  spotOf,
  throughTiming,
  type Attack,
  type Choice,
  type Skill,
} from "./attack";
import { breakFrom, NAMES, type Break } from "./break";
import { WIND_UP } from "./kick";
import { distance } from "./vec";

const SKILL: Skill = { unsteady: 1.3, window: 0.4, finish: 0.65, support: 0.3 };
const AIM = { x: -2.4, y: 0.6 };
/** Enough of them to have every kind. */
const BREAKS: readonly Break[] = Array.from({ length: 60 }, (_, i) => breakFrom(createRng(i + 1)));
const ON = BREAKS[0]!;
const play = (on: Break, choice: Choice, at: number, seed = 1) =>
  decideAttack(on, { choice, at, aim: AIM }, SKILL, createRng(seed));
const share = (ending: Attack["ending"], choice: Choice, at: number) => {
  let count = 0;
  for (let seed = 1; seed <= 300; seed++) if (play(ON, choice, at, seed).ending === ending) count++;
  return count / 300;
};
/** The latest that a ball in behind can be asked for. */
const onTime = (on: Break) => on.level - WIND_UP - 0.05;
const ON_TIME = onTime(ON);

describe("an attack", () => {
  it("always gets the safe pass to the free player", () => {
    for (const on of BREAKS) {
      for (let at = -0.5; at < on.lastChoice; at += 0.2) {
        expect(["kept", "assist", "mate saved"]).toContain(play(on, "pass", at).ending);
      }
    }
  });

  it("makes the safe pass worth more once the defender has been drawn in", () => {
    expect(drawn(ON, 0)).toBe(0);
    expect(share("assist", "pass", 0)).toBe(0);
    expect(share("assist", "pass", ON.lastChoice - 0.05)).toBeGreaterThan(0.2);
  });

  it("rewards the ball in behind only at the right moment", () => {
    for (const on of BREAKS) {
      expect(play(on, "through", onTime(on) - 0.5).ending).toBe("cut out");
      expect(["assist", "mate saved"]).toContain(play(on, "through", onTime(on)).ending);
      expect(play(on, "through", onTime(on) + 0.07).ending).toBe("offside");
    }
    expect(share("assist", "through", ON_TIME)).toBeGreaterThan(0.55);
    expect(share("assist", "through", ON_TIME)).toBeLessThan(0.75);
  });

  it("shows the right moment on the circle", () => {
    expect(throughTiming(ON, ON_TIME, SKILL.window)).toBe(1);
    expect(throughTiming(ON, ON_TIME - 0.5, SKILL.window)).toBeLessThan(1);
    expect(throughTiming(ON, ON_TIME + 0.07, SKILL.window)).toBe(0);
  });

  it("calls offside exactly when the runner is past the last defender", () => {
    for (const on of BREAKS) {
      for (let at = 0; at < on.lastChoice; at += 0.1) {
        const past = spotOf(on, "runner", at + WIND_UP)[2] < spotOf(on, "last", at + WIND_UP)[2];
        expect(isOffside(on, at)).toBe(past);
      }
    }
  });

  it("is not the same twice, but always leaves time for each choice", () => {
    expect(new Set(BREAKS.map(({ side }) => side)).size).toBe(2);
    const moments = BREAKS.map(onTime);
    expect(Math.max(...moments) - Math.min(...moments)).toBeGreaterThan(0.6);
    for (const on of BREAKS) {
      // The whole of the right moment, for the player with the longest one.
      expect(onTime(on) - 0.56).toBeGreaterThan(0);
      expect(onTime(on)).toBeLessThan(on.lastChoice);
      expect(Math.sign(on.lines.runner.x)).toBe(on.side);
      expect(Math.sign(on.lines.mate.x)).toBe(-on.side);
    }
    expect(breakFrom(createRng(9))).toEqual(breakFrom(createRng(9)));
  });

  it("makes shots easier from nearer", () => {
    const goal = (at: number) => chances(AIM, shotFrom(ON, at, SKILL.unsteady)).goal;
    expect(goal(ON.lastChoice - 0.3)).toBeGreaterThan(goal(0) + 0.05);
  });

  it("loses the ball to the defender when nothing is chosen in time", () => {
    for (const on of BREAKS) {
      const lost = decideAttack(on, null, SKILL, createRng(1));
      expect(lost.ending).toBe("tackled");
      expect(play(on, "pass", on.lastChoice + 0.01).ending).toBe("tackled");
      const after = on.tackled + 0.5;
      const gap = distance(attackBall(on, after, lost), spotOf(on, "closer", after, lost));
      expect(gap).toBeLessThan(1.5);
    }
  });
});

const PLAYS = BREAKS.slice(0, 12).flatMap((on, i) => [
  { on, what: `break ${i}, held too long`, attack: decideAttack(on, null, SKILL, createRng(1)) },
  ...[0.15, 0.55, 0.8, 0.98].flatMap((part) =>
    (["pass", "shoot", "through"] as const).map((choice) => {
      const at = part * on.lastChoice;
      return {
        on,
        what: `break ${i}, ${choice} at ${at.toFixed(2)}`,
        attack: play(on, choice, at, i),
      };
    }),
  ),
]);

describe("how an attack looks", () => {
  it("never rolls a completed pass through a defender", () => {
    for (const [i, on] of BREAKS.entries()) {
      for (let at = -0.5; at < on.lastChoice; at += 0.1) {
        for (const choice of ["pass", "through"] as const) {
          const attack = play(on, choice, at);
          if (["cut out", "offside"].includes(attack.ending) || !attack.pass) continue;
          for (let time = attack.kick!.time; time < attack.pass.arrives; time += 0.02) {
            for (const name of ["closer", "last"] as const) {
              const gap = distance(attackBall(on, time, attack), spotOf(on, name, time, attack));
              expect(gap, `break ${i}, ${choice} at ${at.toFixed(2)}, ${name}`).toBeGreaterThan(
                0.6,
              );
            }
          }
        }
      }
    }
  });

  const STEP = 1 / 60;
  it.each(PLAYS)("moves the ball without jumps: $what", ({ on, attack }) => {
    const end = attack.settled + 1;
    for (let time = -0.9; time < end; time += STEP) {
      const [a, b] = [attackBall(on, time, attack), attackBall(on, time + STEP, attack)];
      expect(distance(a, b) / STEP).toBeLessThan(28);
      expect(b[1]).toBeGreaterThan(0.1);
    }
  });

  it.each(PLAYS)("moves nobody faster than a player can: $what", ({ on, attack }) => {
    const end = attack.settled + 1;
    for (const name of NAMES) {
      let last = poseOf(on, name, -0.9, attack);
      for (let time = -0.9 + STEP; time < end; time += STEP) {
        const now = poseOf(on, name, time, attack);
        const speed = (part: "head" | "pelvis") => distance(now[part], last[part]) / STEP;
        const each = (part: "ankles" | "hands", side: 0 | 1) =>
          distance(now[part][side], last[part][side]) / STEP;
        const when = `${name} at ${time.toFixed(2)}`;
        expect(speed("pelvis"), `hips of ${when}`).toBeLessThan(8);
        expect(speed("head"), `head of ${when}`).toBeLessThan(10);
        for (const side of [0, 1] as const) {
          expect(now.ankles[side][1], `foot of ${when}`).toBeGreaterThan(0.05);
          expect(each("ankles", side), `foot of ${when}`).toBeLessThan(26);
          expect(each("hands", side), `hand of ${when}`).toBeLessThan(15);
        }
        last = now;
      }
    }
  });
});
