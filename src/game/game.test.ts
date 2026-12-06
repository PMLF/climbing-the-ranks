import { describe, expect, it } from "vitest";
import { SEASON_WEEKS } from "./calendar";
import {
  currentScene,
  headlines,
  leagueTable,
  newGame,
  nextWeek,
  seasonSummary,
  submitChoice,
  submitTraining,
  weekPreview,
} from "./game";
import { EVENTS } from "./events";
import { createPerson, personKey } from "./people";
import { POSITIONS, emptyPoints, type CreationChoices, type Position } from "./player";
import { saveSchema, parseSave, type Save } from "./state";
import { CLUBS, WORLD_SEED, getClub } from "./world";

function choices(position: Position = "ST", name = "Test Player"): CreationChoices {
  return {
    name,
    nationality: "Portugal",
    position,
    backgroundId: "academy",
    strengthId: "silky",
    flawId: "shy",
    points: { ...emptyPoints(), technique: 4, pace: 4, composure: 4 },
  };
}

/** Plays a whole season, picking options by a simple rule. */
function playSeason(
  save: Save,
  pickRisk: (week: number) => "safe" | "balanced" | "risky" = () => "balanced",
): Save {
  let current = save;
  let guard = 0;
  while (current.phase !== "done" && guard++ < 400) {
    if (current.phase === "training") current = submitTraining(current, "technique");
    else if (current.phase === "scene") {
      const scene = currentScene(current);
      const option =
        scene?.event.options.find((o) => o.risk === pickRisk(current.week)) ??
        scene?.event.options[0];
      current = submitChoice(current, option?.id ?? "");
    } else if (current.phase === "result") current = nextWeek(current);
  }
  return current;
}

const startClub = "tomar-templarios";

describe("new game", () => {
  it("starts in week 1 at the chosen club with a valid save", () => {
    const save = newGame(choices(), startClub, 5);
    expect(save.week).toBe(1);
    expect(save.phase).toBe("training");
    expect(save.clubId).toBe(startClub);
    expect(saveSchema.safeParse(save).success).toBe(true);
  });

  it("rejects invalid choices", () => {
    expect(() => newGame({ ...choices(), name: "x" }, startClub, 5)).toThrow();
    expect(() =>
      newGame({ ...choices(), points: { ...emptyPoints(), pace: 13 } }, startClub, 5),
    ).toThrow();
  });

  it("qualifies the strongest clubs from the start of the save", () => {
    const save = newGame(choices(), startClub, 5);
    expect(save.qualifiers.main).toHaveLength(8);
  });
});

