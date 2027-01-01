import { describe, expect, it } from "vitest";
import { EVEN, legsAt, legsModifier, WORN, type Approach } from "./approach";
import { drinkPrice } from "./contracts";
import { newGame, submitApproach, submitDrink, submitFullTime } from "./game";
import {
  isFullTime,
  isOnPitch,
  kickOff,
  matchScore,
  matchView,
  momentModifier,
  playMoment,
  prepareMatch,
} from "./matchplay";
import { emptyPoints, MATCH_ENERGY } from "./player";
import { nextFixture } from "./seasonData";
import { parseSave, type Save } from "./state";

const base = newGame(
  {
    firstName: "Test",
    lastName: "Player",
    nationality: "Portugal",
    position: "ST",
    backgroundId: "academy",
    strengthId: "silky",
    flawId: "shy",
    points: { ...emptyPoints(), vision: 5 },
  },
  "torrense-sc",
  1,
);
const found = nextFixture({ ...base, week: 3 })!;
const started = (seed: number, over: Partial<Save["player"]> = {}): Save => {
  const save: Save = structuredClone({ ...base, seed, week: 3 });
  Object.assign(save.player, over);
  prepareMatch(save, found.fixture, found.season, { involvement: "started", enterMinute: 0 });
  kickOff(save);
  return save;
};
const ALL_OUT: Approach = { stance: "attack", effort: "push" };
const HOLD: Approach = { stance: "defend", effort: "balanced" };
const EASY: Approach = { stance: "balanced", effort: "rest" };

/** Plays a whole match one way, rolling for every moment. */
function through(seed: number, way: Approach | null, over = {}) {
  let save = started(seed, over);
  if (way) save = submitApproach(save, 0, way);
  let moments = 0;
  for (let i = 0; i < 20 && !isFullTime(save.match!); i++) {
    const moment = matchView(save)!.moment!.moment;
    moments++;
    playMoment(save, moment.options[0].id);
  }
  const { home, away } = matchScore(save.match!);
  const own = save.match!.playerSide === "home";
  const { addedFor, addedAgainst } = save.match!;
  // Without what the player did in the moments.
  const [ours, theirs] = own ? [home, away] : [away, home];
  return { save, moments, ours: ours - addedFor, theirs: theirs - addedAgainst };
}
const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1);
const average = (way: Approach | null, over = {}) => {
  const all = SEEDS.map((seed) => through(seed, way, over));
  const mean = (of: (one: (typeof all)[number]) => number) =>
    all.reduce((sum, one) => sum + of(one), 0) / all.length;
  return {
    ours: mean(({ ours }) => ours),
    theirs: mean(({ theirs }) => theirs),
    moments: mean(({ moments }) => moments),
  };
};

