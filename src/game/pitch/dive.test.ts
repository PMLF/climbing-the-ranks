import { describe, expect, it } from "vitest";
import { MOMENTS, type ShotSpot } from "../moments";
import { createRng } from "../rng";
import { GOAL } from "./ball";
import { BONES, type Skeleton } from "./body";
import { decideDive, faceShot, FIRST_READ, reading, type Dive } from "./dive";
import { keeperPose } from "./keeper";
import { distance } from "./vec";

const STEP = 1 / 120;
const rng = createRng(11);
const shots = Array.from({ length: 60 }, (_, i) =>
  faceShot(rng, i % 2 ? { right: 1.5, out: 16 } : { right: -2, out: 22 }),
);
/** Going for the middle of the ring at a moment. */
const guess = (faced: (typeof shots)[number], at: number, blur: number): Dive => {
  const { x, y } = reading(faced, at, blur);
  return { at, x, y };
};
const saved = (at: number, blur: number) =>
  shots.filter((faced) => decideDive(faced, guess(faced, at, blur)).saved).length / shots.length;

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
  it("is best a little after the strike: neither a blind guess nor too late", () => {
    expect(saved(0.15, 0.9)).toBeGreaterThan(saved(-0.9, 0.9));
    expect(saved(0.15, 0.9)).toBeGreaterThan(saved(0.62, 0.9));
  });

  it("rewards a better keeper, and is never certain for an average one", () => {
    expect(saved(0.1, 0.6)).toBeGreaterThan(saved(0.1, 1.2));
    expect(saved(0.1, 0.9)).toBeLessThan(0.9);
  });

  it("can end well or badly wherever the shot goes", () => {
    for (const faced of shots) {
      const { x, y } = faced.shot.target;
      expect(decideDive(faced, { at: -0.2, x, y }).saved).toBe(true);
      expect(decideDive(faced, { at: -0.2, x: -x - Math.sign(x), y }).saved).toBe(false);
    }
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

  it.each([-0.8, 0.1, 0.4, 0.6])("moves without jumps when chosen at %s", (at) => {
    for (const faced of shots.slice(0, 16)) {
      const { save } = decideDive(faced, guess(faced, at, 0.9));
      // Until the choice, the keeper is drawn standing.
      let last = keeperPose(0, null);
      for (let time = STEP; time < faced.arrival + 1.5; time += STEP) {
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
        if (kept) expect(off).toBeLessThan(0.35);
        // Further than the ball and a glove are wide.
        else expect(off).toBeGreaterThan(0.2);
      }
    }
  });
});

describe("the shots faced in matches", () => {
  /** How often the ring is trusted at any moment in the first part of the flight and it is saved. */
  const usual = (facing: ShotSpot) => {
    const shares = [0, 0.1, 0.2, 0.3, 0.4].map((at) => {
      const seeds = Array.from({ length: 120 }, (_, i) => i * 31 + 1);
      const kept = seeds.filter((seed) => {
        const faced = faceShot(createRng(seed), facing);
        return decideDive(faced, { at, ...reading(faced, at, 0.9) }).saved;
      });
      return kept.length / seeds.length;
    });
    return shares.reduce((sum, share) => sum + share, 0) / shares.length;
  };

  const faced = MOMENTS.flatMap(({ id, options }) => {
    const shares = options.map(({ facing }) => (facing ? usual(facing) : null));
    return shares.every((share) => share !== null) ? [[id, ...shares] as const] : [];
  });

  it.each(faced)("%s: safer is easier, and it is never hopeless", (id, ...shares) => {
    const [safe, balanced, risky] = shares as [number, number, number];
    // Penalties mostly go in: whoever goes early and guesses well saves some of them.
    if (id === "their-kick") {
      expect(safe).toBeGreaterThan(risky + 0.03);
      expect(safe).toBeLessThan(0.4);
      expect(risky).toBeGreaterThan(0.04);
      return;
    }
    expect(safe).toBeGreaterThan(balanced + 0.05);
    expect(balanced).toBeGreaterThan(risky + 0.03);
    // These are the odds without any sense of timing.
    expect(safe).toBeGreaterThan(0.55);
    expect(risky).toBeGreaterThan(0.2);
  });
});