describe("playing a season", () => {
  it("can be finished by every position from any club, with no dead ends", () => {
    for (const position of POSITIONS) {
      const club = CLUBS[(POSITIONS.indexOf(position) * 7) % CLUBS.length];
      const save = playSeason(
        newGame(choices(position), club?.id ?? startClub, 100 + POSITIONS.indexOf(position)),
      );
      expect(save.phase).toBe("done");
      expect(save.week).toBe(SEASON_WEEKS + 1);
      const parsed = saveSchema.safeParse(save);
      expect(parsed.success ? [] : parsed.error.issues.slice(0, 3)).toEqual([]);
    }
  });

  it("never repeats an event within a season", () => {
    const save = playSeason(newGame(choices(), startClub, 9));
    expect(new Set(save.seenEvents).size).toBe(save.seenEvents.length);
  });

  it("is exactly the same when played again with the same seed and choices", () => {
    const a = playSeason(newGame(choices(), startClub, 21));
    const b = playSeason(newGame(choices(), startClub, 21));
    expect(a).toEqual(b);
  });

  it("does not change a result when a save is reloaded (no rerolling)", () => {
    let save = newGame(choices(), startClub, 33);
    let guard = 0;
    while (save.phase !== "scene" && guard++ < 60) {
      if (save.phase === "training") save = submitTraining(save, "rest");
      else if (save.phase === "result") save = nextWeek(save);
    }
    expect(save.phase).toBe("scene");
    const reloaded = parseSave(JSON.parse(JSON.stringify(save)));
    const option = currentScene(save)?.event.options[2]?.id ?? "";
    expect(submitChoice(reloaded as Save, option).lastResult?.roll).toEqual(
      submitChoice(save, option).lastResult?.roll,
    );
  });

  it("records matches, stats and a season summary", () => {
    const save = playSeason(newGame(choices(), startClub, 13));
    expect(save.stats.appearances).toBeGreaterThanOrEqual(0);
    const summary = seasonSummary(save);
    expect(summary.position).toBeGreaterThanOrEqual(1);
    expect(summary.position).toBeLessThanOrEqual(10);
    expect(summary.cup.name.length).toBeGreaterThan(0);
  });

  it("gives a league table that fills up as weeks are played", () => {
    let save = newGame(choices(), startClub, 4);
    expect(leagueTable(save).rows.every((row) => row.played === 0)).toBe(true);
    save = playSeason(save);
    expect(leagueTable(save).rows.every((row) => row.played === 18)).toBe(true);
  });

  it("tells the player what is on this week and what happened elsewhere", () => {
    const save = newGame(choices(), startClub, 4);
    expect(weekPreview(save).match?.competition).toBeTruthy();
    expect(headlines(save, 1).length).toBeGreaterThan(0);
  });

  it("makes different stories for different seeds (variety)", () => {
    const stories = new Set<string>();
    for (let seed = 1; seed <= 25; seed++) {
      const save = playSeason(newGame(choices(), startClub, seed));
      stories.add(save.journal.map((entry) => entry.text).join("|"));
    }
    expect(stories.size).toBeGreaterThanOrEqual(24);
  });

  it("moves the player to a bigger club when a risky transfer works, and remembers the old people", () => {
    let found = false;
    for (let seed = 1; seed <= 300 && !found; seed++) {
      const save = playSeason(newGame(choices("CM"), startClub, seed), () => "risky");
      const moved = save.clubs.length > 1;
      if (moved && getClub(save.clubId).rating > getClub(startClub).rating) {
        found = true;
        expect(Object.values(save.people).some((person) => person.clubId === startClub)).toBe(true);
      }
    }
    expect(found).toBe(true);
  });
});

describe("content", () => {
  it("has three options with different risks in every event", () => {
    for (const event of EVENTS) {
      expect(event.options.map((option) => option.risk).sort()).toEqual([
        "balanced",
        "risky",
        "safe",
      ]);
    }
  });

  it("only schedules follow-ups that exist", () => {
    const ids = new Set(EVENTS.map((event) => event.id));
    for (const event of EVENTS) {
      for (const option of event.options) {
        for (const outcome of Object.values(option.outcomes)) {
          for (const effect of outcome.effects ?? []) {
            if (effect.type === "schedule") expect(ids.has(effect.eventId)).toBe(true);
          }
        }
      }
    }
  });

  it("has no event text with unresolved tokens for roles that are not in the scene", () => {
    for (const event of EVENTS) {
      const texts = [
        event.text,
        ...event.options.flatMap((o) => [o.label, ...Object.values(o.outcomes).map((x) => x.text)]),
      ];
      for (const text of texts) {
        for (const match of text.matchAll(/\{[a-z:]+\}/g)) {
          const name = match[0].slice(1, -1).split(":")[0] ?? "";
          expect(["player", "club", ...event.roles]).toContain(name);
        }
      }
    }
  });
});

describe("people", () => {
  const context = (saveSeed: number) => ({
    worldSeed: WORLD_SEED,
    saveSeed,
    clubId: startClub,
    clubCountryName: "Portugal",
    playerNationality: "Brazil",
  });

  it("makes the same coach at the same club in every save", () => {
    const a = createPerson("coach", context(1));
    const b = createPerson("coach", context(2));
    expect(a.name).toBe(b.name);
    expect(a.traitMain).toBe(b.traitMain);
    expect(a.key).toBe(personKey("coach", startClub));
  });

  it("makes a different agent in different saves, but keeps the same person within a save", () => {
    const names = new Set(
      [1, 2, 3, 4, 5, 6].map((seed) => createPerson("agent", context(seed)).name),
    );
    expect(names.size).toBeGreaterThan(1);
    expect(createPerson("agent", context(1))).toEqual(createPerson("agent", context(1)));
  });

  it("draws hidden twists per save, even for the same club person", () => {
    const twists = new Set(
      Array.from({ length: 30 }, (_, seed) => createPerson("agent", context(seed)).twist),
    );
    expect(twists.size).toBeGreaterThan(1);
  });
});
