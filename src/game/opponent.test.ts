import { describe, expect, it } from "vitest";
import { EVEN, happens } from "./approach";
import { harderBy, marking, rivalFrom, rivalOf } from "./opponent";
import { chances } from "./pitch/aim";
import { GOAL, keeperReach } from "./pitch/ball";
import { decideDive, faceShot, reading } from "./pitch/dive";
import { WORST } from "./pitch/generate";
import { attributeEdge, attributeModifier } from "./player";
import { getMoment } from "./moments";
import { createRng } from "./rng";
import { blurFor, chanceFor, cornerSkill, layOffAt, skillFor, stopAt, tackleWindow } from "./shots";
import { newGame } from "./game";
import { kickOff, momentModifier, playMoment } from "./matchplay";
import { choices, startClub, step } from "./playthrough";

/** From the poorest side to the best. */
const RIVALS = [-1, -0.5, 0, 0.5, 1];
const EDGE = { right: 1, out: 18 };
const falls = (numbers: number[]) => {
  numbers.slice(1).forEach((value, i) => expect(value).toBeLessThan(numbers[i]!));
  return numbers;
};

/** The best there is to be had from a shot, wherever it is aimed. */
function best(modifier: number, rival: number): number {
  let most = 0;
  for (let x = 0; x < GOAL.halfWidth; x += 0.3)
    for (let y = 0.3; y < 2.2; y += 0.4)
      most = Math.max(most, chances({ x, y }, chanceFor(EDGE, modifier, rival)).goal);
  return most;
}

describe("how good the other side is", () => {
  it("goes by the distance between the teams, and a little by the level they play at", () => {
    expect(Math.abs(rivalFrom(48, 48))).toBeLessThan(0.1);
    expect(rivalFrom(90, 90)).toBeGreaterThan(0.2);
    expect(rivalFrom(48, 85)).toBe(1);
    expect(rivalFrom(85, 48)).toBe(-1);
  });

  it("is read from the match, whichever side the player is on", () => {
    let save = newGame(choices("ST"), startClub, 5);
    expect(rivalOf(save)).toBe(0);
    for (let guard = 0; !save.match && guard < 60; guard++) save = step(save);
    const at = (rating: number, home: boolean) => {
      const next = structuredClone(save);
      const other = "man-ufc";
      Object.assign(next.match!, {
        homeId: home ? startClub : other,
        awayId: home ? other : startClub,
        playerSide: home ? "home" : "away",
      });
      next.clubStates[other]!.rating = rating;
      return rivalOf(next);
    };
    expect(at(90, true)).toBe(1);
    expect(at(90, false)).toBe(1);
    expect(at(20, true)).toBeLessThan(-0.5);
  });
});

describe("how closely the player is marked", () => {
  const after = (appearances: number, goals: number, last?: [number, number]) => {
    const save = newGame(choices("ST"), startClub, 5);
    Object.assign(save.stats, { appearances, goals, assists: 0 });
    if (last) {
      save.history = [{ appearances: last[0], goals: last[1], assists: 0 }] as typeof save.history;
    }
    return marking(save);
  };

  it("goes by what he makes of his matches, once there are enough to go by", () => {
    expect(after(4, 12)).toBe(0);
    expect(after(20, 8)).toBe(0);
    expect(after(20, 18)).toBeCloseTo(0.5);
    expect(after(20, 30)).toBe(1);
  });

  it("is remembered from one season to the next", () => {
    expect(after(0, 0, [30, 45])).toBe(1);
    expect(after(20, 2, [20, 26])).toBeLessThan(after(5, 1, [20, 26]));
  });

  it("takes moments from him, and a lead makes the others come out", () => {
    const rng = createRng(3);
    const lucks = Array.from({ length: 2000 }, () => rng.next());
    const count = (kind: "moment" | "goal", state: { lead?: number; marked?: number }) =>
      lucks.filter((luck) =>
        happens(
          { minute: 20, kind, luck, side: "away", extra: kind === "goal" },
          EVEN,
          90,
          "front",
          "home",
          0,
          state,
        ),
      ).length;
    falls([0, 0.5, 1].map((marked) => count("moment", { marked })));
    falls([1, 2, 3].map((lead) => count("moment", { lead })));
    falls([3, 2, 1, 0].map((lead) => count("goal", { lead })));
    expect(count("goal", { lead: -3 })).toBe(0);
  });
});

