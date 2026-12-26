import { describe, expect, it } from "vitest";
import {
  contractOf,
  euros,
  gainWeeks,
  HELP,
  isEnding,
  isWanted,
  mayStay,
  payWeek,
  renew,
  termsFrom,
  yearsLeft,
} from "./contracts";
import { getEvent } from "./events";
import { newGame, nextWeek, setHelp, startNextSeason } from "./game";
import { ATTRIBUTES, overallRating, trainWeek } from "./player";
import { choices, startClub } from "./playthrough";
import { transferOffers } from "./season";
import { parseSave, type Save } from "./state";
import { meetsRequirements } from "./story";
import { initialClubStates, leagueClubs } from "./world";

const fresh = (age = 25): Save => {
  const save = newGame(choices(), startClub, 9);
  save.player.age = age;
  return save;
};
const clubs = leagueClubs(initialClubStates());
const best = (country: string, division: number) =>
  clubs
    .filter((club) => club.country === country && club.division === division)
    .sort((a, b) => b.rating - a.rating)[0]!;

/** A player who is just right for a club. */
function suited(save: Save, rating: number): Save {
  const { attributes } = save.player;
  for (let value = 1; value <= 20; value++) {
    for (const key of ATTRIBUTES) attributes[key] = value;
    if (overallRating(save.player) >= rating - 6) break;
  }
  return save;
}

describe("wages", () => {
  it("are those of real football, from one division to the next", () => {
    const wage = (country: string, division: number) => {
      const club = best(country, division);
      return termsFrom(suited(fresh(), club.rating), club.id).wage;
    };
    expect(wage("ENG", 1)).toBeGreaterThan(120_000);
    expect(wage("ENG", 1)).toBeLessThan(500_000);
    expect(wage("ENG", 2)).toBeGreaterThan(10_000);
    expect(wage("ENG", 2)).toBeLessThan(60_000);
    expect(wage("ENG", 4)).toBeLessThan(5_000);
    expect(wage("POR", 1)).toBeLessThan(wage("ESP", 1));
  });

  it("are small for the young, and better for those who are free to go", () => {
    const { id } = best("ENG", 1);
    expect(termsFrom(fresh(17), id).wage).toBeLessThan(termsFrom(fresh(25), id).wage / 3);
    const free = fresh();
    free.contract = { wage: 1000, until: free.startYear + 1 };
    expect(isEnding(free)).toBe(true);
    expect(termsFrom(free, id).wage).toBeGreaterThan(termsFrom(fresh(), id).wage);
  });

  it("come with short contracts for the old", () => {
    const { id } = best("ENG", 1);
    const years = (age: number) => termsFrom(fresh(age), id).until - fresh().startYear - 1;
    expect(years(34)).toBe(1);
    expect(years(31)).toBe(2);
    expect(years(24)).toBeGreaterThanOrEqual(2);
  });

  it("are written the way people say them", () => {
    expect([euros(350), euros(12_000), euros(2_400_000), euros(3_000_000)]).toEqual([
      "€350",
      "€12,000",
      "€2.4m",
      "€3m",
    ]);
  });
});

