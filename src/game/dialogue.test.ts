import { describe, expect, it } from "vitest";
import { pastLine } from "./dialogue";
import { createRng } from "./rng";

const lines = (past: Parameters<typeof pastLine>[1]) =>
  new Set(Array.from({ length: 400 }, (_, seed) => pastLine(createRng(seed), past)!));

describe("hearing from somebody from before", () => {
  const theyLeft = lines({ stayed: false, behind: true, retired: false });
  const youLeft = lines({ stayed: true, behind: false, retired: false });
  const stopped = lines({ stayed: false, behind: false, retired: true });

  it("knows which of the two has left", () => {
    // Whoever is still at the club is not asked to come and see it.
    expect([...theyLeft].join()).not.toMatch(/Come and see us|gets your mail|your old place/);
    expect([...theyLeft].join()).toMatch(/still empty/);
    expect([...youLeft].join()).toMatch(/Come and see us/);
    expect([...youLeft].join()).not.toMatch(/my new team|still empty/);
  });

  it("does not have a new team for somebody who has stopped", () => {
    expect([...stopped].join()).toMatch(/bakery/);
    expect([...stopped].join()).not.toMatch(/my new team|play each other/);
  });

  it("does not repeat what has just been heard, and then says nothing", () => {
    const past = { stayed: true, behind: false, retired: false };
    expect(pastLine(createRng(1), past, () => true)).toBeNull();
  });
});