describe("how the player goes about a match", () => {
  const [even, allOut, hold, easy] = [EVEN, ALL_OUT, HOLD, EASY].map((way) => average(way));

  it("brings more at both ends when attacking, and less when defending", () => {
    expect(allOut!.ours).toBeGreaterThan(even!.ours);
    expect(allOut!.theirs).toBeGreaterThan(even!.theirs);
    expect(allOut!.moments).toBeGreaterThan(even!.moments + 0.5);
    expect(hold!.ours).toBeLessThan(even!.ours);
    expect(hold!.theirs).toBeLessThan(even!.theirs);
    expect(hold!.moments).toBeLessThan(even!.moments);
  });

  it("costs chances, and lets the others in, when the player saves energy", () => {
    expect(easy!.moments).toBeLessThan(even!.moments);
    expect(easy!.ours).toBeLessThan(even!.ours);
    expect(easy!.theirs).toBeGreaterThan(even!.theirs);
  });

  it("gives a defender more to do when defending", () => {
    const back = { position: "CB" } as const;
    expect(average(HOLD, back).moments).toBeGreaterThan(average(EVEN, back).moments);
  });

  it("is the simulated match, with the player in place of his part of it", () => {
    const mean = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0) / numbers.length;
    const shares = (["ST", "CM", "CB"] as const).map((position) => {
      const all = SEEDS.slice(0, 60).map((seed) => through(seed, null, { position }));
      const own = all.map(({ save, ours }) => {
        const simulated = save.match!.base[save.match!.playerSide];
        // What is missing is for him to make up. Nothing comes on top.
        expect(ours).toBeLessThanOrEqual(simulated);
        return { ours, simulated };
      });
      return mean(own.map(({ ours }) => ours)) / mean(own.map(({ simulated }) => simulated));
    });
    expect(shares[0]).toBeGreaterThan(0.4);
    expect(shares[0]).toBeLessThan(0.7);
    expect(shares[1]).toBeGreaterThan(shares[0]!);
    expect(shares[2]).toBeGreaterThan(shares[1]!);
  });

  it("leaves a goalkeeper part of what the other side gets, and none of his own side's", () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const { save, ours, theirs } = through(seed, null, { position: "GK" });
      const { base: simulated, playerSide } = save.match!;
      const [mine, other] =
        playerSide === "home" ? [simulated.home, simulated.away] : [simulated.away, simulated.home];
      expect(ours).toBe(mine);
      // Some can still come when his side is ahead.
      expect(theirs).toBeLessThanOrEqual(other + 2);
    }
  });

  it("always has a moment for whoever starts, however good the other side", () => {
    for (const seed of SEEDS) {
      const save = structuredClone({ ...base, seed, week: 3 });
      const { home, away } = found.fixture;
      save.clubStates[home === save.clubId ? away : home]!.rating = 94;
      // And everybody watches him.
      Object.assign(save.stats, { appearances: 10, goals: 20 });
      prepareMatch(save, found.fixture, found.season, { involvement: "started", enterMinute: 0 });
      kickOff(save);
      expect(matchView(save)?.moment).toBeTruthy();
    }
  });
});

describe("changing it while the match runs", () => {
  it("changes nothing that has been seen, and only what is still to come", () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const save = started(seed);
      const next = matchView(save)!.moment ? save.match!.timeline[save.match!.cursor]!.minute : 90;
      const minute = Math.max(1, next - 3);
      const after = submitApproach(save, minute, ALL_OUT);
      const seen = (one: Save) => one.match!.log.filter((line) => line.minute <= minute);
      expect(seen(after)).toEqual(seen(save));
      expect(parseSave(JSON.parse(JSON.stringify(after)))).not.toBeNull();
    }
  });

  it("comes back to the same match when it is changed back at once", () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const save = submitApproach(started(seed), 1, EVEN);
      const back = submitApproach(submitApproach(save, 1, ALL_OUT), 1, EVEN);
      expect(back.match!.timeline).toEqual(save.match!.timeline);
      expect(back.match!.cursor).toBe(save.match!.cursor);
      expect(back.told).toEqual(save.told);
    }
  });

  it("is refused off the pitch, before kick-off and with the clock at a decision", () => {
    const save = started(3);
    const { minute } = save.match!.timeline[save.match!.cursor]!;
    expect(submitApproach(save, minute, ALL_OUT)).toBe(save);
    expect(submitApproach(save, 1.5, ALL_OUT)).toBe(save);
    const waiting = structuredClone(save);
    waiting.match!.kickedOff = false;
    expect(submitApproach(waiting, 1, ALL_OUT)).toBe(waiting);
    const off = structuredClone(save);
    off.match!.exitMinute = 1;
    expect(isOnPitch(off.match!, 2)).toBe(false);
    expect(submitApproach(off, 2, ALL_OUT)).toBe(off);
  });

  it("cannot be set back past a decision that has been made", () => {
    const save = started(5);
    const { minute } = save.match!.timeline[save.match!.cursor]!;
    playMoment(save, matchView(save)!.moment!.moment.options[0].id);
    const after = submitApproach(save, 0, ALL_OUT);
    expect(after.match!.ways.at(-1)!.from).toBe(minute);
    expect(after.match!.ratingDelta).toBe(save.match!.ratingDelta);
  });
});

