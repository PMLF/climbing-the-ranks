import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { BONES, type Skeleton } from "./body";
import { BALL_RADIUS } from "./strike";
import {
  bestStop,
  decideStop,
  isBehind,
  lastStop,
  placeOfStop,
  settledStop,
  stopBall,
  stopOf,
  stoppedPose,
  stopperPose,
  stopTiming,
  type Stop,
  type StopStyle,
} from "./stop";
import { distance, type Vec } from "./vec";

const WINDOW = 0.2;
const STEP = 1 / 120;
const STYLES: readonly StopStyle[] = ["stand", "throw", "nick", "stay", "round", "front"];
const stop = (style: StopStyle, side: 1 | -1 = 1): Stop =>
  stopOf(style, { right: 2, out: isBehind(style) ? 22 : 12 }, side, WINDOW, createRng(3));
const go = (on: Stop, off: number | null, seed = 1) =>
  decideStop(off === null ? null : bestStop(on) + off, on, createRng(seed));

/** From somebody's own coordinates to the pitch. */
const outOf = ({ at, turn }: { at: Vec; turn: number }, [x, y, z]: Vec): Vec => [
  at[0] + x * Math.cos(turn) + z * Math.sin(turn),
  y,
  at[2] - x * Math.sin(turn) + z * Math.cos(turn),
];

describe.each(STYLES)("stopping a forward: %s", (style) => {
  const on = stop(style);

  it("is won in the window, half won just outside it and lost further away", () => {
    for (const side of [-1, 1]) {
      expect(go(on, side * 0.09).result).toBe("won");
      expect(go(on, side * 0.15).result).toBe("loose");
      expect(go(on, side * 0.25).result).toBe("lost");
    }
    expect(go(on, null).result).toBe("lost");
    expect(go(on, 0.5).at).toBeNull();
    for (let time = -1.6; time < lastStop(on); time += 0.013) {
      const won = decideStop(time, on, createRng(1)).result === "won";
      expect(stopTiming(time, on) === 1).toBe(won);
    }
  });

  it("never costs a goal", () => {
    for (let seed = 1; seed <= 80; seed++) {
      for (const off of [null, -0.4, 0.3]) {
        expect(go(on, off, seed).against?.result).not.toBe("goal");
      }
    }
  });

  it.each([null, -0.5, -0.15, 0, 0.09, 0.15, 0.3])("moves as people do when %s s off", (off) => {
    for (const side of [1, -1] as const) {
      const now = stop(style, side);
      const play = go(now, off);
      const bones = (s: Skeleton) => {
        for (const i of [0, 1] as const) {
          expect(distance(s.hips[i], s.knees[i])).toBeCloseTo(BONES.thigh, 5);
          expect(distance(s.shoulders[i], s.elbows[i])).toBeCloseTo(BONES.upperArm, 5);
          expect(s.ankles[i][1]).toBeGreaterThan(0.04);
        }
      };
      const at = (time: number) => {
        const defender = stopperPose(time, now, play);
        const forward = stoppedPose(time, now, play);
        bones(defender);
        bones(forward.pose);
        const place = placeOfStop(now);
        return {
          ball: stopBall(time, now, play),
          hips: [outOf(place, defender.pelvis), outOf(forward, forward.pose.pelvis)] as const,
          feet: [
            ...defender.ankles.map((ankle) => outOf(place, ankle)),
            ...forward.pose.ankles.map((ankle) => outOf(forward, ankle)),
          ],
        };
      };
      let last = at(-1.6);
      for (let time = -1.6 + STEP; time < settledStop(play, now) + 1.5; time += STEP) {
        const next = at(time);
        const speed = (a: Vec, b: Vec) => distance(a, b) / STEP;
        const when = `${off} ${time.toFixed(2)}`;
        expect(speed(next.ball, last.ball), `ball ${when}`).toBeLessThan(26);
        expect(next.ball[1]).toBeGreaterThanOrEqual(BALL_RADIUS - 1e-6);
        next.hips.forEach((hips, i) =>
          expect(speed(hips, last.hips[i]!), `hips ${i} ${when}`).toBeLessThan(9),
        );
        next.feet.forEach((foot, i) =>
          expect(speed(foot, last.feet[i]!), `foot ${i} ${when}`).toBeLessThan(18),
        );
        expect(distance(next.hips[0], next.hips[1]), `apart ${when}`).toBeGreaterThan(0.3);
        last = next;
      }
    }
  });

  it("gets a foot or a body to every ball that is won", () => {
    const play = go(on, 0);
    let nearest = Infinity;
    for (let time = play.at!; time < 1.4; time += STEP) {
      const pose = stopperPose(time, on, play);
      const ball = stopBall(time, on, play);
      const parts = [...pose.ankles, ...pose.knees, pose.pelvis];
      for (const part of parts) {
        nearest = Math.min(nearest, distance(outOf(placeOfStop(on), part), ball));
      }
    }
    expect(nearest).toBeLessThan(0.36);
  });
});
