import { describe, expect, it } from "vitest";
import { newGame, startNextSeason } from "./game";
import { choices, playSeason, startClub } from "./playthrough";
import { chooseShirt, numbersFor, shirtChoices, shirtOf, shirtRank } from "./shirts";
import { parseSave, type Save } from "./state";
import { moveClub } from "./story";

const seeds = Array.from({ length: 200 }, (_, index) => index + 1);
const fresh = () => newGame(choices("ST"), startClub, 5);
const played = playSeason(fresh());

describe("the numbers on offer", () => {
  it("are three different ones, lower for a player worth more, and the same when asked again", () => {
    const middle = ([0, 1, 2] as const).map((rank) => {
      const all = seeds.map((seed) => {
        const numbers = numbersFor(seed, startClub, "ST", rank);
        expect(numbers).toEqual(numbersFor(seed, startClub, "ST", rank));
        expect(new Set(numbers).size).toBe(3);
        for (const number of numbers) expect(number).toBeGreaterThan(1);
        return numbers;
      });
      expect(new Set(all.map(String)).size).toBeGreaterThan(rank === 2 ? 15 : 50);
      return all.reduce((sum, [, second]) => sum + second!, 0) / all.length;
    });
    expect(middle[0]).toBeGreaterThan(40);
    expect(middle[1]).toBeLessThan(25);
    expect(middle[2]).toBeLessThan(middle[1]!);
  });

  it("have a famous one for whoever is in the team, and all the squad's for a star", () => {
    for (const seed of seeds) {
      const numbers = numbersFor(seed, startClub, "ST", 2);
      expect(numbers.some((number) => [9, 10, 19].includes(number))).toBe(true);
    }
    expect(numbersFor(1, startClub, "ST", 3)).toHaveLength(29);
    expect(numbersFor(1, startClub, "GK", 3)).toContain(1);
  });
});

describe("the player's number", () => {
  it("is what he picked when he started, if it was on offer", () => {
    const numbers = numbersFor(5, startClub, "ST", 0);
    const pick = (shirt: number) => newGame(choices("ST"), startClub, 5, { shirt }).shirt;
    expect(pick(numbers[2]!)).toBe(numbers[2]);
    expect(pick(9)).toBe(numbers[0]);
  });

  it("can be chosen again at another club, once", () => {
    const save = fresh();
    save.week = 2;
    moveClub(save, "man-ufc");
    expect(save.shirtOpen).toBe(true);
    const [, second] = shirtChoices(save);
    const chosen = chooseShirt(save, second!);
    expect(chosen).toMatchObject({ shirt: second, shirtOpen: false });
    expect(chooseShirt(chosen, shirtChoices(chosen)[0]!)).toBe(chosen);
    expect(chooseShirt(save, 100)).toBe(save);
  });

  it("can be a better one the summer he is worth more, or stay as it was", () => {
    const next = startNextSeason(played, startClub);
    expect(next.shirtRank).toBeGreaterThan(0);
    expect(next.shirtOpen).toBe(true);
    expect(shirtOf(next)).toBe(shirtOf(played));
    expect(chooseShirt(next, shirtOf(next)).shirt).toBe(played.shirt);
    // Nothing new to choose when nothing has changed.
    const known = { ...played, shirtRank: 3 };
    expect(startNextSeason(known, startClub).shirtOpen).toBe(false);
  });

  it("goes up with ability, fame and the armband", () => {
    const at = (level: number, change: Partial<Save> = {}) => {
      const save = structuredClone(played);
      for (const key of Object.keys(save.player.attributes))
        save.player.attributes[key as "pace"] = level;
      save.player.reputation = 0;
      save.history[0]!.appearances = 5;
      return shirtRank(Object.assign(save, change));
    };
    expect([1, 99].map((level) => at(level))).toEqual([0, 3]);
    expect(at(1, { tags: ["club-captain"] })).toBe(3);
  });

  it("is the old one of the position in a career from before", () => {
    const { shirt, shirtRank: rank, shirtOpen, loanBid, loanAsked, ...old } = fresh();
    expect([shirt, rank, shirtOpen, loanBid, loanAsked]).toBeDefined();
    expect(shirtOf(parseSave(structuredClone(old))!)).toBe(9);
  });
});

describe("a new club shows him with his number", () => {
  const moved = (loan: boolean) => {
    const save = fresh();
    save.shirtOpen = false;
    moveClub(save, "man-ufc", loan);
    return save;
  };

  it("once he has chosen it, and only once", () => {
    const save = moved(false);
    const number = shirtChoices(save)[1]!;
    const chosen = chooseShirt(save, number);
    expect(chosen.feed.at(-1)).toEqual({
      type: "signing",
      how: "signs",
      from: startClub,
      to: "man-ufc",
      shirt: number,
    });
    expect(chosen.feedTotal).toBe(save.feedTotal + 1);
    expect(save.feed).toHaveLength(chosen.feed.length - 1);
    expect(parseSave(JSON.parse(JSON.stringify(chosen)))).toEqual(chosen);

    const again = chooseShirt({ ...chosen, shirtOpen: true }, shirtChoices(chosen)[0]!);
    expect(again.feed).toEqual(chosen.feed);
  });

  it("says when it is on loan, or back from one", () => {
    const loan = moved(true);
    expect(loan.unveiling).toEqual({ from: startClub, how: "loan" });
    moveClub(loan, startClub);
    expect(loan.unveiling).toEqual({ from: "man-ufc", how: "back" });
  });
});
