import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { decideAerial, highBall, highBallAt, keeperHands, type Duty } from "./aerial";
import { BEST, CROSS_TIME, headerPose, leapTiming } from "./header";
import { distance, type Vec } from "./vec";

const WINDOW = 0.22;
const DUTIES: readonly Duty[] = ["head", "catch", "punch"];
const ball = (duty: Duty, side: 1 | -1 = 1) => highBall(duty, { right: 1, out: 6 }, side, WINDOW);
const jump = (duty: Duty, off: number | null, seed = 1) =>
  decideAerial(off === null ? null : BEST + off, ball(duty), createRng(seed));

describe.each(DUTIES)("a cross to %s", (duty) => {
  it("is won in the window, half won just outside it and lost further away", () => {
    for (const side of [-1, 1]) {
      expect(jump(duty, side * 0.1).result).toBe("won");
      expect(jump(duty, side * 0.17).result).toBe("loose");
      expect(jump(duty, side * 0.3).result).toBe("lost");
    }
    expect(jump(duty, null).result).toBe("lost");
    for (let time = -1.2; time < -0.25; time += 0.013) {
      expect(leapTiming(time, WINDOW) === 1).toBe(jump(duty, time - BEST).result === "won");
    }
  });

  it("is only a goal when a goalkeeper came and missed it", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { against } = jump(duty, null, seed);
      expect(against!.result).toBe(duty === "head" ? "off target" : "goal");
    }
    expect(jump(duty, 0).against).toBeNull();
  });

  it("moves the ball without a jump, whatever comes of it", () => {
    for (const side of [1, -1] as const) {
      const on = ball(duty, side);
      const hands: Vec = [on.spot[0], on.spot[1] - 0.05, on.spot[2]];
      for (const off of [0, 0.17, 0.3]) {
        const play = decideAerial(BEST + off, on, createRng(2));
        let last = highBallAt(-CROSS_TIME, on, play, hands);
        for (let time = -CROSS_TIME; time < 2.5; time += 1 / 60) {
          const at = highBallAt(time, on, play, hands);
          expect(at.every(Number.isFinite)).toBe(true);
          expect(distance(at, last) * 60, `${off} ${time}`).toBeLessThan(24);
          last = at;
        }
      }
    }
  });
});

it("puts a keeper's hands on a ball above every head", () => {
  const on = ball("catch");
  const at: Vec = [0, on.spot[1], 0];
  const header = { at: BEST, met: "cleanly" as const, flight: null };
  const pose = headerPose(0, header, at, (time, chest) =>
    keeperHands(time, chest, at, "catch", true),
  );
  for (const hand of pose.hands) expect(distance(hand, at)).toBeLessThan(0.3);
  expect(pose.head[1]).toBeLessThan(on.spot[1] - 0.2);
});
