import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { chanceFor } from "../shots";
import { chances, takeShot } from "./aim";
import type { Flight } from "./ball";
import { lobbedKeeper } from "./lob";
import { distance } from "./vec";

const FROM = { right: 1.5, out: 38, stands: 9 };
const best = (modifier: number, from: Parameters<typeof chanceFor>[0]) => {
  let goal = 0;
  for (let x = -3; x <= 3; x += 0.5) {
    for (let y = 0.4; y <= 2.2; y += 0.3) {
      goal = Math.max(goal, chances({ x, y }, chanceFor(from, modifier)).goal);
    }
  }
  return goal;
};

describe("a shot over a keeper who is off the line", () => {
  it("can go in, rarely, and more often for a better player", () => {
    expect(best(3, FROM)).toBeGreaterThan(0.28);
    expect(best(3, FROM)).toBeLessThan(0.5);
    expect(best(6, FROM)).toBeGreaterThan(best(0, FROM));
  });

  it("is only worth trying because the keeper is out there", () => {
    expect(best(3, { ...FROM, stands: 0.5 })).toBeLessThan(best(3, FROM) / 2);
  });

  it("does not go over the goal when there is little behind it", () => {
    const { goal, miss } = chances({ x: 0, y: 0.11 }, chanceFor(FROM, 0));
    expect(miss).toBeLessThan(0.05);
    // But then the keeper has the time to get back to it.
    expect(goal).toBeLessThan(0.1);
  });

  it("goes well over the keeper on the way", () => {
    const flight = takeShot({ x: 1, y: 1 }, createRng(1), chanceFor(FROM, 3));
    let over = 0;
    for (let time = 0; time < flight.arrival; time += 0.02) {
      const [, height, z] = flight.positionAt(time);
      if (Math.abs(z - FROM.stands) < 0.4) over = height;
    }
    expect(over).toBeGreaterThan(3);
  });

  it("sends the keeper back to the line, without jumps, in time to save what is saved", () => {
    const seen = new Map<string, Flight>();
    for (let seed = 1; seed < 80; seed++) {
      const flight = takeShot({ x: 1, y: 1.2 }, createRng(seed), chanceFor(FROM, 3));
      seen.set(flight.result, flight);
    }
    expect([...seen.keys()]).toEqual(expect.arrayContaining(["goal", "saved"]));
    for (const [result, flight] of seen) {
      let before = lobbedKeeper(-0.5, FROM.stands, flight, 0);
      expect(before.pelvis[2]).toBeCloseTo(FROM.stands - 0.1, 1);
      for (let time = -0.48; time < flight.arrival + 1; time += 0.02) {
        const now = lobbedKeeper(time, FROM.stands, flight, 0);
        expect(distance(now.pelvis, before.pelvis) / 0.02).toBeLessThan(8);
        expect(now.head[1]).toBeGreaterThan(0.1);
        before = now;
      }
      expect(Math.abs(before.pelvis[2])).toBeLessThan(0.8);
      if (result !== "saved") continue;
      const { hands } = lobbedKeeper(flight.arrival, FROM.stands, flight, 0);
      const near = Math.min(...hands.map((hand) => distance(hand, flight.crossing)));
      expect(near).toBeLessThan(0.7);
    }
  });
});
