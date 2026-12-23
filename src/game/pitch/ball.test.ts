import { describe, expect, it } from "vitest";
import { canSave, fly, GOAL, keeperReach, type Shot } from "./ball";
import { BONES } from "./body";
import { keeperPose } from "./keeper";
import { distance } from "./vec";

const shot = (x: number, y: number, extra: Partial<Shot> = {}): Shot => ({
  from: [1, 0.115, 18],
  target: { x, y },
  speed: 25,
  bend: 0,
  ...extra,
});

describe("the flight of the ball", () => {
  it("goes where it was aimed, bent or not", () => {
    for (const bend of [0, 9, -9]) {
      const flight = fly(shot(-3, 1.9, { bend }));
      const at = flight.positionAt(flight.arrival);
      expect(at[0]).toBeCloseTo(-3, 0);
      expect(at[1]).toBeCloseTo(1.9, 0);
      expect(at[2]).toBeLessThan(0.2);
    }
  });

  it("knows a goal, a save, the post and a miss", () => {
    expect(fly(shot(-3.3, 2.1)).result).toBe("goal");
    expect(fly(shot(0.4, 1)).result).toBe("saved");
    expect(fly(shot(GOAL.halfWidth + GOAL.post, 1)).result).toBe("post");
    expect(fly(shot(1, 3.4)).result).toBe("off target");
    expect(fly(shot(5, 1)).result).toBe("off target");
  });

  it("stays in the net after a goal and never sinks into the ground", () => {
    const flight = fly(shot(3.2, 0.3));
    for (let t = 0; t < 3; t += 0.02) {
      const [, y, z] = flight.positionAt(t);
      expect(y).toBeGreaterThan(0.1);
      expect(z).toBeGreaterThan(-GOAL.depth - 0.1);
      // Once in, it does not roll back out over the line.
      if (t > flight.arrival + 0.1) expect(z).toBeLessThan(0);
    }
  });

  it("stays in the keeper's hands when it is hit straight at them", () => {
    const flight = fly(shot(0.3, 1.1));
    expect(flight.positionAt(2.5)).toEqual(flight.positionAt(1.5));
    expect(flight.positionAt(2.5)[2]).toBeGreaterThan(0.2);
  });

  it("gives a harder shot a better chance", () => {
    expect(keeperReach(0.5)).toBeLessThan(keeperReach(0.9));
    expect(canSave([2, 0.6, 0], 0.9)).toBe(true);
    expect(canSave([2, 0.6, 0], 0.5)).toBe(false);
  });
});

describe("the goalkeeper", () => {
  const targets = [-3.4, -2, -1, -0.6, 0.2, 0.7, 1.2, 2.4, 3.4].flatMap((x) =>
    [0.15, 1.1, 2.2].map((y) => ({ crossing: [x, y, 0] as const, arrival: 0.75 })),
  );

  it("moves without jumps or stretched limbs, wherever the ball goes", () => {
    for (const save of targets) {
      let last = keeperPose(-0.3, save);
      for (let t = -0.3; t < 1.8; t += 1 / 240) {
        const pose = keeperPose(t, save);
        const label = `${save.crossing.join()} at ${t.toFixed(2)}`;
        for (const side of [0, 1] as const) {
          expect(distance(pose.hips[side], pose.knees[side]), label).toBeCloseTo(BONES.thigh, 3);
          expect(distance(pose.hands[side], last.hands[side]) * 240, label).toBeLessThan(14);
          expect(distance(pose.knees[side], last.knees[side]) * 240, label).toBeLessThan(16);
          expect(pose.ankles[side][1], label).toBeGreaterThan(0.05);
        }
        expect(distance(pose.pelvis, last.pelvis) * 240, label).toBeLessThan(8);
        last = pose;
      }
    }
  });

  it("gets a hand to every ball that counts as saved", () => {
    for (const save of targets) {
      if (!canSave(save.crossing, save.arrival)) continue;
      const { hands } = keeperPose(save.arrival, save);
      const nearest = Math.min(
        ...hands.map((hand) => Math.hypot(hand[0] - save.crossing[0], hand[1] - save.crossing[1])),
      );
      expect(nearest, save.crossing.join()).toBeLessThan(0.28);
    }
  });
});
