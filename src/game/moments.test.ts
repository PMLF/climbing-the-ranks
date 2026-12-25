import { describe, expect, it } from "vitest";
import { MOMENT_RESULTS, MOMENTS } from "./moments";

describe("what a mistake costs", () => {
  const outfield = MOMENTS.filter((moment) => moment.group !== "GK");
  const results = (kind: keyof typeof MOMENT_RESULTS) =>
    Object.values(MOMENT_RESULTS[kind]).flatMap((tiers) => Object.values(tiers));

  it("is a goal for the other side only in goal", () => {
    for (const { kind } of outfield) {
      expect(results(kind).map(({ result }) => result)).not.toContain("concede");
    }
    for (const { kind } of MOMENTS.filter((moment) => moment.group === "GK")) {
      expect(kind).toBe("save");
    }
  });

  it("is told without a goal for the other side", () => {
    for (const { options } of outfield) {
      for (const { texts } of options) {
        for (const text of [texts.disaster, texts.setback]) {
          expect(text).not.toMatch(
            /\b(scores?|scored|goal follows|a goal(?! kick)|finish(es)?|over the line)\b/i,
          );
        }
      }
    }
  });

  it("still costs more the bigger the risk", () => {
    for (const kind of Object.values(MOMENT_RESULTS)) {
      expect(kind.risky.disaster.rating).toBeLessThan(kind.balanced.disaster.rating);
      expect(kind.balanced.disaster.rating).toBeLessThan(kind.safe.disaster.rating);
    }
  });

  it("says what the result says", () => {
    // Words that mean the ball ended up in the net.
    const scored =
      /\b(scores|scoring|(?:and|to) score|taps it in|tap it in|headed in|easy finish|easy goal|(?:a|the|for a) goal(?! kick)|starts a goal|finish the move)\b/i;
    for (const { id, kind, options } of MOMENTS) {
      for (const { id: choice, risk, texts } of options) {
        for (const tier of ["disaster", "setback", "success", "triumph"] as const) {
          const { result } = MOMENT_RESULTS[kind][risk][tier];
          const where = `${id}/${choice}/${tier}`;
          if (result === "assist") expect(texts[tier], where).toMatch(scored);
          if (["chance", "clear", "keep", "lost", "beaten"].includes(result)) {
            expect(texts[tier], where).not.toMatch(scored);
          }
        }
      }
    }
  });

  it("never gives a goalkeeper an assist for a save", () => {
    expect(results("save").map(({ result }) => result)).not.toContain("assist");
  });
});
