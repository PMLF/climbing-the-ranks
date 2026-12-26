import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { layOffAt } from "../shots";
import { GOAL } from "./ball";
import { decideLayOff, layingOff, layOffBall, layOffMan, settledLayOff } from "./layoff";
import { BEST_SWING } from "./finish";
import { BEST } from "./header";
import { spotOf } from "./runners";
import { distance, type Vec } from "./vec";

const PLACES = [
  { by: "head", right: 0.8, out: 8 },
  { by: "head", right: -2.6, out: 6 },
  { by: "head", right: 2.4, out: 5.8 },
  { by: "foot", right: 1.8, out: 8 },
  { by: "foot", right: 1.4, out: 11 },
  { by: "foot", right: 1.5, out: 12.5, held: true },
] as const;
const on = (place: (typeof PLACES)[number], seed: number) =>
  layOffAt(place, 3, createRng(seed), "safe");
const bestOf = (by: "head" | "foot") => (by === "head" ? BEST : BEST_SWING);
const seeds = Array.from({ length: 60 }, (_, i) => i + 1);

describe.each(PLACES)("sending it on with the $by from $right, $out", (place) => {
  const best = bestOf(place.by);

  it("always gets to a team-mate who is onside when it is well timed", () => {
    for (const seed of seeds) {
      const ball = on(place, seed);
      const play = decideLayOff(best, ball, createRng(seed));
      expect(["assist", "mate saved"]).toContain(play.result);
      expect(play.flight!.result).toBe(play.result === "assist" ? "goal" : "saved");
      expect(Math.abs(play.flight!.crossing[0])).toBeLessThan(GOAL.halfWidth);
      expect(spotOf(ball.mate, 0)[2]).toBeGreaterThan(ball.way.chance.spot[2]);
      expect(distance(play.flight!.positionAt(0), ball.at)).toBeLessThan(0.5);
    }
  });

  it("comes loose when it is a little early, and is missed when nobody goes", () => {
    const ball = on(place, 1);
    expect(decideLayOff(null, ball, createRng(1)).result).toBe("missed");
    expect(decideLayOff(best - 0.6, ball, createRng(1)).result).toBe("missed");
    expect(ball.way.timing(best)).toBe(1);
    let time = best;
    while (ball.way.timing(time) === 1) time -= 0.005;
    expect(decideLayOff(time - 0.03, ball, createRng(1)).result).toBe("loose");
  });

  it("moves the ball without jumps, above the grass", () => {
    for (const seed of seeds.slice(0, 15)) {
      const ball = on(place, seed);
      for (const at of [null, best, best - 0.25]) {
        const play = decideLayOff(at, ball, createRng(seed));
        let before = layOffBall(-1, ball, play);
        for (let time = -0.99; time < settledLayOff(play, ball); time += 0.01) {
          const now = layOffBall(time, ball, play);
          expect(distance(before, now)).toBeLessThan(0.4);
          expect(now[1]).toBeGreaterThan(0.05);
          before = now;
        }
      }
    }
  });

  it("keeps everybody apart, upright and moving at a speed people run at", () => {
    for (const seed of seeds.slice(0, 15)) {
      const ball = on(place, seed);
      for (const at of [null, best]) {
        const play = decideLayOff(at, ball, createRng(seed));
        const all = (time: number) => {
          const men = [
            layingOff(time, ball, play),
            layOffMan("mate", time, ball, play),
            layOffMan("marker", time, ball, play),
            ...(ball.holder ? [layOffMan("holder", time, ball, play)] : []),
          ];
          for (const { pose } of men) expect(pose.head[1]).toBeGreaterThan(pose.pelvis[1] + 0.3);
          return men.map(hips);
        };
        let before = all(-1);
        for (let time = -0.96; time < 1.4; time += 0.04) {
          const now = all(time);
          now.forEach((man, i) => expect(distance(man, before[i]!) / 0.04).toBeLessThan(8));
          now.forEach((man, i) => {
            for (const other of now.slice(i + 1))
              expect(distance(man, other)).toBeGreaterThan(0.55);
          });
          before = now;
        }
      }
    }
  });
});

function hips({ at, turn, pose }: ReturnType<typeof layingOff>): Vec {
  const [x, , z] = pose.pelvis;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [at[0] + x * cos + z * sin, 0, at[2] - x * sin + z * cos];
}

it("meets the ball with the head, or with a foot", () => {
  for (const place of PLACES) {
    for (const seed of seeds.slice(0, 20)) {
      const ball = on(place, seed);
      const play = decideLayOff(bestOf(place.by), ball, createRng(seed));
      const { at, turn, pose } = layingOff(0, ball, play);
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const world = ([x, y, z]: Vec): Vec => [
        at[0] + x * cos + z * sin,
        y,
        at[2] - x * sin + z * cos,
      ];
      const parts = place.by === "head" ? [pose.head] : pose.ankles;
      const near = Math.min(...parts.map((part) => distance(world(part), ball.way.chance.spot)));
      expect(near).toBeLessThan(0.45);
    }
  }
});
