import { describe, expect, it } from "vitest";
import { drawPhase, PHASE_CLUBS, PHASE_SHAPES } from "./europe";
import { getClub, initialEurope, type EuropeanCup } from "./world";

const CUPS: EuropeanCup[] = ["champions", "europa", "conference"];

describe("the European league phase", () => {
  for (const cup of CUPS) {
    const { pots, rounds } = PHASE_SHAPES[cup];
    const games = cup === "conference" ? 6 : 8;

    it(`gives every club in the ${cup} cup ${games} matches, half at home, against every pot`, () => {
      expect(rounds).toHaveLength(games);
      const met = Array.from({ length: PHASE_CLUBS }, () => new Set<number>());
      const home = Array.from({ length: PHASE_CLUBS }, () => 0);
      const faced = Array.from({ length: PHASE_CLUBS }, () => Array<number>(pots).fill(0));
      const potOf = (place: number) => Math.floor((place * pots) / PHASE_CLUBS);
      for (const round of rounds) {
        expect(new Set(round.flat()).size).toBe(PHASE_CLUBS);
        for (const [a, b] of round) {
          home[a]! += 1;
          met[a]!.add(b);
          met[b]!.add(a);
          faced[a]![potOf(b)]! += 1;
          faced[b]![potOf(a)]! += 1;
        }
      }
      for (let place = 0; place < PHASE_CLUBS; place++) {
        expect(home[place]).toBe(games / 2);
        expect(met[place]!.size).toBe(games);
        expect(new Set(faced[place])).toEqual(new Set([games / pots]));
      }
    });

    it(`draws the ${cup} cup so that clubs from one country do not meet`, () => {
      const entrants = initialEurope()[cup].map((id) => {
        const { rating, country } = getClub(id);
        return { id, rating, country };
      });
      for (let seed = 1; seed <= 10; seed++) {
        const matches = drawPhase(seed, cup, entrants).flat();
        for (const [a, b] of matches) expect(getClub(a).country).not.toBe(getClub(b).country);
      }
      expect(drawPhase(1, cup, entrants)).not.toEqual(drawPhase(2, cup, entrants));
    });
  }
});
