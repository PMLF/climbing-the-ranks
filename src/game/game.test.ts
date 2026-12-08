import { describe, expect, it } from "vitest";
import { SEASON_WEEKS } from "./calendar";
import { matchView } from "./matchplay";
import { seasonFor } from "./seasonData";
import {
  currentScene,
  newGame,
  submitMoment,
  submitKickOff,
  submitFullTime,
  canRetire,
  mustRetire,
  retire,
  startNextSeason,
  nextWeek,
  submitChoice,
  submitTraining,
  weekPreview,
} from "./game";
import { EVENTS } from "./events";
import { competitionRuns, headlines, leagueTable, seasonSummary } from "./views";
import { PRESEASON } from "./preseason";
import { createPerson, personKey } from "./people";
import { POSITIONS, emptyPoints, trainWeek, type CreationChoices, type Position } from "./player";
import { FEED_LIMIT, saveSchema, parseSave, type Save } from "./state";
import { CLUBS, WORLD_SEED, getClub } from "./world";

function choices(position: Position = "ST"): CreationChoices {
  return {
    firstName: "Test",
    lastName: "Player",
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
    if (current.phase === "training")
      current = submitTraining(current, { focus: "technique", intensity: "balanced" });
    else if (current.phase === "scene") {
      const scene = currentScene(current);
      const option =
        scene?.event.options.find((o) => o.risk === pickRisk(current.week)) ??
        scene?.event.options[0];
      current = submitChoice(current, option?.id ?? "");
    } else if (current.phase === "match") {
      const view = matchView(current);
      const option = view?.moment?.moment.options.find((o) => o.risk === pickRisk(current.week));
      if (!view?.state.kickedOff) current = submitKickOff(current);
      else if (view.moment) {
        current = submitMoment(current, option?.id ?? view.moment.moment.options[0]?.id ?? "");
      } else current = submitFullTime(current);
    } else if (current.phase === "result") current = nextWeek(current);
  }
  return current;
}

const startClub = "cd-tomar";

