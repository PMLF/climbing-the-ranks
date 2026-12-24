import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import {
  AIM_LIMITS,
  aimFromKey,
  aimFromPull,
  chances,
  describeAim,
  describeResult,
  FIRST_AIM,
  PRACTICE,
  riskOf,
  spread,
  takeShot,
} from "./aim";
import { fly, GOAL } from "./ball";

describe("aiming", () => {
  it("works like a catapult: pull left to aim right, further down to aim higher", () => {
    expect(aimFromPull(-0.5, 0.2).x).toBeGreaterThan(0);
    expect(aimFromPull(0.5, 0.2).x).toBeLessThan(0);
    expect(aimFromPull(0, 0.8).y).toBeGreaterThan(aimFromPull(0, 0.2).y);
  });

  it("stays within reach however far the pull or however often a key is pressed", () => {
    expect(aimFromPull(-9, 9)).toEqual({ x: AIM_LIMITS.x, y: AIM_LIMITS.y });
    let aim = FIRST_AIM;
    for (let i = 0; i < 100; i++) aim = aimFromKey(aimFromKey(aim, "ArrowLeft")!, "ArrowDown")!;
    expect(aim.x).toBe(-AIM_LIMITS.x);
    expect(aim.y).toBeGreaterThan(0);
  });

  it("ignores keys that do not aim", () => {
    for (const key of ["Tab", "a", "constructor"]) expect(aimFromKey(FIRST_AIM, key)).toBeNull();
  });
});

describe("the risk of a shot", () => {
  it("is safe at the keeper, balanced by the post and risky in the top corner", () => {
    expect(riskOf({ x: 0.3, y: 0.8 }, PRACTICE)).toBe("safe");
    expect(riskOf({ x: 3.1, y: 0.5 }, PRACTICE)).toBe("balanced");
    expect(riskOf({ x: -3.2, y: 2.1 }, PRACTICE)).toBe("risky");
  });

  it("pays: the safest shots are saved and no shot is certain", () => {
    expect(chances({ x: 0.3, y: 0.8 }, PRACTICE).goal).toBeLessThan(0.05);
    const best = Math.max(
      ...[2.5, 2.8, 3.1, 3.4].map((x) => chances({ x, y: 0.5 }, PRACTICE).goal),
    );
    expect(best).toBeGreaterThan(0.4);
    expect(best).toBeLessThan(0.7);
  });

  it("matches what happens when the shots are taken", () => {
    const aim = { x: 3, y: 0.6 };
    const rng = createRng(4);
    const goals = Array.from({ length: 600 }, () => takeShot(aim, rng, PRACTICE)).filter(
      (flight) => flight.result === "goal",
    );
    expect(goals.length / 600).toBeCloseTo(chances(aim, PRACTICE).goal, 1);
  });

  it("never sends the ball outside the ring that is shown", () => {
    const aim = { x: -2.6, y: 1.8 };
    const rng = createRng(9);
    for (let i = 0; i < 200; i++) {
      const [x, y] = takeShot(aim, rng, PRACTICE).crossing;
      expect(Math.hypot(x - aim.x, y - aim.y)).toBeLessThanOrEqual(spread(aim, PRACTICE) + 1e-9);
    }
  });
});

describe("the words", () => {
  it("say where the aim is", () => {
    expect(describeAim({ x: 0, y: 0.3 })).toBe("Low, centre");
    expect(describeAim({ x: -3, y: 2 })).toBe("High, left corner");
    expect(describeAim({ x: 3.9, y: 1 })).toBe("Mid-height, outside the right post");
  });

  it("say what happened", () => {
    const said = (x: number, y: number) =>
      describeResult(fly({ from: [0.8, 0.115, 18], target: { x, y }, speed: 25, bend: 0 }));
    expect(said(3.4, 0.4)).toBe("Goal!");
    expect(said(0, 1)).toBe("Saved");
    expect(said(GOAL.halfWidth, 1)).toBe("Off the post");
    expect(said(1, GOAL.height + 0.06)).toBe("Off the bar");
    expect(said(4.5, 1)).toBe("Wide");
    expect(said(0, 3)).toBe("Over the bar");
  });
});
