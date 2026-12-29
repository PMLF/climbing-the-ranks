import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { chanceFor, cornerSkill, layOffAt, skillFor, tackleWindow } from "../shots";
import { chances, riskOf, type Aim } from "./aim";
import { cornerOf, decideCorner, isFree, meetsCorner } from "./corner";
import { practicePlay } from "./generate";
import { decideLayOff } from "./layoff";
import { decideOpen, leanAt, pastSwing } from "./open";
import { spotOf } from "./runners";
import { looseAt, swingFor, timingAt, widened } from "./steady";
import { bestStop, decideStop, stopOf, stopTiming, timingOfStop } from "./stop";
import { decideTackle, duelOf, tackleTiming } from "./tackle";

describe("the circle", () => {
  const swing = swingFor(1);

  it("starts big, closes, and opens again", () => {
    const { period } = swing;
    expect(looseAt(0, swing)).toBeCloseTo(1);
    expect(looseAt(period / 2, swing)).toBeCloseTo(0);
    expect(looseAt(period, swing)).toBeCloseTo(1);
    expect(looseAt(period * 1.5, swing)).toBeCloseTo(0);
  });

  it("is an ordinary one when nobody held it back, and never grows out of hand", () => {
    expect(widened(1.2)).toBe(1.2);
    expect(widened(1.2, 0)).toBeLessThan(0.8);
    expect(widened(1.2, 1)).toBeGreaterThan(2);
    expect(widened(3, 1)).toBeLessThan(4.5);
    expect(widened(1, 7)).toBe(widened(1, 1));
  });

  it("is slower for something easier, or a better player, and never hectic", () => {
    const period = (modifier: number) =>
      swingFor(chanceFor({ right: 2, out: 18 }, modifier).unsteady).period;
    expect(period(6)).toBeGreaterThan(period(0));
    expect(swingFor(9).period).toBeGreaterThanOrEqual(1.5);
  });

  it("tells early from late", () => {
    const best = swing.period / 2;
    expect(timingAt(best, swing)).toMatchObject({ good: true });
    const [early, late] = [timingAt(best - 0.4, swing), timingAt(best + 0.4, swing)];
    expect(early.good || late.good).toBe(false);
    expect(early.off).toBeCloseTo(-0.4);
    expect(late.off).toBeCloseTo(0.4);
    expect(timingAt(best + swing.period + 0.4, swing).off).toBeCloseTo(0.4);
  });
});

describe("letting go at the right moment", () => {
  const CORNER: Aim = { x: 2.9, y: 0.6 };

  it("counts for more than luck in a shot, whoever takes it", () => {
    for (const modifier of [-1, 3, 7]) {
      const chance = chanceFor({ right: 2, out: 18 }, modifier);
      const goal = (loose: number) => chances({ ...CORNER, loose }, chance).goal;
      expect(goal(0.05)).toBeGreaterThan(goal(0.9) + 0.15);
    }
  });

  it("leaves ability its part", () => {
    const goal = (modifier: number) =>
      chances({ ...CORNER, loose: 0.15 }, chanceFor({ right: 2, out: 18 }, modifier)).goal;
    expect(goal(7)).toBeGreaterThan(goal(-1) + 0.15);
  });

  it("does not change what the place is called, or what a goal there is worth", () => {
    const chance = chanceFor({ right: 2, out: 18 }, 3);
    expect(riskOf({ ...CORNER, loose: 1 }, chance)).toBe(riskOf({ ...CORNER, loose: 0 }, chance));
  });

  const share = (works: (seed: number) => boolean) => {
    let good = 0;
    for (let seed = 1; seed <= 300; seed++) if (works(seed)) good++;
    return good / 300;
  };

  it("counts for a corner and for a ball laid off", () => {
    const skill = cornerSkill({ balanced: 0, risky: 0 });
    const corner = (loose: number) =>
      share((seed) => {
        const rng = createRng(seed);
        const on = cornerOf(rng);
        const to = isFree(on, "far", skill) ? "far" : "near";
        const { ending } = decideCorner({ ...meetsCorner(on, to), loose }, on, skill, rng);
        return ending === "assist" || ending === "mate saved";
      });
    expect(corner(0.05)).toBeGreaterThan(corner(1) + 0.15);
    const laidOff = (loose: number) =>
      share((seed) => {
        const rng = createRng(seed);
        const on = layOffAt({ right: 2, out: 12, by: "foot" }, 0, rng);
        return (
          decideLayOff({ grass: { x: on.at[0], z: on.at[2], loose } }, on, rng).result === "assist"
        );
      });
    expect(laidOff(0.05)).toBeGreaterThan(laidOff(1) + 0.08);
  });
});

