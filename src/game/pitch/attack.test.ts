import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { chances } from "./aim";
import {
  attackBall,
  decideAttack,
  drawn,
  isOffside,
  LAST_CHOICE,
  LEVEL,
  NAMES,
  poseOf,
  shotFrom,
  spotOf,
  TACKLED,
  throughTiming,
  type Attack,
  type Choice,
  type Skill,
} from "./attack";
import { WIND_UP } from "./kick";
import { distance } from "./vec";

const SKILL: Skill = { unsteady: 1.3, window: 0.4, finish: 0.65, support: 0.3 };
const AIM = { x: -2.4, y: 0.6 };
const play = (choice: Choice, at: number, seed = 1) =>
  decideAttack({ choice, at, aim: AIM }, SKILL, createRng(seed));
const share = (ending: Attack["ending"], choice: Choice, at: number) => {
  let count = 0;
  for (let seed = 1; seed <= 300; seed++) if (play(choice, at, seed).ending === ending) count++;
  return count / 300;
};
/** The latest that a ball in behind can be asked for. */
const ON_TIME = LEVEL - WIND_UP - 0.05;

describe("an attack", () => {
  it("always gets the safe pass to the free player", () => {
    for (let at = -0.5; at < LAST_CHOICE; at += 0.2) {
      expect(["kept", "assist", "mate saved"]).toContain(play("pass", at).ending);
    }
  });

  it("makes the safe pass worth more once the defender has been drawn in", () => {
    expect(drawn(0)).toBe(0);
    expect(share("assist", "pass", 0)).toBe(0);
    expect(share("assist", "pass", LAST_CHOICE - 0.05)).toBeGreaterThan(0.2);
  });

  it("rewards the ball in behind only at the right moment", () => {
    expect(play("through", 0.3).ending).toBe("cut out");
    expect(play("through", ON_TIME + 0.15).ending).toBe("offside");
    expect(share("assist", "through", ON_TIME)).toBeGreaterThan(0.55);
    expect(share("assist", "through", ON_TIME)).toBeLessThan(0.75);
  });

  it("shows the right moment on the circle", () => {
    expect(throughTiming(ON_TIME, SKILL.window)).toBe(1);
    expect(throughTiming(0.3, SKILL.window)).toBeLessThan(1);
    expect(throughTiming(ON_TIME + 0.15, SKILL.window)).toBe(0);
  });

  it("calls offside exactly when the runner is past the last defender", () => {
    for (let at = 0; at < LAST_CHOICE; at += 0.1) {
      const past = spotOf("runner", at + WIND_UP)[2] < spotOf("last", at + WIND_UP)[2];
      expect(isOffside(at)).toBe(past);
    }
  });

  it("makes shots easier from nearer", () => {
    const goal = (at: number) => chances(AIM, shotFrom(at, SKILL.unsteady)).goal;
    expect(goal(LAST_CHOICE - 0.3)).toBeGreaterThan(goal(0) + 0.05);
  });

  it("loses the ball to the defender when nothing is chosen in time", () => {
    const lost = decideAttack(null, SKILL, createRng(1));
    expect(lost.ending).toBe("tackled");
    expect(play("pass", LAST_CHOICE + 0.01).ending).toBe("tackled");
    const after = TACKLED + 0.5;
    expect(distance(attackBall(after, lost), spotOf("closer", after, lost))).toBeLessThan(1.5);
  });
});

const PLAYS: readonly [string, Attack | null][] = [
  ["held too long", decideAttack(null, SKILL, createRng(1))],
  ...([0.2, 0.9, 1.5, 1.9, 2.15] as const).flatMap((at) =>
    (["pass", "shoot", "through"] as const).flatMap((choice) =>
      [1, 2, 3].map((seed) => [`${choice} at ${at}`, play(choice, at, seed)] as [string, Attack]),
    ),
  ),
];

describe("how an attack looks", () => {
  it("never rolls a completed pass through a defender", () => {
    for (let at = -0.5; at < LAST_CHOICE; at += 0.05) {
      for (const choice of ["pass", "through"] as const) {
        const attack = play(choice, at);
        if (["cut out", "offside"].includes(attack.ending) || !attack.pass) continue;
        for (let time = attack.kick!.time; time < attack.pass.arrives; time += 0.02) {
          for (const name of ["closer", "last"] as const) {
            const gap = distance(attackBall(time, attack), spotOf(name, time, attack));
            expect(gap, `${choice} at ${at.toFixed(2)}, ${name}`).toBeGreaterThan(0.7);
          }
        }
      }
    }
  });

  const STEP = 1 / 60;
  it.each(PLAYS)("moves the ball without jumps: %s", (_, attack) => {
    const end = attack!.settled + 1;
    for (let time = -0.9; time < end; time += STEP) {
      const [a, b] = [attackBall(time, attack), attackBall(time + STEP, attack)];
      expect(distance(a, b) / STEP).toBeLessThan(28);
      expect(b[1]).toBeGreaterThan(0.1);
    }
  });

  it.each(PLAYS)("moves nobody faster than a player can: %s", (_, attack) => {
    const end = attack!.settled + 1;
    for (const name of NAMES) {
      let last = poseOf(name, -0.9, attack);
      for (let time = -0.9 + STEP; time < end; time += STEP) {
        const now = poseOf(name, time, attack);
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
