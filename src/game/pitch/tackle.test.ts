import { describe, expect, it } from "vitest";
import { BONES, type Skeleton } from "./body";
import {
  away,
  decideTackle,
  defenderPose,
  forwardPose,
  LAST_CALL,
  SLIDE_TIME,
  tackledBall,
  timing,
  TOUCH_EVERY,
  type Tackle,
} from "./tackle";
import { distance } from "./vec";

const WINDOW = 0.3;
const STEP = 1 / 120;
const starts = Array.from({ length: Math.floor(LAST_CALL / 0.02) }, (_, i) => i * 0.02);
const first = (result: Tackle["result"]) =>
  decideTackle(
    starts.find((start) => start > 1 && decideTackle(start, WINDOW).result === result)!,
    WINDOW,
  );

describe("the timing of a tackle", () => {
  it("wins the ball for as long as the window lasts, once for every touch", () => {
    const won = starts.filter((start) => decideTackle(start, WINDOW).result === "won");
    const touches = LAST_CALL / TOUCH_EVERY;
    expect((won.length * 0.02) / touches).toBeCloseTo(WINDOW, 1);
    for (const start of won) expect(away(start + SLIDE_TIME)).toBeGreaterThan(0.8);
  });

  it("is a foul with the ball at his feet, and a goal chance if it never comes", () => {
    for (const start of starts) {
      if (away(start + SLIDE_TIME) < 0.4) {
        expect(decideTackle(start, WINDOW).result).toBe("foul");
      }
    }
    expect(decideTackle(null, WINDOW).result).toBe("beaten");
    expect(decideTackle(LAST_CALL + 0.1, WINDOW).result).toBe("beaten");
  });

  it("is shown honestly: the circle is full exactly when the ball would be won", () => {
    for (const start of starts) {
      expect(timing(start, WINDOW) === 1).toBe(decideTackle(start, WINDOW).result === "won");
    }
  });

  it("is more forgiving with a wider window", () => {
    const wins = (window: number) =>
      starts.filter((start) => decideTackle(start, window).result === "won").length;
    expect(wins(0.5)).toBeGreaterThan(wins(0.2));
  });
});

describe("the movement", () => {
  const bones = (s: Skeleton) =>
    ([0, 1] as const).flatMap((i) => [
      [distance(s.hips[i], s.knees[i]), BONES.thigh],
      [distance(s.knees[i], s.ankles[i]), BONES.shin],
      [distance(s.shoulders[i], s.elbows[i]), BONES.upperArm],
      [distance(s.elbows[i], s.hands[i]), BONES.foreArm],
    ]);
  const cases = (["won", "loose", "foul", "beaten"] as const).map(
    (result) => [result, result === "beaten" ? decideTackle(null, WINDOW) : first(result)] as const,
  );

  it.each(cases)("holds together when it ends %s", (_, tackle) => {
    for (const pose of [defenderPose, forwardPose]) {
      let before = pose(0.5, tackle);
      for (let time = 0.5 + STEP; time < LAST_CALL + 1.5; time += STEP) {
        const now = pose(time, tackle);
        for (const [length, bone] of bones(now)) expect(length).toBeCloseTo(bone!, 5);
        for (const height of [...now.ankles, ...now.hands, now.head].map((point) => point[1])) {
          expect(height).toBeGreaterThan(0.04);
        }
        const speed = (a: "pelvis" | "head") => distance(now[a], before[a]) / STEP;
        expect(speed("pelvis")).toBeLessThan(8);
        expect(speed("head")).toBeLessThan(10);
        for (const i of [0, 1] as const) {
          expect(distance(now.ankles[i], before.ankles[i]) / STEP).toBeLessThan(15);
          expect(distance(now.hands[i], before.hands[i]) / STEP).toBeLessThan(13);
        }
        before = now;
      }
    }
  });

  it("puts the boot on the ball when it arrives", () => {
    for (const result of ["won", "loose", "foul"] as const) {
      const tackle = first(result);
      const boot = defenderPose(tackle.contact, tackle).ankles[0];
      expect(distance(boot, tackledBall(tackle.contact, tackle))).toBeLessThan(0.25);
    }
  });

  it("never sends one player through the body of the other", () => {
    for (const result of ["won", "loose", "foul"] as const) {
      const tackle = first(result);
      for (let time = tackle.start; time < tackle.contact + 1.5; time += STEP) {
        const [defender, forward] = [defenderPose(time, tackle), forwardPose(time, tackle)];
        for (const point of [defender.chest, defender.head]) {
          expect(
            distance(point, forward.pelvis),
            `${result} ${time - tackle.contact}`,
          ).toBeGreaterThan(0.33);
        }
      }
    }
  });
});
