import { describe, expect, it } from "vitest";
import { EVENTS } from "../events";
import { currentScene, newGame, submitChoice } from "../game";
import { BACKGROUNDS } from "../player";
import { ensurePeople, renderText, relationshipOf } from "../story";
import { holderKey } from "../staff";
import { saveSchema } from "../state";
import { choices, startClub } from "../playthrough";
import { ARRIVALS, FIRST_OPENING, OPENING_SCENES } from ".";

const seeds = (count: number) => Array.from({ length: count }, (_, index) => index + 1);
const begin = (seed: number, before = FIRST_OPENING, change = {}) =>
  newGame({ ...choices(), ...change }, startClub, seed, { before });

describe("the opening scenes", () => {
  it("offer one choice of each risk, aimed at someone in the scene", () => {
    for (const event of OPENING_SCENES) {
      expect(
        event.options.map(({ risk }) => risk),
        event.id,
      ).toEqual(["safe", "balanced", "risky"]);
      for (const { role } of event.options) expect(event.roles, event.id).toContain(role);
      for (const { who } of event.lines) if (who) expect(event.roles, event.id).toContain(who);
    }
  });

  it("have ids of their own, and never come back later in the career", () => {
    const ids = OPENING_SCENES.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    const later = new Set(EVENTS.map(({ id }) => id));
    expect(ids.filter((id) => later.has(id))).toEqual([]);
  });

  it("leave no name unfilled in anything that can be read", () => {
    const save = begin(1);
    for (const event of OPENING_SCENES) {
      const cast = ensurePeople(save, event.roles);
      const read = [
        ...event.lines.map(({ text }) => text),
        ...event.options.flatMap(({ say, outcomes }) => [
          say ?? "",
          ...Object.values(outcomes).map(({ text }) => text),
        ]),
      ];
      for (const text of read) expect(renderText(text, save, cast), event.id).not.toMatch(/[{}]/);
      for (const { label } of event.options) expect(label, event.id).not.toContain("{");
      expect(event.title, event.id).not.toContain("{");
    }
  });
});

describe("the start of a career", () => {
  it("is the same for the same seed, and not for others", () => {
    expect(begin(5)).toEqual(begin(5));
    const starts = seeds(40).map((seed) => JSON.stringify(begin(seed).opening));
    expect(new Set(starts).size).toBe(40);
  });

  it("has nothing in it from the start before", () => {
    let before = FIRST_OPENING;
    for (const seed of seeds(60)) {
      const { opening } = begin(seed, before);
      expect(opening!.arrival).not.toBe(before.arrival);
      expect(opening!.chapters.filter((id) => before.chapters.includes(id))).toEqual([]);
      before = opening!;
    }
  });

  it("does not repeat a scene until every one like it has been played", () => {
    let before = begin(1).opening!;
    const careers = [before];
    for (const seed of [2, 3, 4]) careers.push((before = begin(seed, before).opening!));
    const all = careers.flatMap(({ arrival, chapters }) => [arrival, ...chapters]);
    expect(new Set(all).size).toBe(all.length);
  });

  it("goes on after a career from before this was remembered", () => {
    const save = begin(3);
    const old = { ...save, opening: { ...save.opening!, earlier: undefined } };
    expect(saveSchema.parse(old).opening!.earlier).toEqual([]);
  });

  it("can be any of them", () => {
    const drawn = seeds(400).flatMap((seed) => {
      const { id } = BACKGROUNDS[seed % BACKGROUNDS.length]!;
      const nationality = seed % 3 ? "Portugal" : "Japan";
      const save = newGame({ ...choices(), backgroundId: id, nationality }, startClub, seed);
      return [save.opening!.arrival, ...save.opening!.chapters];
    });
    const all = [...ARRIVALS, ...OPENING_SCENES].map(({ id }) => id);
    expect(all.filter((id) => !drawn.includes(id))).toEqual([]);
  });

  it("is about this player: how they grew up, and how far from home they are", () => {
    const homes = (change: object) =>
      new Set(seeds(120).map((seed) => begin(seed, FIRST_OPENING, change).opening!.chapters[0]));
    const academy = homes({ backgroundId: "academy" });
    expect(academy).toContain("pre-academy-shirts");
    expect(academy).not.toContain("pre-cage");
    expect(academy).toContain("pre-drive");
    expect(academy).not.toContain("pre-airport");
    const abroad = homes({ nationality: "Japan" });
    expect(abroad).toContain("pre-airport");
    expect(abroad).not.toContain("pre-drive");
  });

  it("begins at home, ends the night before, and meets the rival after the others", () => {
    for (const seed of seeds(60)) {
      const { chapters } = begin(seed).opening!;
      const roles = chapters.map((id) => OPENING_SCENES.find((event) => event.id === id)!.roles);
      const first = (role: "coach" | "captain" | "rival") =>
        roles.findIndex(
          (entry) => entry[0] === role || (role === "captain" && entry.includes(role)),
        );
      expect(chapters).toHaveLength(6);
      expect(first("rival")).toBeGreaterThan(first("coach"));
      expect(first("rival")).toBeGreaterThan(first("captain"));
      expect(roles[0]!.some((role) => role === "parent" || role === "buddy")).toBe(true);
    }
  });

  it("lets somebody at the club have an opinion already", () => {
    const found = (arrival: string) =>
      seeds(200)
        .map((seed) => begin(seed))
        .find(({ opening }) => opening!.arrival === arrival)!;
    const against = found("chairman");
    expect(relationshipOf(against, holderKey(against, "coach"))).toBeLessThan(0);
    expect(against.feed.some(({ type }) => type === "effects")).toBe(true);
    const behind = found("captain");
    expect(relationshipOf(behind, holderKey(behind, "captain"))).toBeGreaterThan(0);
  });

  it("survives any choice in any scene, and can be saved", () => {
    for (const event of OPENING_SCENES) {
      for (const { id } of event.options) {
        for (const seed of seeds(6)) {
          const save = begin(seed);
          save.scene = { eventId: event.id, cast: ensurePeople(save, event.roles) };
          const next = submitChoice(save, id);
          expect(currentScene(next), event.id).not.toBeNull();
          expect(() => saveSchema.parse(next)).not.toThrow();
        }
      }
    }
  });
});
