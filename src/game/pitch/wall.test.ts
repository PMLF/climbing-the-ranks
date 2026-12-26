import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { chanceFor, freeKickSpot } from "../shots";
import { chances, takeShot } from "./aim";
import { canSave, fly } from "./ball";
import { BONES } from "./body";
import { distance } from "./vec";
import { freeKick, PRACTICE_KICK, wallPose } from "./wall";

const spots = Array.from({ length: 60 }, (_, seed) => freeKickSpot(createRng(seed)));
const GRID = [-3.3, -2.7, -2.1, -1, 0, 1, 2.1, 2.7, 3.3].flatMap((x) =>
  [0.4, 1, 1.6, 2.1].map((y) => ({ x, y })),
);

describe("the wall", () => {
  it("stands ten yards from the ball, side by side, on the way to the near post", () => {
    for (const { right, out } of spots) {
      const { spot, wall } = freeKick([right, 0, out], 1);
      const { men, keeper } = wall!;
      expect(men.length).toBeGreaterThanOrEqual(3);
      for (const man of men) {
        expect(distance(man, spot)).toBeGreaterThan(9);
        expect(man[2]).toBeGreaterThan(0);
      }
      men.slice(1).forEach((man, i) => expect(distance(man, men[i]!)).toBeCloseTo(0.52, 2));
      // The keeper looks after the side they leave open.
      expect(Math.sign(keeper)).toBe(-Math.sign(right));
    }
  });

  it("stops a low ball at the near post, and not one that goes over", () => {
    const at = (x: number, y: number) => takeShot({ x, y }, createRng(1), sure).result;
    const sure = { ...PRACTICE_KICK, unsteady: 0 };
    expect(at(2.7, 0.4)).toBe("blocked");
    expect(at(2.7, 2)).toBe("goal");
    expect(at(-2.7, 0.4)).toBe("saved");
  });

  it("sends the ball back when it is hit, and never lets it through", () => {
    const flight = takeShot({ x: 2.7, y: 0.4 }, createRng(1), { ...PRACTICE_KICK, unsteady: 0 });
    const hit = flight.positionAt(flight.arrival)[2];
    for (let time = flight.arrival; time < 3; time += 0.02) {
      expect(flight.positionAt(time)[2]).toBeGreaterThan(hit - 0.2);
    }
  });

  it("leaves a way to score from anywhere, for anyone, and never a sure one", () => {
    for (const spot of spots) {
      for (const [modifier, least, most] of [
        [-3, 0.08, 0.5],
        [3, 0.1, 0.6],
        [10, 0.25, 0.8],
      ] as const) {
        const chance = chanceFor(spot, modifier);
        const best = Math.max(...GRID.map((aim) => chances(aim, chance).goal));
        expect(best, `${spot.right}, ${spot.out}, ${modifier}`).toBeGreaterThan(least);
        expect(best, `${spot.right}, ${spot.out}, ${modifier}`).toBeLessThan(most);
      }
    }
  });

  it("changes nothing for a shot without one", () => {
    const shot = { from: [0, 0.11, 18] as const, target: { x: 1, y: 1 }, speed: 25, bend: 0 };
    const flight = fly(shot);
    expect(flight.result === "saved").toBe(canSave(flight.crossing, flight.arrival));
  });

  it("jumps without stretched limbs, sinking feet or sudden moves", () => {
    let last = wallPose(-1, [0, 0, 9]);
    for (let time = -1; time < 2; time += 1 / 240) {
      const pose = wallPose(time, [0, 0, 9]);
      for (const side of [0, 1] as const) {
        const label = `${side} at ${time.toFixed(2)}`;
        expect(distance(pose.knees[side], pose.ankles[side]), label).toBeCloseTo(BONES.shin, 3);
        expect(pose.ankles[side][1], label).toBeGreaterThan(0.05);
        expect(distance(pose.ankles[side], last.ankles[side]) * 240, label).toBeLessThan(9);
        expect(distance(pose.hands[side], last.hands[side]) * 240, label).toBeLessThan(9);
      }
      last = pose;
    }
  });
});
