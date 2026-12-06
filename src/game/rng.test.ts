import { describe, expect, it } from "vitest";
import { createRng, hashSeed } from "./rng";

describe("rng", () => {
  it("gives the same numbers for the same seed", () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });

  it("gives different numbers for different seeds", () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });

  it("hashes the same parts to the same seed and different parts to different seeds", () => {
    expect(hashSeed("a", 1)).toBe(hashSeed("a", 1));
    expect(hashSeed("a", 1)).not.toBe(hashSeed("a", 2));
  });

  it("keeps ints inside the range, both ends included", () => {
    const rng = createRng(7);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) seen.add(rng.int(1, 6));
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("picks by weight and never picks zero weight", () => {
    const rng = createRng(3);
    for (let i = 0; i < 200; i++) {
      expect(
        rng.weighted([
          { item: "a", weight: 0 },
          { item: "b", weight: 1 },
        ]),
      ).toBe("b");
    }
  });

  it("throws for empty picks", () => {
    expect(() => createRng(1).pick([])).toThrow();
    expect(() => createRng(1).weighted([{ item: 1, weight: 0 }])).toThrow();
  });

  it("shuffles without losing items", () => {
    const shuffled = createRng(5).shuffle([1, 2, 3, 4, 5, 6]);
    expect([...shuffled].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("makes poisson counts that average near the target", () => {
    const rng = createRng(11);
    let total = 0;
    for (let i = 0; i < 4000; i++) total += rng.poisson(1.5);
    expect(total / 4000).toBeGreaterThan(1.4);
    expect(total / 4000).toBeLessThan(1.6);
  });
});
