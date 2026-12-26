import { describe, expect, it } from "vitest";
import { EVENTS, getEvent, type StoryEvent } from "../events";
import { currentScene, newGame, startNextSeason, submitChoice, submitTraining } from "../game";
import { ROLES } from "../people";
import { emptyPoints } from "../player";
import { holderKey } from "../staff";
import { saveSchema, type Save } from "../state";
import { eligibleEvents, ensurePeople, meetsRequirements, pickScene, renderText } from "../story";
import { weekDate } from "../calendar";
import { CLUBS } from "../world";
import { STORIES } from ".";

const start = (seed: number): Save =>
  newGame(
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

/** A save in week 10, with nothing going on. */
function midSeason(seed: number): Save {
  const save = start(seed);
  save.preseason = null;
  save.scene = null;
  save.phase = "training";
  save.week = 10;
  return save;
}

/** The chapters a scene can lead to, each listed once. */
const next = (event: StoryEvent) => [
  ...new Set(
    event.options.flatMap((option) =>
      Object.values(option.outcomes).flatMap((outcome) =>
        (outcome.effects ?? []).flatMap((effect) =>
          effect.type === "schedule" ? [effect.eventId] : [],
        ),
      ),
    ),
  ),
];

describe("the stories", () => {
  it("has plenty of them", () => {
    expect(EVENTS.length).toBeGreaterThan(100);
    expect(STORIES.filter((event) => event.opensStory).length).toBeGreaterThanOrEqual(12);
  });

  it("gives every scene its own id", () => {
    const ids = EVENTS.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id.length).toBeLessThanOrEqual(60);
  });

  it("offers one choice of each risk, aimed at someone in the scene", () => {
    for (const event of STORIES) {
      expect(
        event.options.map((option) => option.risk),
        event.id,
      ).toEqual(["safe", "balanced", "risky"]);
      for (const option of event.options) expect(event.roles, event.id).toContain(option.role);
    }
  });

  it("only leads to chapters that exist and wait to be led to", () => {
    for (const event of EVENTS) {
      for (const id of next(event)) {
        expect(getEvent(id)?.followUp, `${event.id} leads to ${id}`).toBe(true);
      }
    }
  });

  it("can reach every chapter from a beginning, and never goes round in circles", () => {
    // Once a scene has been followed to every end, there is no need to follow it again.
    const reached = new Set<string>();
    const walk = (event: StoryEvent, path: string[]) => {
      if (path.includes(event.id)) throw new Error(`${path.join(" > ")} > ${event.id} repeats`);
      if (reached.has(event.id)) return;
      for (const id of next(event)) walk(getEvent(id) as StoryEvent, [...path, event.id]);
      reached.add(event.id);
    };
    for (const event of EVENTS.filter((entry) => !entry.followUp)) walk(event, []);
    for (const event of STORIES.filter((entry) => entry.followUp)) {
      expect(reached, event.id).toContain(event.id);
    }
  });

  it("ends differently depending on how it goes", () => {
    for (const event of STORIES.filter((entry) => entry.opensStory)) {
      expect(next(event).length, event.id).toBeGreaterThan(0);
    }
  });
});

describe("names in the text", () => {
  it("are filled in for everyone who can be in a scene", () => {
    const save = start(3);
    const cast = ensurePeople(save, [...ROLES]);
    for (const role of ROLES) {
      const text = renderText(`{${role}} and {${role}:warn}`, save, cast, ["names"]);
      expect(text, role).not.toContain("{");
    }
  });
});