describe("a better side", () => {
  it("has a keeper who saves more, but never everything", () => {
    for (const modifier of [0, 3, 6]) falls(RIVALS.map((rival) => best(modifier, rival)));
    expect(best(0, 1)).toBeGreaterThan(0.25);
    expect(best(6, -1)).toBeLessThan(0.8);
    // A ball just inside the post is out of anybody's reach.
    expect(keeperReach(2, 1)).toBeLessThan(GOAL.halfWidth - 0.5);
  });

  it("matters less than being good oneself", () => {
    expect(best(6, 1)).toBeGreaterThan(best(0, 0));
  });

  it("has defenders who are harder to pass and to go past, within what any play allows for", () => {
    for (const modifier of [-4, 0, 3, 8]) {
      const all = RIVALS.map((rival) =>
        skillFor({ pass: modifier, shoot: modifier, carry: modifier }, rival),
      );
      for (const { past, reach, finish } of all) {
        expect(past).toBeGreaterThanOrEqual(WORST.past);
        expect(reach).toBeLessThanOrEqual(WORST.reach);
        expect(finish.safe).toBeGreaterThanOrEqual(WORST.finish.safe);
      }
      if (modifier !== 0 && modifier !== 3) continue;
      falls(all.map(({ past }) => past));
      falls(all.map(({ reach }) => -reach));
      falls(all.map(({ finish }) => finish.balanced));
    }
    falls(RIVALS.map((rival) => cornerSkill({ balanced: 2, risky: 2 }, rival).finish));
    const laid = { by: "head", right: 1, out: 8 } as const;
    falls(RIVALS.map((rival) => layOffAt(laid, 2, createRng(1), rival).finish));
  });

  it("has forwards who leave less time", () => {
    falls(RIVALS.map((rival) => tackleWindow(0, "balanced", rival)));
    falls(RIVALS.map((rival) => stopAt("nick", 0, createRng(1), "balanced", rival).window));
    expect(tackleWindow(-6, "risky", 1)).toBeGreaterThan(0.1);
  });

  it("has forwards who place their shots better", () => {
    const facing = { right: 1, out: 17 };
    const saved = RIVALS.map((rival) => {
      let count = 0;
      for (let seed = 0; seed < 600; seed++) {
        const faced = faceShot(createRng(seed), facing, rival);
        const at = faced.arrival - 0.5;
        const { x, y } = reading(faced, at, blurFor(2, facing));
        if (decideDive(faced, { at, x, y }).saved) count++;
      }
      return count / 600;
    });
    expect(saved[0]).toBeGreaterThan(saved[2]!);
    expect(saved[2]).toBeGreaterThan(saved[4]!);
    expect(saved[4]).toBeGreaterThan(0.5);
  });

  it("keeps a forward out of the match more, and gives a defender more to do", () => {
    const count = (zone: "front" | "back", rival: number) => {
      const rng = createRng(1);
      let all = 0;
      for (let i = 0; i < 2000; i++)
        for (const extra of [false, false, true, true]) {
          const entry = { minute: 20, kind: "moment", luck: rng.next(), extra } as const;
          if (happens(entry, EVEN, 90, zone, "home", rival)) all++;
        }
      return all / 2000;
    };
    falls(RIVALS.map((rival) => count("front", rival)));
    falls(RIVALS.map((rival) => -count("back", rival)));
    expect(count("front", 0)).toBe(2);
    // Less than half of what an even match brings.
    expect(count("front", 1)).toBeLessThan(1);
    expect(count("front", 1)).toBeGreaterThan(0.5);
  });

  it("sets a higher bar for a roll too", () => {
    expect(RIVALS.map(harderBy)).toEqual([-2, -1, 0, 1, 2]);
    const against = (rating: number) => {
      let save = newGame(choices("ST"), startClub, 5);
      for (let guard = 0; !save.match && guard < 60; guard++) save = step(save);
      const match = save.match!;
      const other = match.playerSide === "home" ? match.awayId : match.homeId;
      match.involvement = "started";
      match.exitMinute = null;
      match.timeline = [{ minute: 20, kind: "moment", momentId: "through-ball", telling: 0 }];
      save.clubStates[other]!.rating = rating;
      kickOff(save);
      const id = getMoment("through-ball")!.options[0].id;
      expect(playMoment(save, id)).toBe(true);
      const told = match.log.find(({ detail }) => detail?.includes("against"))!.detail!;
      return Number(/against (\d+)/.exec(told)![1]);
    };
    expect(against(95) - against(5)).toBe(4);
  });
});

describe("an attribute", () => {
  it("counts with every point when it is played, and with whole ones in a roll", () => {
    expect([10, 11, 12].map(attributeEdge)).toEqual([1, 1.5, 2]);
    expect([10, 11, 12].map(attributeModifier)).toEqual([1, 1, 2]);
    const save = newGame(choices("ST"), startClub, 5);
    save.player.attributes.technique = 10;
    const before = momentModifier(save, { attribute: "technique" });
    save.player.attributes.technique = 11;
    expect(momentModifier(save, { attribute: "technique" })).toBeGreaterThan(before);
  });
});
