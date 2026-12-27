import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { BONES, type Skeleton } from "./body";
import {
  BEST,
  CROSS_TIME,
  crossAt,
  crossedFrom,
  decideHeader,
  headerFrom,
  headerPose,
  MEET_HEIGHT,
  type Header,
} from "./header";
import { BALL_RADIUS } from "./strike";
import { distance, type Vec } from "./vec";

const STEP = 1 / 120;
const CHANCE = headerFrom(0.6, 7.5, 2);
const AIM = { x: -2.2, y: 0.8 };
const HEADED = decideHeader(AIM, CHANCE, createRng(4));
const MISSED: Header = { at: null, met: "missed", flight: null };
/** The ball as the player sees it: +z is towards the goal. */
const ballFor = (time: number, header: Header): Vec => {
  const [x, y, z] =
    header.flight && time > 0 ? header.flight.positionAt(time) : crossAt(time, CHANCE);
  return [CHANCE.spot[0] - x, y, CHANCE.spot[2] - z];
};
const pose = (time: number, header: Header) => headerPose(time, header, ballFor(time, header));

describe("the cross", () => {
  it("goes from the wing to where it can be met, and lands if nobody does", () => {
    expect(distance(crossAt(-CROSS_TIME - 1, CHANCE), crossedFrom(CHANCE))).toBeLessThan(0.01);
    expect(distance(crossAt(0, CHANCE), CHANCE.spot)).toBeLessThan(0.01);
    let last = crossAt(-CROSS_TIME, CHANCE);
    for (let time = -CROSS_TIME; time < 3; time += STEP) {
      const at = crossAt(time, CHANCE);
      expect(at[1]).toBeGreaterThanOrEqual(BALL_RADIUS - 1e-9);
      expect(distance(at, last) / STEP).toBeLessThan(19);
      last = at;
    }
  });
});

describe("the jump", () => {
  const bones = (s: Skeleton) =>
    ([0, 1] as const).flatMap((i) => [
      [distance(s.hips[i], s.knees[i]), BONES.thigh],
      [distance(s.knees[i], s.ankles[i]), BONES.shin],
      [distance(s.shoulders[i], s.elbows[i]), BONES.upperArm],
      [distance(s.elbows[i], s.hands[i]), BONES.foreArm],
    ]);

  it.each([HEADED, MISSED])("holds together without jumps when it is met $met", (header) => {
    let last = pose(-2.4, header);
    for (let time = -2.4 + STEP; time < 2; time += STEP) {
      const now = pose(time, header);
      for (const [length, bone] of bones(now)) expect(length).toBeCloseTo(bone!, 5);
      for (const ankle of now.ankles) expect(ankle[1]).toBeGreaterThan(0.05);
      const speed = (a: Vec, b: Vec) => distance(a, b) / STEP;
      expect(speed(now.pelvis, last.pelvis), `hips ${time}`).toBeLessThan(8);
      expect(speed(now.head, last.head), `head ${time}`).toBeLessThan(10);
      for (const i of [0, 1] as const) {
        expect(speed(now.ankles[i], last.ankles[i]), `foot ${time}`).toBeLessThan(16);
        expect(speed(now.hands[i], last.hands[i]), `hand ${time}`).toBeLessThan(15);
      }
      last = now;
    }
  });

  it("puts the forehead on the ball", () => {
    const gap = distance(pose(0, HEADED).head, ballFor(0, HEADED));
    expect(gap).toBeGreaterThan(0.16);
    expect(gap).toBeLessThan(0.36);
  });

  it("is already on its way up when it stops for the player to aim", () => {
    expect(HEADED.at).toBe(BEST);
    expect(BEST).toBeGreaterThan(-CROSS_TIME);
  });

  it("leaves the grass, and the ball goes over anyone who does not", () => {
    const up = pose(0, HEADED);
    for (const ankle of up.ankles) expect(ankle[1]).toBeGreaterThan(0.4);
    expect(MEET_HEIGHT - pose(0, MISSED).head[1]).toBeGreaterThan(0.4);
  });
});