describe("the legs", () => {
  it("go faster the harder the player works, and start lower in a tired week", () => {
    const at = (way: Approach, energy = 80) =>
      legsAt(submitApproach(started(1), 0, way).match!, energy, 60);
    expect(at(ALL_OUT)).toBeLessThan(at(EVEN));
    expect(at(EVEN)).toBeLessThan(at(EASY));
    expect(at(EVEN, 30)).toBeLessThan(at(EVEN, 90));
    expect(at(ALL_OUT)).toBeGreaterThan(WORN);
    expect(legsAt(submitApproach(started(1), 0, ALL_OUT).match!, 80, 85)).toBeLessThan(WORN);
  });

  it("make every decision harder once they are gone", () => {
    expect([legsModifier(80), legsModifier(25), legsModifier(5)]).toEqual([0, -1, -2]);
    const late = started(2, { energy: 60 });
    const entry = late.match!.timeline[late.match!.cursor]!;
    const before = momentModifier(late, { attribute: "pace" });
    entry.minute = 89;
    late.match!.ways = [{ from: 0, ...ALL_OUT }];
    expect(momentModifier(late, { attribute: "pace" })).toBeLessThan(before);
  });

  it("cost more of the week's energy the more was spent", () => {
    const left = (way: Approach) => {
      const { save } = through(11, way);
      save.match!.exitMinute = null;
      const after = submitFullTime(save);
      expect(after).not.toBe(save);
      return after.player.energy;
    };
    expect(left(ALL_OUT)).toBeLessThan(left(EVEN));
    expect(left(EASY)).toBeGreaterThan(left(EVEN));
    expect(MATCH_ENERGY.started).toBeGreaterThan(0);
  });
});

describe("an energy drink", () => {
  const rich = (seed = 3, over = {}) => {
    const save = started(seed, { energy: 60, ...over });
    save.savings = 5_000;
    return save;
  };

  it("puts something back in the legs, for money, twice a match at most", () => {
    const save = rich();
    const price = drinkPrice(save, 0);
    const once = submitDrink(save, 0);
    expect(once.savings).toBe(save.savings - price);
    expect(legsAt(once.match!, 60, 1)).toBeGreaterThan(legsAt(save.match!, 60, 1) + 15);
    expect(drinkPrice(save, 1)).toBeGreaterThan(price * 1.8);
    // Tired enough for another, a while later.
    const twice = submitDrink({ ...once, player: { ...once.player, energy: 20 } }, 1);
    expect(twice.match!.drinks).toHaveLength(2);
    expect(submitDrink(twice, 2)).toBe(twice);
    expect(parseSave(JSON.parse(JSON.stringify(twice)))).not.toBeNull();
  });

  it("is not sold to somebody who cannot pay or does not need it", () => {
    const poor = { ...rich(), savings: drinkPrice(rich(), 0) - 1 };
    expect(submitDrink(poor, 0)).toBe(poor);
    const fresh = rich(3, { energy: 100 });
    expect(submitDrink(fresh, 0)).toBe(fresh);
  });

  it("costs the same share of the wage at the bottom and at the top", () => {
    const paid = (wage: number) => ({ ...rich(), contract: { wage, until: 2030 } });
    for (const wage of [300, 5_000, 180_000]) {
      const week = wage * 0.3;
      const one = drinkPrice(paid(wage), 0);
      // One can be afforded every week. Two cannot, for long.
      expect(one).toBeLessThan(week * 0.5);
      expect(one + drinkPrice(paid(wage), 1)).toBeGreaterThan(week);
    }
  });

  it("can be had before kick-off", () => {
    const save = rich();
    save.match = null;
    prepareMatch(save, found.fixture, found.season, { involvement: "started", enterMinute: 0 });
    expect(submitDrink(save, 0).match!.drinks).toEqual([0]);
    prepareMatch(save, found.fixture, found.season, { involvement: "unused", enterMinute: 0 });
    expect(submitDrink(save, 0)).toBe(save);
  });
});