describe("a contract", () => {
  it("is given to careers from before there were any, and stays put", () => {
    const old = parseSave({ ...fresh(), contract: undefined, savings: undefined })!;
    expect(old.contract).toBeNull();
    const { until } = contractOf(old);
    payWeek(old);
    old.startYear += 1;
    expect(contractOf(old).until).toBe(until);
    expect(yearsLeft(old)).toBe(1);
  });

  it("gets longer and never poorer when it is renewed well", () => {
    const save = fresh();
    save.contract = { wage: 90_000, until: save.startYear + 1 };
    expect(renew(save, 1.1)).toMatch(/^New contract: €99,000 a week until \d{4}$/);
    expect(isEnding(save)).toBe(false);
  });

  it("is only talked about when it is near its end", () => {
    const renewal = getEvent("contract-talk")!;
    const save = fresh();
    save.week = 26;
    save.contract = { wage: 1000, until: save.startYear + 4 };
    expect(meetsRequirements(save, renewal)).toBe(false);
    save.contract.until = save.startYear + 2;
    expect(meetsRequirements(save, renewal)).toBe(true);
  });

  it("brings one talk in the spring, and a new one the next time", () => {
    const talks = new Set<string>();
    for (let season = 0; season < 3; season++) {
      const save = fresh();
      for (const id of talks) save.everSeen.push(id);
      Object.assign(save, { phase: "result", week: 24, scene: null });
      save.contract = { wage: 1000, until: save.startYear + 1 };
      save.stats.appearances = 20;
      const [talk] = nextWeek(save).scheduled.filter(
        ({ eventId }) => getEvent(eventId)?.requires?.contractEnding,
      );
      expect(talks.has(talk!.eventId)).toBe(false);
      talks.add(talk!.eventId);
    }
  });

  it("is not renewed for somebody who hardly plays and is not good enough", () => {
    const save = suited(fresh(), 20);
    save.phase = "done";
    save.week = 40;
    save.contract = { wage: 1000, until: save.startYear + 1 };
    save.stats.appearances = 4;
    expect(isWanted(save)).toBe(false);
    expect(mayStay(save)).toBe(false);
    save.offers = ["man-ufc"];
    expect(startNextSeason(save, save.clubId)).toBe(save);
    expect(startNextSeason(save, "man-ufc").contract).toEqual(termsFrom(save, "man-ufc"));
    // He would still be there next season if his contract said so.
    save.contract.until += 1;
    expect(mayStay(save)).toBe(true);
    expect(startNextSeason(save, save.clubId).contract).toEqual(save.contract);
    save.contract.until -= 1;
    save.stats.appearances = 30;
    const stayed = startNextSeason(save, save.clubId);
    expect(stayed.clubId).toBe(save.clubId);
    expect(stayed.contract!.until).toBeGreaterThan(save.startYear + 1);
  });

  it("never leaves the player without a club", () => {
    const states = initialClubStates();
    const poor = {
      overall: 40,
      averageRating: 5,
      appearances: 0,
      reputation: 0,
      age: 36,
    };
    for (let seed = 0; seed < 100; seed++) {
      const offers = transferOffers(seed, "man-ufc", states, poor, { free: true, stranded: true });
      expect(offers.length).toBeGreaterThan(0);
      expect(offers).not.toContain("man-ufc");
    }
  });
});

describe("money", () => {
  it("is put aside every week, and moves with the story", () => {
    const save = fresh();
    save.contract = { wage: 1000, until: 2030 };
    expect(payWeek(save)).toBeNull();
    expect(save.savings).toBe(300);
    expect(gainWeeks(save, 2)).toBe("Savings +€2,000");
    expect(gainWeeks(save, -5)).toBe("Savings −€2,300");
    expect(gainWeeks(save, -1)).toBeNull();
    expect(save.savings).toBe(0);
  });

  it("pays for help, until there is none left", () => {
    const save = fresh();
    save.contract = { wage: 500, until: 2030 };
    expect(setHelp(save, "cook", true)).toBe(save);
    save.savings = HELP.physio.cost * 4;
    const helped = setHelp(setHelp(save, "physio", true), "cook", true);
    expect(helped.help).toEqual(["physio", "cook"]);
    let last: string | null = null;
    for (let week = 0; week < 6 && !last; week++) last = payWeek(helped);
    expect(last).toBe("You can no longer pay for your physio and a cook");
    expect(helped).toMatchObject({ help: [], savings: 0 });
    expect(setHelp({ ...save, help: ["cook"] }, "cook", false).help).toEqual([]);
  });

  it("buys fewer and shorter injuries", () => {
    const { player } = fresh();
    const plan = { focus: "strength", intensity: "heavy" } as const;
    const count = (cared: boolean) =>
      Array.from({ length: 1500 }, (_, seed) =>
        trainWeek({ ...player, energy: 30 }, plan, seed, 1, cared),
      ).reduce((sum, { injuredWeeks }) => sum + injuredWeeks, 0);
    expect(count(true)).toBeLessThan(count(false) * 0.6);
  });
});
