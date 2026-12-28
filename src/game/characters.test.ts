import { describe, expect, it } from "vitest";
import { backstoryOf, bondBetween, bondSentence } from "./characters";
import { chatter, reaction } from "./dialogue";
import { NATIONAL_ROLES, ROLES, createPerson } from "./people";
import { createRng } from "./rng";
import { EVENTS } from "./events";
import { newGame } from "./game";
import { choices, startClub } from "./playthrough";
import { renderText } from "./story";
import { WORLD_SEED } from "./world";

const context = {
  peopleSeed: 1,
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
      expect(backstoryOf(person, 1)).toBe(backstoryOf(person, 1));
      expect(backstoryOf(person, 1).length).toBeGreaterThan(10);
    }
  });

  it("has more than a few stories to tell, but only the first ones in a career from before", () => {
    const stories = (peopleSeed: number) =>
      new Set(
        Array.from({ length: 200 }, (_, i) =>
          backstoryOf({ ...people[0]!, name: `Somebody ${i}` }, peopleSeed),
        ),
      ).size;
    expect(stories(1)).toBe(8);
    expect(stories(WORLD_SEED)).toBe(3);
  });

  it("works out bonds between club people only, the same from both sides", () => {
    const coach = people.find((p) => p.role === "coach")!;
    const captain = people.find((p) => p.role === "captain")!;
    const parent = people.find((p) => p.role === "parent")!;
    expect(bondBetween(coach, captain, 1)).toBe(bondBetween(captain, coach, 1));
    expect(bondBetween(coach, parent, 1)).toBeNull();
    expect(bondBetween(coach, coach, 1)).toBeNull();
    expect(bondSentence("tension", "Rui")).toContain("Rui");
  });

  it("answers warmly to a success and, when close, comforts after a disaster", () => {
    const person = people[0]!;
    const rng = () => createRng(4);
    expect(reaction(person, "triumph", 0, rng())).not.toBe(reaction(person, "disaster", 0, rng()));
    expect(reaction(person, "disaster", 50, rng())).not.toBe(
      reaction(person, "disaster", 0, rng()),
    );
  });

  it("says nothing rather than the same again, and not much about what is ordinary", () => {
    const person = people[0]!;
    const said = new Set<string>();
    const speak = (tier: "triumph" | "setback") =>
      Array.from({ length: 200 }, (_, seed) => {
        const text = reaction(person, tier, 0, createRng(seed), (line) => said.has(line));
        if (text) said.add(text);
        return text;
      }).filter((text) => text !== null);
    const praise = speak("triumph");
    expect(praise.length).toBeGreaterThanOrEqual(8);
    expect(new Set(praise).size).toBe(praise.length);
    const remarks = Array.from({ length: 200 }, (_, seed) =>
      reaction(person, "setback", 0, createRng(seed)),
    ).filter((text) => text !== null);
    expect(remarks.length).toBeGreaterThan(50);
    expect(remarks.length).toBeLessThan(110);
  });

  it("has something to say for everyone in the player's life, whatever the week was like", () => {
    // The national team's people and the career rival only speak in their own scenes.
    const apart = [...NATIONAL_ROLES, "peer"];
    for (const person of people.filter((entry) => !apart.includes(entry.role))) {
      expect(chatter([person], [], [], createRng(1))?.person).toBe(person);
    }
    expect(chatter(people, ["won"], [], createRng(1), { speakers: [] })).toBeNull();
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

describe("an agent, who may be a man or a woman", () => {
  it("is called what the agent is", () => {
    const save = newGame(choices(), startClub, 1);
    const agent = { ...createPerson("agent", context), gender: "f" as const };
    save.people[agent.key] = agent;
    const told = () =>
      renderText("{agent:He} says {agent:his} name. You know {agent:him}.", save, {
        agent: agent.key,
      });
    expect(told()).toBe("She says her name. You know her.");
    save.people[agent.key] = { ...agent, gender: "m" };
    expect(told()).toBe("He says his name. You know him.");
  });

  it("is never “he” or “she” in a scene with nobody else in it", () => {
    for (const event of EVENTS.filter(({ roles }) => roles.length === 1 && roles[0] === "agent")) {
      // Two scenes are about a stranger and about the coach.
      if (event.id === "stranger-offer" || event.id === "agent-window") continue;
      for (const { outcomes } of event.options) {
        for (const { text } of Object.values(outcomes)) {
          expect(text, event.id).not.toMatch(/^(He|She|His|Her)\b/);
        }
      }
    }
  });
});
