import { describe, expect, it } from "vitest";
import { backstoryOf, bondBetween, bondSentence } from "./characters";
import { chatter, reaction } from "./dialogue";
import { NATIONAL_ROLES, ROLES, createPerson } from "./people";
import { createRng } from "./rng";
import { WORLD_SEED } from "./world";

const context = {
  worldSeed: WORLD_SEED,
  saveSeed: 1,
  clubId: "torrense-sc",
  clubCountryName: "Portugal",
  playerNationality: "Portugal",
  playerLastName: "Teste",
};
const people = ROLES.map((role) => createPerson(role, context));

describe("characters", () => {
  it("gives everyone a story that does not change", () => {
    for (const person of people) {
      expect(backstoryOf(person)).toBe(backstoryOf(person));
      expect(backstoryOf(person).length).toBeGreaterThan(10);
    }
  });

  it("works out bonds between club people only, the same from both sides", () => {
    const coach = people.find((p) => p.role === "coach")!;
    const captain = people.find((p) => p.role === "captain")!;
    const parent = people.find((p) => p.role === "parent")!;
    expect(bondBetween(coach, captain)).toBe(bondBetween(captain, coach));
    expect(bondBetween(coach, parent)).toBeNull();
    expect(bondBetween(coach, coach)).toBeNull();
    expect(bondSentence("tension", "Rui")).toContain("Rui");
  });

  it("answers warmly to a success and, when close, comforts after a disaster", () => {
    const person = people[0]!;
    const rng = () => createRng(4);
    expect(reaction(person, "success", 0, rng())).not.toBe(reaction(person, "setback", 0, rng()));
    expect(reaction(person, "disaster", 50, rng())).not.toBe(
      reaction(person, "disaster", 0, rng()),
    );
  });

  it("has something to say for everyone in the player's life, whatever the week was like", () => {
    // The national team's people only speak in their own scenes.
    for (const person of people.filter((entry) => !NATIONAL_ROLES.includes(entry.role))) {
      expect(chatter([person], [], [], createRng(1))?.person).toBe(person);
    }
    expect(chatter([], ["won"], [], createRng(1))).toBeNull();
  });

  it("remembers what the player did", () => {
    const captain = people.find((p) => p.role === "captain")!;
    const lines = new Set(
      Array.from(
        { length: 80 },
        (_, seed) => chatter([captain], [], ["bold-claim"], createRng(seed))?.text,
      ),
    );
    expect([...lines].some((line) => line?.includes("Best in the world"))).toBe(true);
  });
});