describe("new game", () => {
  it("starts with pre-season at the chosen club with a valid save", () => {
    const save = newGame(choices(), startClub, 5);
    expect(save.week).toBe(1);
    expect(save.preseason).toBe(0);
    expect(save.phase).toBe("scene");
    expect(save.clubId).toBe(startClub);
    expect(saveSchema.safeParse(save).success).toBe(true);
  });

  it("rejects invalid choices", () => {
    expect(() => newGame({ ...choices(), lastName: "x" }, startClub, 5)).toThrow();
    expect(() =>
      newGame({ ...choices(), points: { ...emptyPoints(), pace: 13 } }, startClub, 5),
    ).toThrow();
  });

  it("qualifies the strongest clubs from the start of the save", () => {
    const save = newGame(choices(), startClub, 5);
    expect(save.europe.champions).toHaveLength(8);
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
      if (save.phase === "training")
        save = submitTraining(save, { focus: "rest", intensity: "balanced" });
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
    expect(summary.competitions.map((c) => c.id)).toContain("cup-POR");
  });

  it("gives a league table that fills up as weeks are played", () => {
    let save = newGame(choices(), startClub, 4);
    expect(leagueTable(save).rows.every((row) => row.played === 0)).toBe(true);
    save = playSeason(save);
    expect(leagueTable(save).rows.every((row) => row.played === 18)).toBe(true);
  });

  it("tells the player what is on this week and what happened elsewhere", () => {
    // Week 3 is the first league matchday.
    const save = { ...newGame(choices(), startClub, 4), week: 3 };
    expect(weekPreview(save).match?.competition).toBe("Portuguese First Division");
    expect(headlines(save, 3).length).toBeGreaterThan(0);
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
    for (const event of [...EVENTS, ...PRESEASON]) {
      expect(event.options.map((option) => option.risk).sort()).toEqual([
        "balanced",
        "risky",
        "safe",
      ]);
    }
  });

  it("only schedules follow-ups that exist", () => {
    const ids = new Set(EVENTS.map((event) => event.id));
    for (const event of [...EVENTS, ...PRESEASON]) {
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
    for (const event of [...EVENTS, ...PRESEASON]) {
      const texts = [
        ...event.lines.map((line) => line.text),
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
    playerLastName: "Teste",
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

describe("matches", () => {
  const goalsInPlayerMatches = (save: Save): number => {
    let total = 0;
    for (const [id, result] of Object.entries(save.overrides))
      total += result.home + result.away + 0 * id.length;
    return total;
  };

  it("makes the player's decisions change the result and their rating", () => {
    let differentScores = 0;
    let differentRatings = 0;
    for (let seed = 1; seed <= 15; seed++) {
      const safe = playSeason(newGame(choices("ST"), startClub, seed), () => "safe");
      const risky = playSeason(newGame(choices("ST"), startClub, seed), () => "risky");
      if (JSON.stringify(safe.overrides) !== JSON.stringify(risky.overrides)) differentScores += 1;
      if (safe.stats.ratingTotal !== risky.stats.ratingTotal) differentRatings += 1;
    }
    expect(differentScores).toBeGreaterThanOrEqual(12);
    expect(differentRatings).toBeGreaterThanOrEqual(12);
  });

  it("puts the player's own results into the world, so the table and cups use them", () => {
    let checked = false;
    for (let seed = 1; seed <= 30 && !checked; seed++) {
      const save = playSeason(newGame(choices("ST"), startClub, seed), () => "balanced");
      if (Object.keys(save.overrides).length === 0) continue;
      checked = true;
      const season = seasonFor(save, 40);
      for (const [id, result] of Object.entries(save.overrides)) {
        expect(season.results[id]).toEqual(result);
      }
      const table = leagueTable(save);
      expect(table.rows.find((row) => row.isYou)?.played).toBe(18);
      expect(table.rows.reduce((sum, row) => sum + row.goalsFor, 0)).toBe(
        table.rows.reduce((sum, row) => sum + row.goalsAgainst, 0),
      );
    }
    expect(checked).toBe(true);
  });

  it("keeps scores realistic when the player decides moments", () => {
    let matches = 0;
    let goals = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const save = playSeason(newGame(choices("ST"), startClub, 200 + seed), () => "balanced");
      matches += Object.keys(save.overrides).length;
      goals += goalsInPlayerMatches(save);
    }
    expect(matches).toBeGreaterThan(30);
    expect(goals / matches).toBeGreaterThan(1.8);
    expect(goals / matches).toBeLessThan(4.2);
  });

  it("gives every position at least two different moments with three risk levels", () => {
    for (const position of POSITIONS) {
      let found = false;
      for (let seed = 1; seed <= 40 && !found; seed++) {
        let save = newGame(choices(position), "fc-evora", seed);
        let guard = 0;
        while (!matchView(save)?.moment && save.phase !== "done" && guard++ < 200) {
          if (save.phase === "training")
            save = submitTraining(save, { focus: "rest", intensity: "balanced" });
          else if (save.phase === "scene")
            save = submitChoice(save, currentScene(save)?.event.options[0]?.id ?? "");
          else if (save.phase === "result") save = nextWeek(save);
          else if (save.phase === "match") {
            const now = matchView(save);
            save = now?.state.kickedOff ? submitFullTime(save) : submitKickOff(save);
          }
        }
        const view = matchView(save);
        if (view?.moment) {
          found = true;
          expect(view.moment.moment.options.map((o) => o.risk).sort()).toEqual([
            "balanced",
            "risky",
            "safe",
          ]);
        }
      }
      expect(found).toBe(true);
    }
  });
});

describe("training", () => {
  it("makes heavy training faster than light training, and tiring", () => {
    const base = newGame(choices("CM"), startClub, 3).player;
    const light = trainWeek(base, { focus: "technique", intensity: "light" }, 1);
    const heavy = trainWeek(base, { focus: "technique", intensity: "heavy" }, 1);
    expect(heavy.player.xp.technique + heavy.player.attributes.technique * 1000).toBeGreaterThan(
      light.player.xp.technique + light.player.attributes.technique * 1000,
    );
    expect(heavy.player.energy).toBeLessThan(base.energy);
    expect(light.player.energy).toBeGreaterThanOrEqual(base.energy);
  });

  it("restores energy on a rest week", () => {
    const tired = { ...newGame(choices("CM"), startClub, 3).player, energy: 20 };
    expect(
      trainWeek(tired, { focus: "rest", intensity: "balanced" }, 1).player.energy,
    ).toBeGreaterThan(40);
  });

  it("only injures on training that carries a risk, and more when tired", () => {
    const base = newGame(choices("CM"), startClub, 3).player;
    let light = 0;
    let heavyTired = 0;
    let heavyFresh = 0;
    for (let seed = 0; seed < 400; seed++) {
      if (trainWeek(base, { focus: "pace", intensity: "light" }, seed).injuredWeeks > 0) light += 1;
      if (
        trainWeek({ ...base, energy: 20 }, { focus: "pace", intensity: "heavy" }, seed)
          .injuredWeeks > 0
      )
        heavyTired += 1;
      if (trainWeek(base, { focus: "pace", intensity: "heavy" }, seed).injuredWeeks > 0)
        heavyFresh += 1;
    }
    expect(light).toBe(0);
    expect(heavyTired).toBeGreaterThan(heavyFresh);
  });

  it("keeps energy between 0 and 100 across a season", () => {
    const save = playSeason(newGame(choices("CM"), startClub, 8));
    expect(save.player.energy).toBeGreaterThanOrEqual(0);
    expect(save.player.energy).toBeLessThanOrEqual(100);
  });
});

describe("pre-season", () => {
  const chapter = (save: Save) =>
    submitChoice(save, currentScene(save)?.event.options[0]?.id ?? "");

  it("introduces family, friends and club people before the first match", () => {
    let save = newGame(choices(), startClub, 2);
    for (let i = 0; i < PRESEASON.length; i++) {
      expect(save.preseason).toBe(i);
      expect(save.match).toBeNull();
      save = chapter(save);
    }
    expect(save.preseason).toBeNull();
    expect(save.phase).toBe("training");
    expect(save.week).toBe(1);
    const met = new Set(Object.values(save.people).map((person) => person.role));
    for (const role of ["parent", "buddy", "coach", "captain", "friend", "rival", "agent"]) {
      expect(met).toContain(role);
    }
  });

  it("tells the story as a conversation that keeps what was said", () => {
    const save = chapter(newGame(choices(), startClub, 2));
    const kinds = new Set(save.feed.map((item) => item.type));
    for (const kind of ["divider", "title", "narration", "speech", "reply", "roll"]) {
      expect(kinds).toContain(kind);
    }
  });

  it("rolls separately for each chapter", () => {
    let save = newGame(choices(), startClub, 2);
    for (let i = 0; i < PRESEASON.length; i++) save = chapter(save);
    const dice = save.feed.flatMap((item) => (item.type === "roll" ? [item.roll.die] : []));
    expect(new Set(dice).size).toBeGreaterThan(1);
  });

  it("keeps the story and the save within limits over a season", () => {
    const save = playSeason(newGame(choices(), startClub, 7));
    expect(save.feed.length).toBeLessThanOrEqual(FEED_LIMIT);
    expect(JSON.stringify(save).length).toBeLessThan(400_000);
  });

  it("has people get in touch between weeks", () => {
    const save = playSeason(newGame(choices(), startClub, 7));
    expect(save.feed.filter((item) => item.type === "speech").length).toBeGreaterThan(10);
  });
});

describe("match day", () => {
  const toMatch = (seed: number): Save => {
    let save = newGame(choices(), startClub, seed);
    let guard = 0;
    while (save.phase !== "match" && guard++ < 60) {
      if (save.phase === "scene")
        save = submitChoice(save, currentScene(save)?.event.options[0]?.id ?? "");
      else if (save.phase === "training")
        save = submitTraining(save, { focus: "rest", intensity: "light" });
      else if (save.phase === "result") save = nextWeek(save);
    }
    return save;
  };

  it("waits for kick-off before anything happens", () => {
    const save = toMatch(3);
    expect(save.match?.kickedOff).toBe(false);
    expect(save.match?.log).toHaveLength(0);
    expect(submitFullTime(save)).toBe(save);
    expect(submitKickOff(save).match?.log.length).toBeGreaterThan(0);
  });

  it("cannot finish while a decision is pending", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const save = submitKickOff(toMatch(seed));
      if (matchView(save)?.moment) {
        expect(submitFullTime(save)).toBe(save);
        return;
      }
    }
    throw new Error("No seed produced a decision");
  });
});

describe("seasons", () => {
  const career = (seed: number) => playSeason(newGame(choices("CM"), startClub, seed));

  it("can go on to a second season, older, with a new world", () => {
    const first = career(4);
    expect(first.history).toHaveLength(1);
    const second = startNextSeason(first, first.clubId);
    expect(second.season).toBe(1);
    expect(second.startYear).toBe(first.startYear + 1);
    expect(second.player.age).toBe(18);
    expect(second.stats.appearances).toBe(0);
    expect(second.phase).toBe("scene");
    expect(saveSchema.safeParse(second).success).toBe(true);
    const finished = playSeason(second);
    expect(finished.history).toHaveLength(2);
    expect(competitionRuns(finished).length).toBeGreaterThan(0);
  });

  it("only moves to a club that made an offer", () => {
    const first = career(4);
    expect(startNextSeason(first, "lincoln-utd").season).toBe(
      first.offers.includes("lincoln-utd") ? 1 : 0,
    );
    const offer = first.offers[0];
    if (offer) {
      const moved = startNextSeason(first, offer);
      expect(moved.clubId).toBe(offer);
      expect(moved.clubs.length).toBe(first.clubs.length + 1);
    }
  });

  it("goes on season after season until the player retires", () => {
    let save = career(6);
    let guard = 0;
    while (!mustRetire(save) && guard++ < 30) {
      save = playSeason(startNextSeason(save, save.offers[0] ?? save.clubId));
    }
    expect(save.player.age).toBe(39);
    expect(save.history).toHaveLength(23);
    const parsed = saveSchema.safeParse(save);
    expect(parsed.success ? [] : parsed.error.issues.slice(0, 4)).toEqual([]);
    expect(JSON.stringify(save).length).toBeLessThan(900_000);
    expect(startNextSeason(save, save.clubId)).toBe(save);
    expect(retire(save).phase).toBe("retired");
  }, 180_000);

  it("only lets a player retire from 32", () => {
    expect(canRetire(career(4))).toBe(false);
  });
});

describe("partners", () => {
  const adult = (seed: number) => {
    const first = playSeason(newGame(choices(), startClub, seed));
    return startNextSeason(first, first.clubId);
  };

  it("never start before the player is 18", () => {
    const save = playSeason(newGame(choices(), startClub, 3), () => "risky");
    expect(Object.values(save.people).some((person) => person.role === "partner")).toBe(false);
  });

  it("can lead to marriage, and the wife takes the player's last name after her own", () => {
    let married = false;
    for (let seed = 1; seed <= 12 && !married; seed++) {
      let save = adult(seed);
      for (let year = 0; year < 12 && !married; year++) {
        save = playSeason(save, () => "balanced");
        const wife = Object.values(save.people).find((person) => person.bond === "married");
        if (wife) {
          married = true;
          expect(wife.name.endsWith(" Player")).toBe(true);
          expect(wife.name.split(" ").length).toBeGreaterThanOrEqual(3);
          expect(wife.age).toBeGreaterThanOrEqual(18);
        }
        if (mustRetire(save)) break;
        save = startNextSeason(save, save.clubId);
      }
    }
    expect(married).toBe(true);
  }, 180_000);
});
