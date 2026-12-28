import { describe, expect, it } from "vitest";
import { clubFixtures } from "../seasonData";
import { getEvent } from "../events";
import { newGame } from "../game";
import { holderKey } from "../staff";
import { emptyPoints } from "../player";
import { shirtChoices, shirtOf } from "../shirts";
import type { Save } from "../state";
import {
  applyEffects,
  buildCast,
  eligibleEvents,
  FORGETS_TAG,
  meetsRequirements,
  renderText,
} from "../story";
import { ratingIn } from "../world";

const career = (seed = 3): Save => {
  const save = newGame(
    {
      firstName: "Test",
      lastName: "Player",
      nationality: "Portugal",
      position: "CM",
      backgroundId: "academy",
      strengthId: "silky",
      flawId: "shy",
      points: { ...emptyPoints(), vision: 5 },
    },
    "torrense-sc",
    seed,
  );
  return { ...save, preseason: null, scene: null, phase: "training", week: 10, shirtOpen: false };
};

describe("a story that not every career has", () => {
  const has = (id: string, seed: number, week = 10) =>
    meetsRequirements(
      { ...career(seed), week, player: { ...career(seed).player, age: 30 } },
      getEvent(id)!,
    );

  it("is in about as many as it says, and stays or stays away", () => {
    const seeds = Array.from({ length: 60 }, (_, seed) => seed);
    const inThese = seeds.filter((seed) => has("forget-same-story", seed));
    expect(inThese.length).toBeGreaterThan(12);
    expect(inThese.length).toBeLessThan(36);
    for (const seed of seeds.slice(0, 10)) {
      expect(has("forget-same-story", seed, 20)).toBe(has("forget-same-story", seed));
    }
  });
});

describe("a match against another world", () => {
  it("only brings its scene in the week of a much better or poorer club", () => {
    let giants = 0;
    let minnows = 0;
    for (let seed = 0; seed < 12; seed++) {
      for (let week = 1; week <= 40; week++) {
        const save = { ...career(seed), week };
        const gaps = clubFixtures(save, week).fixtures.map(
          ({ home, away }) =>
            ratingIn(save.clubStates, home === save.clubId ? away : home) -
            ratingIn(save.clubStates, save.clubId),
        );
        const giant = meetsRequirements(save, getEvent("steps-the-giants")!);
        const minnow = meetsRequirements(save, getEvent("steps-the-butcher")!);
        expect(giant).toBe(gaps.some((gap) => gap >= 14));
        expect(minnow).toBe(gaps.some((gap) => gap <= -14));
        giants += Number(giant);
        minnows += Number(minnow);
      }
    }
    expect(giants + minnows).toBeGreaterThan(0);
  });
});

describe("the number on the back", () => {
  it("can be named in a scene", () => {
    const save = career();
    expect(renderText("Number {number}", save, {})).toBe(`Number ${shirtOf(save)}`);
  });

  it("can be won, and then the player chooses", () => {
    const save = career();
    const old = shirtOf(save);
    applyEffects(save, [{ type: "shirt", how: "earned" }], {});
    expect(save.shirtOpen).toBe(true);
    expect(shirtOf(save)).toBe(old);
  });

  it("is gone once it has been given away", () => {
    const save = career();
    const old = shirtOf(save);
    applyEffects(save, [{ type: "shirt", how: "given" }], {});
    expect(shirtOf(save)).not.toBe(old);
    expect(save.shirtOpen).toBe(true);
    expect(shirtChoices(save)).not.toContain(old);
  });
});

describe("a parent who has begun to forget", () => {
  const forgetful = () => ({ ...career(), tags: [FORGETS_TAG] });

  it("leaves the other scenes to the other parent", () => {
    const save = forgetful();
    const cast = buildCast(save, getEvent("parent-call")!);
    expect(cast.parent).toBe(holderKey(save, "parent2"));
    expect(cast.parent2).toBeUndefined();
    expect(buildCast(career(), getEvent("parent-call")!).parent).toBe(holderKey(save, "parent"));
  });

  it("is still the one the story is about", () => {
    const save = forgetful();
    expect(buildCast(save, getEvent("forget-song")!).parent).toBe(holderKey(save, "parent"));
  });

  it("does not turn up twice in one scene", () => {
    const both = eligibleEvents(forgetful()).filter(
      ({ roles }) => roles.includes("parent") && roles.includes("parent2"),
    );
    expect(both).toEqual([]);
  });
});
