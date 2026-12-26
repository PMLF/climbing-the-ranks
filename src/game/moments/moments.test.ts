import { describe, expect, it } from "vitest";
import { chances } from "../pitch/aim";
import { wayOfMeeting } from "../pitch/meeting";
import { POSITIONS } from "../player";
import { createRng } from "../rng";
import { finishAt, headerAt } from "../shots";
import { MOMENT_RESULTS, MOMENTS, momentsFor } from "./index";

describe("what a mistake costs", () => {
  const outfield = MOMENTS.filter((moment) => moment.group !== "GK");
  const results = (kind: keyof typeof MOMENT_RESULTS) =>
    Object.values(MOMENT_RESULTS[kind]).flatMap((tiers) => Object.values(tiers));

  it("is a goal for the other side only in goal", () => {
    for (const { kind } of outfield) {
      expect(results(kind).map(({ result }) => result)).not.toContain("concede");
    }
    for (const { kind } of MOMENTS.filter((moment) => moment.group === "GK")) {
      expect(["save", "their-penalty"]).toContain(kind);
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

describe("variety", () => {
  it.each(POSITIONS)("gives a %s many moments, told in several ways", (position) => {
    const usual = momentsFor(position);
    expect(usual.length).toBeGreaterThanOrEqual(10);
    for (const { id, openings, options } of usual) {
      expect(openings.length, id).toBeGreaterThanOrEqual(3);
      expect(new Set(options.map((option) => option.id)).size).toBe(3);
    }
  });

  it("never uses the same words, or the same name, twice", () => {
    const words = MOMENTS.flatMap(({ openings, asSecond = [], options }) => [
      ...openings,
      ...asSecond,
      ...options.flatMap(({ texts }) => Object.values(texts)),
    ]);
    expect(words.filter((text, i) => words.indexOf(text) !== i)).toEqual([]);
    expect(new Set(MOMENTS.map(({ id }) => id)).size).toBe(MOMENTS.length);
  });

  const met = MOMENTS.flatMap(({ id, options }) =>
    options
      .filter(({ header, finish }) => header || finish)
      .map((o) => [`${id}/${o.id}`, o] as const),
  );
  it.each(met)("%s can be scored from, and is never certain", (_, { header, finish, risk }) => {
    for (let seed = 1; seed <= 4; seed++) {
      const share = (modifier: number) => {
        const rng = createRng(seed);
        const meeting = header
          ? headerAt(header, modifier, rng, risk)
          : finishAt(finish!, modifier, rng, risk);
        const { chance } = wayOfMeeting(meeting);
        return Math.max(...[-2.6, 2.6].map((x) => chances({ x, y: 0.6 }, chance).goal));
      };
      // Well timed, even by the worst player there is.
      expect(share(-5)).toBeGreaterThan(0.08);
      expect(share(8)).toBeLessThan(0.97);
    }
  });
});
