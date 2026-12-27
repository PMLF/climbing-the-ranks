import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { describeMate, mateShot } from "./mate";
import type { Vec } from "./vec";

const FROM: readonly Vec[] = [
  [1, 0.11, 7],
  [-4, 0.11, 13],
  [3, 0.11, 20],
  [2, 2, 6],
];
const shots = (scores: boolean, from: Vec) => {
  const rng = createRng(3);
  return Array.from({ length: 300 }, () => mateShot(scores, () => from, 21, rng));
};

describe("a team-mate's shot", () => {
  it("goes in when the chance was good enough, and not always in the same place", () => {
    for (const from of FROM) {
      const all = shots(true, from);
      expect(all.every(({ result }) => result === "goal")).toBe(true);
      const across = all.map(({ crossing }) => crossing[0]);
      expect(Math.min(...across)).toBeLessThan(-2.5);
      expect(Math.max(...across)).toBeGreaterThan(2.5);
    }
  });

  it("is saved, hits the frame or misses when it does not", () => {
    for (const from of FROM) {
      const all = shots(false, from);
      const share = (what: string) => all.filter(({ result }) => result === what).length / 300;
      expect(share("goal")).toBe(0);
      expect(share("saved")).toBeGreaterThan(0.4);
      expect(share("off target")).toBeGreaterThan(0.2);
      expect(share("post")).toBeGreaterThan(0.08);
      // The saves are not all at the keeper's chest.
      const saves = all.filter(({ result }) => result === "saved");
      const spread = saves.map(({ crossing }) => Math.abs(crossing[0]));
      expect(Math.max(...spread)).toBeGreaterThan(0.45);
    }
  });

  it("is told as his, and as it was", () => {
    const told = new Set(FROM.flatMap((from) => shots(false, from)).map(describeMate));
    expect([...told].sort()).toEqual([
      "He hits the bar",
      "He hits the post",
      "He puts it over",
      "He puts it wide",
      "The keeper saves it",
    ]);
  });
});