describe("a storyline", () => {
  function begin(seed: number): Save {
    const save = midSeason(seed);
    const cast = ensurePeople(save, ["coach"]);
    save.phase = "scene";
    save.scene = { eventId: "knee-pop", cast };
    save.everSeen = ["knee-pop"];
    return submitChoice(save, "risky");
  }

  const withChapter = () => {
    for (let seed = 0; seed < 60; seed++) {
      const save = begin(seed);
      if (save.scheduled.length > 0) return save;
    }
    throw new Error("No storyline continued");
  };

  it("brings the next chapter later, with the same people", () => {
    const save = withChapter();
    const [entry] = save.scheduled;
    expect(entry!.week).toBeGreaterThan(10);
    save.week = entry!.week;
    save.phase = "training";
    const later = submitTraining(save, { focus: "rest", intensity: "balanced" });
    expect(currentScene(later)?.event.id).toBe(entry!.eventId);
    expect(later.scheduled).toEqual([]);
    expect(saveSchema.safeParse(later).success).toBe(true);
  });

  it("ends if the person it is about has gone", () => {
    const save = midSeason(3);
    save.scheduled = [{ eventId: "role-test", week: 10, cast: { coach: "someone-who-left" } }];
    const scene = pickScene(save);
    expect(scene?.eventId).not.toBe("role-test");
    expect(save.scheduled).toEqual([]);
  });

  it("carries on with a new manager when it is not about the old one", () => {
    const save = midSeason(3);
    save.scheduled = [{ eventId: "knee-return", week: 10, cast: { coach: "someone-who-left" } }];
    expect(pickScene(save)).toEqual({ eventId: "knee-return", cast: {} });
  });

  it("stays behind when the player leaves a club it belongs to", () => {
    const save = midSeason(3);
    save.scheduled = [{ eventId: "owner-wages", week: 10, cast: {}, clubId: "another-club" }];
    expect(pickScene(save)?.eventId).not.toBe("owner-wages");
    expect(save.scheduled).toEqual([]);
  });

  it("only asks to keep people who were in the chapter before", () => {
    for (const event of EVENTS) {
      for (const id of next(event)) {
        for (const role of getEvent(id)?.same ?? []) {
          expect(event.roles, `${event.id} leads to ${id}`).toContain(role);
        }
      }
    }
  });

  it("deals with what caused a scene, whatever the player does", () => {
    const echo = getEvent("grudge-showdown")!;
    for (const option of echo.options) {
      for (const outcome of Object.values(option.outcomes)) {
        expect(outcome.effects).toContainEqual({
          type: "tag",
          tag: "captain-grudge",
          remove: true,
        });
      }
    }
  });

  it("carries on over the summer", () => {
    const save = midSeason(3);
    const cast = ensurePeople(save, ["parent2"]);
    save.scheduled = [{ eventId: "kid-grown", week: 75, cast }];
    save.phase = "done";
    const after = startNextSeason(save, save.clubId);
    expect(after.scheduled).toEqual([{ eventId: "kid-grown", week: 35, cast }]);
    expect(holderKey(after, "parent2")).toBe(cast.parent2);
  });

  it("only begins once in a career, and not while too much is going on", () => {
    const save = midSeason(3);
    const ids = () => eligibleEvents(save).map((event) => event.id);
    expect(ids()).toContain("parent-ill");
    save.everSeen = ["parent-ill"];
    expect(ids()).not.toContain("parent-ill");
    expect(ids()).toContain("new-owner");
    save.scheduled = ["a", "b", "c"].map((eventId) => ({ eventId, week: 30, cast: {} }));
    expect(ids()).not.toContain("new-owner");
  });

  it("keeps training-ground scenes away from the injured", () => {
    const save = midSeason(3);
    save.injuredUntil = 14;
    const ids = eligibleEvents(save).map((event) => event.id);
    expect(ids).not.toContain("coach-extra-session");
    expect(ids).not.toContain("knee-pop");
  });
});

describe("the time of year", () => {
  const BY = { christmas: 16, winter: 16, spring: 26 } as const;

  it("is never promised when it may already have gone", () => {
    for (const { id, requires, followUp, options } of STORIES) {
      const latest = followUp ? 40 : (requires?.maxWeek ?? 40);
      const text = options.flatMap(({ say, outcomes }) => [
        say ?? "",
        ...Object.values(outcomes).map((outcome) => outcome.text),
      ]);
      for (const [, season = ""] of text
        .join(" ")
        .matchAll(/\b(?:by|until|in) (?:the )?(christmas|winter|spring)\b/gi)) {
        const before = BY[season.toLowerCase() as keyof typeof BY];
        expect(latest, `${id}: ${season}`).toBeLessThanOrEqual(before);
      }
    }
  });

  it("is Christmas at Christmas, and snows where it snows", () => {
    const { minWeek, maxWeek } = getEvent("christmas-morning")!.requires!;
    expect([minWeek, maxWeek].map((week) => weekDate(2026, week!))).toEqual([
      "19 December 2026",
      "19 December 2026",
    ]);
    const save = { ...start(3), week: 22 };
    const snow = getEvent("snow-shovels")!;
    const at = (clubId: string) =>
      meetsRequirements(
        { ...save, clubId },
        { ...snow, requires: { ...snow.requires, match: undefined } },
      );
    expect(at("torrense-sc")).toBe(false);
    expect(at(CLUBS.find(({ country }) => country === "ENG")!.id)).toBe(true);
  });
});