describe("going past a defender", () => {
  const skill = skillFor({ pass: 3, shoot: 3, carry: 3 });
  const go = (seed: number, aside: 1 | -1, loose: number) => {
    const play = practicePlay(createRng(seed));
    const [x, , z] = spotOf(play.runners.player!.line, play.holds);
    const grass = { x: x + aside * 1.8, z: z + 0.4, loose };
    return decideOpen(play, { target: { grass } }, skill, createRng(seed * 7));
  };

  it("comes off when he leans the other way, on either side, and never otherwise", () => {
    let tried = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const aside of [1, -1] as const) {
        const good = go(seed, aside, 0.02);
        // Now and then somebody is standing right there, and it is a pass.
        if (good.pass) continue;
        tried++;
        expect(good.carry).not.toBeNull();
        expect(go(seed, aside, 0.8).ending).toBe("tackled");
      }
    }
    expect(tried).toBeGreaterThan(50);
  });

  it("is best to the right when he leans to the left, and the other way round", () => {
    const play = practicePlay(createRng(3));
    for (const aside of [1, -1] as const) {
      const swing = pastSwing(play, aside, skill);
      for (let time = 0; time < 5; time += 0.05) {
        if (looseAt(time, swing) <= swing.ripe) expect(leanAt(time) * aside).toBeLessThan(-0.8);
      }
    }
  });

  it("leaves a better player more time, and less on the side he comes from", () => {
    const play = practicePlay(createRng(3));
    const better = skillFor({ pass: 3, shoot: 3, carry: 8 });
    const [open, closed] = [play.pressed === 1 ? -1 : 1, play.pressed] as const;
    expect(pastSwing(play, open, better).ripe).toBeGreaterThan(pastSwing(play, open, skill).ripe);
    expect(pastSwing(play, open, skill).ripe).toBeGreaterThan(pastSwing(play, closed, skill).ripe);
  });
});

describe("a forward who pretends to shoot", () => {
  const stops = Array.from({ length: 80 }, (_, seed) =>
    stopOf("stand", { right: 1, out: 12 }, 1, 0.17, createRng(seed)),
  );
  const [feints, honest] = [true, false].map((so) => stops.filter((stop) => stop.feints === so));

  it("does it now and then, and never when there is nothing to pretend", () => {
    expect(feints!.length).toBeGreaterThan(15);
    expect(honest!.length).toBeGreaterThan(30);
    for (let seed = 0; seed < 40; seed++) {
      expect(stopOf("round", { right: 1, out: 22 }, 1, 0.17, createRng(seed)).feints).toBe(false);
    }
  });

  it("fools whoever goes at once, and nobody who waits for the circle to be full", () => {
    const [stop] = feints!;
    const best = bestStop(stop!);
    const looks = (time: number) => stopTiming(time, stop!);
    // It fills up twice, and only the second time all the way.
    const first = Math.max(...[-0.9, -0.8, -0.7].map((by) => looks(best + by)));
    expect(first).toBeGreaterThan(0.7);
    expect(first).toBeLessThan(1);
    expect(looks(best - 0.4)).toBeLessThan(first - 0.2);
    expect(looks(best)).toBe(1);
    expect(decideStop(best - 0.8, stop!, createRng(1)).result).toBe("lost");
    expect(decideStop(best, stop!, createRng(1)).result).toBe("won");
  });
});

describe("what is told afterwards", () => {
  it("agrees with what came of it", () => {
    const stop = stopOf("stand", { right: 1, out: 12 }, 1, 0.17, createRng(4));
    const duel = duelOf(tackleWindow(2, "balanced"), createRng(4));
    for (let by = -0.5; by <= 0.33; by += 0.01) {
      const at = bestStop(stop) + by;
      const { good, off } = timingOfStop(at, stop);
      expect(good).toBe(decideStop(at, stop, createRng(1)).result === "won");
      expect(Math.sign(Math.round(off * 100))).toBe(Math.sign(Math.round(by * 100)));
    }
    for (let at = 0; at < 1; at += 0.02) {
      expect(tackleTiming(at, duel).good).toBe(decideTackle(at, duel).result === "won");
    }
  });
});
