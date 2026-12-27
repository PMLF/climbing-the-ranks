import { describe, expect, it } from "vitest";
import { MOMENTS, type ShotSpot } from "../moments";
import { createRng } from "../rng";
import { GOAL } from "./ball";
import { BONES, type Skeleton } from "./body";
import {
  decideDive,
  faceShot,
  FIRST_READ,
  hangTime,
  isTime,
  reading,
  stretchTime,
  type Dive,
  type Faced,
} from "./dive";
import { keeperPose } from "./keeper";
import { blurFor } from "../shots";
import { cross, distance, dot } from "./vec";

const STEP = 1 / 120;
const rng = createRng(11);
const shots = Array.from({ length: 60 }, (_, i) =>
  faceShot(rng, i % 2 ? { right: 1.5, out: 16 } : { right: -2, out: 22 }),
);
/** Going for the middle of the ring at a moment. */
const guess = (faced: Faced, at: number, blur: number): Dive => {
  const { x, y } = reading(faced, at, blur);
  return { at, x, y };
};
/** The last moment from which somebody can still be at full stretch in time, less a little. */
const goodTime = (faced: Faced) => faced.arrival - stretchTime(faced.meets.x) - 0.11;
const at = (faced: Faced) => ({ x: faced.meets.x, y: faced.meets.y });
const wide = shots.filter(({ meets }) => Math.abs(meets.x) > 1.6);
/** How many are saved this much before or after the good moment, by somebody who knows the spot. */
const kept = (off: number, among = wide) =>
  among.filter((faced) => decideDive(faced, { at: goodTime(faced) + off, ...at(faced) }).saved)
    .length / among.length;

describe("reading a shot", () => {
  it("always has the spot inside the ring, which only gets smaller", () => {
    for (const faced of shots) {
      const { target } = faced.shot;
      let last = Infinity;
      for (let time = FIRST_READ; time < faced.arrival; time += 0.02) {
        const { x, y, r } = reading(faced, time, 1);
        expect(Math.hypot(x - target.x, y - target.y)).toBeLessThan(r);
        expect(r).toBeLessThanOrEqual(last);
        last = r;
      }
    }
  });

  it("faces shots that are on target, on both sides", () => {
    for (const { shot, flight } of shots) {
      expect(Math.abs(shot.target.x)).toBeLessThan(GOAL.halfWidth);
      expect(shot.target.y).toBeLessThan(GOAL.height);
      expect(flight.result).toBe("goal");
    }
    const left = shots.filter(({ shot }) => shot.target.x < 0).length;
    expect(left).toBeGreaterThan(15);
    expect(left).toBeLessThan(45);
  });
});

