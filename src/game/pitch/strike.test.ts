import { describe, expect, it } from "vitest";
import { ANKLE, BONES, facing, type Skeleton } from "./body";
import { BALL_RADIUS, STRIKE_END, STRIKE_START, STRIKE_STEPS, strikePose } from "./strike";
import { add, combine, distance, dot, normalise, scale, sub, type Vec } from "./vec";

const STEP = 1 / 240;
const times: number[] = [];
for (let t = STRIKE_START; t <= STRIKE_END; t += STEP) times.push(t);

const bones: [string, number, (s: Skeleton, i: 0 | 1) => number][] = [
  ["thigh", BONES.thigh, (s, i) => distance(s.hips[i], s.knees[i])],
  ["shin", BONES.shin, (s, i) => distance(s.knees[i], s.ankles[i])],
  ["upper arm", BONES.upperArm, (s, i) => distance(s.shoulders[i], s.elbows[i])],
  ["forearm", BONES.foreArm, (s, i) => distance(s.elbows[i], s.hands[i])],
];

const flat = (at: Vec): Vec => [at[0], 0, at[2]];
const facingToes = (yaw: number): Vec => scale(facing(yaw), 0.12);
const kneeBend = (s: Skeleton, i: 0 | 1): number => {
  const thigh = normalise(sub(s.knees[i], s.hips[i]));
  const shin = normalise(sub(s.ankles[i], s.knees[i]));
  return (Math.acos(dot(thigh, shin)) * 180) / Math.PI;
};

describe("the shot", () => {
  it("keeps every bone the same length", () => {
    for (const t of times) {
      const pose = strikePose(t);
      for (const [name, size, measure] of bones) {
        for (const side of [0, 1] as const) {
          expect(measure(pose, side), `${name} at ${t.toFixed(2)}`).toBeCloseTo(size, 3);
        }
      }
    }
  });

  it("never slides or lifts a foot that is on the grass", () => {
    // The heel or the ball of the foot, whichever carries the weight, stays where it landed.
    const sole = (time: number, side: 0 | 1, ahead: number): Vec => {
      const { ankles, toes } = strikePose(time);
      const toe = normalise(toes[side]);
      const below = normalise(sub([0, -1, 0], scale(toe, -toe[1])));
      return combine([ankles[side], 1], [toe, ahead], [below, ANKLE]);
    };
    const sides = [STRIKE_STEPS.left, STRIKE_STEPS.right] as const;
    sides.forEach((steps, side) => {
      for (const step of steps) {
        const down = times.filter((t) => t > step.from + 0.06 && t < step.to);
        for (const t of down) {
          const off = distance(sole(t, side as 0 | 1, 0.12), add(step.spot, facingToes(step.yaw)));
          expect(off, `${side} at ${t.toFixed(2)}`).toBeLessThan(0.02);
        }
      }
    });
  });

  it("runs like people do: short contacts, landing near the body, heels folding up behind", () => {
    const running = [STRIKE_STEPS.left[2]!, STRIKE_STEPS.right[2]!];
    running.forEach((step, side) => {
      const index = side as 0 | 1;
      expect(step.to - step.from).toBeLessThan(0.23);
      const landing = strikePose(step.from);
      expect(distance(flat(landing.ankles[index]), flat(landing.pelvis))).toBeLessThan(0.32);
      const folded = times
        .filter((t) => t > step.from - 0.4 && t < step.from)
        .map((t) => kneeBend(strikePose(t), index));
      expect(Math.max(...folded)).toBeGreaterThan(95);
      expect(Math.max(...folded)).toBeLessThan(125);
    });
  });

  it("never stops or stutters between setting off and the kick", () => {
    const speeds = times
      .filter((t) => t > -2 && t < -0.05)
      .map((t) => distance(flat(strikePose(t + STEP).pelvis), flat(strikePose(t).pelvis)) / STEP);
    expect(Math.min(...speeds)).toBeGreaterThan(1);
    expect(Math.max(...speeds)).toBeLessThan(4.5);
    speeds.slice(1).forEach((speed, i) => expect(Math.abs(speed - speeds[i]!)).toBeLessThan(0.12));
  });

  it("keeps the feet out of the ground", () => {
    for (const t of times) {
      for (const ankle of strikePose(t).ankles) {
        expect(ankle[1], t.toFixed(2)).toBeGreaterThan(ANKLE - 0.02);
      }
    }
  });

  it("meets the ball with the instep at the moment it leaves", () => {
    const { ankles, toes } = strikePose(0);
    const ball: Vec = [0, BALL_RADIUS, 0];
    // The closest the foot, from ankle to toes, gets to the middle of the ball.
    const along = Math.min(0.17, Math.max(0, dot(sub(ball, ankles[1]), normalise(toes[1]))));
    const nearest: Vec = [0, 1, 2].map((i) => ankles[1][i]! + toes[1][i]! * along) as never;
    expect(distance(nearest, ball)).toBeGreaterThan(BALL_RADIUS * 0.75);
    expect(distance(nearest, ball)).toBeLessThan(BALL_RADIUS + 0.06);
  });

  it("swings fastest at the ball, at the speed of a real shot", () => {
    const speed = (t: number) =>
      distance(strikePose(t + STEP).ankles[1], strikePose(t - STEP).ankles[1]) / (2 * STEP);
    const fastest = times.reduce((best, t) => (speed(t) > speed(best) ? t : best));
    expect(Math.abs(fastest)).toBeLessThan(0.06);
    expect(speed(fastest)).toBeGreaterThan(10);
    expect(speed(fastest)).toBeLessThan(24);
  });

  it("has no jumps: nothing speeds up faster than a body can", () => {
    const track = (pick: (s: Skeleton) => Vec, limit: number, name: string) => {
      const points = times.map((t) => pick(strikePose(t)));
      for (let i = 1; i < points.length; i++) {
        const speed = distance(points[i]!, points[i - 1]!) / STEP;
        expect(speed, `${name} at ${times[i]!.toFixed(3)}`).toBeLessThan(limit);
      }
    };
    track((s) => s.pelvis, 5, "hips");
    track((s) => s.head, 6, "head");
    track((s) => s.hands[0], 11, "left hand");
    track((s) => s.hands[1], 11, "right hand");
    track((s) => s.knees[0], 13, "left knee");
    track((s) => s.knees[1], 14, "right knee");
    track((s) => s.ankles[0], 14, "left foot");
    track((s) => s.ankles[1], 24, "right foot");
  });
});