describe("the dive", () => {
  it("has a right moment: too early he is down already, and too late he does not get there", () => {
    expect(wide.length).toBeGreaterThan(20);
    expect(kept(0)).toBe(1);
    expect(kept(-0.4)).toBeLessThan(0.35);
    expect(kept(0.35)).toBe(0);
  });

  it("can wait for a ball close to him, and must leave early for one far away", () => {
    expect(stretchTime(2.6)).toBeGreaterThan(stretchTime(1));
    expect(hangTime(0.6)).toBeGreaterThan(hangTime(2));
  });

  it("goes as far as he is sent, and no further", () => {
    const [faced] = wide;
    const { x, y } = faced!.meets;
    const time = goodTime(faced!);
    expect(decideDive(faced!, { at: time, x, y }).saved).toBe(true);
    expect(decideDive(faced!, { at: time, x: x * 0.4, y }).saved).toBe(false);
    expect(decideDive(faced!, { at: time, x: -x, y }).saved).toBe(false);
  });

  it("shows when it is time, and then it is", () => {
    for (const faced of shots) {
      let shown = 0;
      for (let time = -0.6; time < faced.arrival; time += 0.01) {
        if (!isTime(faced, time)) continue;
        shown += 0.01;
        expect(decideDive(faced, { at: time, ...at(faced) }).saved).toBe(true);
      }
      expect(shown).toBeGreaterThan(0.15);
    }
  });

  it("rewards a better keeper, and is never certain for an average one", () => {
    const saved = (blur: number) =>
      shots.filter((faced) => decideDive(faced, guess(faced, goodTime(faced), blur)).saved).length /
      shots.length;
    expect(saved(0.6)).toBeGreaterThan(saved(1.2));
    expect(saved(0.9)).toBeLessThan(0.95);
  });

  it("treats a dive after the ball is in as no dive at all", () => {
    const [faced] = shots;
    const late = { at: faced!.arrival + 0.1, ...faced!.shot.target };
    expect(decideDive(faced!, late).save).toEqual(decideDive(faced!, null).save);
  });

  const bones = (s: Skeleton) =>
    ([0, 1] as const).flatMap((i) => [
      [distance(s.hips[i], s.knees[i]), BONES.thigh],
      [distance(s.knees[i], s.ankles[i]), BONES.shin],
      [distance(s.shoulders[i], s.elbows[i]), BONES.upperArm],
      [distance(s.elbows[i], s.hands[i]), BONES.foreArm],
    ]);

  it.each([-0.8, -0.2, 0.1, 0.4])(
    "faces the pitch from the first step to the grass, chosen at %s",
    (at) => {
      for (const faced of shots) {
        const { save } = decideDive(faced, guess(faced, at, 0.9));
        for (let time = at; time < faced.arrival + 1.5; time += 0.03) {
          const { up, chestRight, look } = keeperPose(time, save);
          const front = cross(up, chestRight);
          // His back is never where his front was, and nor is his face.
          expect(front[2]).toBeGreaterThan(0.35);
          expect(dot(look, front)).toBeGreaterThan(0.3);
          expect(look[2]).toBeGreaterThan(0.25);
        }
      }
    },
  );

  it.each([-0.8, 0.1, 0.4, 0.6])("moves without jumps when chosen at %s", (at) => {
    for (const faced of shots.slice(0, 16)) {
      const { save } = decideDive(faced, guess(faced, at, 0.9));
      // Until the choice, the keeper is drawn standing.
      const first = Math.min(0, at);
      let last = keeperPose(first, null);
      for (let time = first + STEP; time < faced.arrival + 1.5; time += STEP) {
        const pose = keeperPose(time, time < at ? null : save);
        for (const [length, bone] of bones(pose)) expect(length).toBeCloseTo(bone!, 5);
        expect(distance(pose.pelvis, last.pelvis) / STEP).toBeLessThan(9);
        last = pose;
      }
    }
  });

  it("has the gloves at the ball when it is saved, and away from it when it is not", () => {
    for (const faced of shots) {
      for (const at of [-0.5, 0.1, 0.3, 0.5]) {
        const { saved: kept, save } = decideDive(faced, guess(faced, at, 1));
        const { hands } = keeperPose(faced.arrival, save);
        const { x, y } = faced.shot.target;
        const off = Math.min(...hands.map((hand) => Math.hypot(hand[0] - x, hand[1] - y)));
        // Already down, the arm is along the grass and the ball runs into it.
        const lying = kept && y < 0.5 ? 0.5 : 0.35;
        if (kept) expect(off).toBeLessThan(lying);
        // Further than the ball and a glove are wide.
        else expect(off).toBeGreaterThan(0.2);
      }
    }
  });
});

describe("the shots faced in matches", () => {
  /** Somebody whose timing and aim are a little off, going for the middle of the ring. */
  const usual = (facing: ShotSpot) => {
    const seeds = Array.from({ length: 300 }, (_, i) => i * 31 + 1);
    const blur = blurFor(0, facing);
    return (
      seeds.filter((seed) => {
        const luck = createRng(seed);
        const faced = faceShot(luck, facing);
        const off = () => luck.next() + luck.next() + luck.next() - 1.5;
        const at = goodTime(faced) + off() * 0.2;
        const { x, y } = reading(faced, at, blur);
        return decideDive(faced, { at, x: x + off() * 0.5, y: y + off() * 0.5 }).saved;
      }).length / seeds.length
    );
  };

  const faced = MOMENTS.flatMap(({ id, options }) => {
    const shares = options.map(({ facing }) => (facing ? usual(facing) : null));
    return shares.every((share) => share !== null) ? [[id, ...shares] as const] : [];
  });

  it.each(faced)("%s: safer is easier, and it is never hopeless", (id, ...shares) => {
    const [safe, balanced, risky] = shares as [number, number, number];
    // Penalties mostly go in.
    if (id === "their-kick") {
      expect(safe).toBeGreaterThan(risky + 0.02);
      expect(safe).toBeLessThan(0.45);
      expect(risky).toBeGreaterThan(0.15);
      return;
    }
    expect(safe).toBeGreaterThan(balanced + 0.03);
    expect(balanced).toBeGreaterThan(risky + 0.01);
    expect(safe).toBeGreaterThan(0.5);
    expect(risky).toBeGreaterThan(0.2);
  });
});
