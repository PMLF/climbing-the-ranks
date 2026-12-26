import { BREAKS } from "../calendar";
import { describe, expect, it } from "vitest";
import {
  currentScene,
  nextWeek,
  skipRemovedScene,
  startNextSeason,
  submitChoice,
  submitFullTime,
  submitKickOff,
  submitMoment,
  submitTraining,
} from "../game";
import { matchView } from "../matchplay";
import { NATIONALITIES } from "../people";
import { ATTRIBUTES } from "../player";
import { getEvent } from "../events";
import { saveSchema, type Save } from "../state";
import { leagueTable } from "../views";
import { holderKey } from "../staff";
import { CLUBS } from "../world";
import { assess } from "./callup";
import { breakAfter } from "./camp";
import { readyForCallUp } from "./fixture";
import { getTeam, nationOf, NATIONS } from "./nations";
import { nationalSeasonFor } from "./save";
import { ALL_NATIONAL_SCENES, NATIONAL_SCENES } from "./scenes";
import { FINALS, groupTable, nationalSeason, playsIn, WINDOWS } from "./season";
import { groupPlace, nationalView } from "./view";

const failed = (save: Save) =>
  assess(save)
    .criteria.filter((criterion) => !criterion.ok)
    .map((criterion) => criterion.id);

/** Plays on for as long as the player is away, checking that every step can be saved. */
function playBreak(save: Save, optionIndex = 0): { save: Save; matches: number } {
  let matches = 0;
  for (let guard = 0; save.national.camp && guard < 400; guard++) {
    expect(saveSchema.safeParse(save).success).toBe(true);
    if (save.phase === "scene") {
      save = submitChoice(save, currentScene(save)!.event.options[optionIndex]!.id);
    } else if (save.phase === "result") save = nextWeek(save);
    else {
      const view = matchView(save)!;
      if (!view.state.kickedOff) save = submitKickOff(save);
      else if (view.moment) save = submitMoment(save, view.moment.moment.options[optionIndex]!.id);
      else {
        save = submitFullTime(save);
        matches += 1;
      }
    }
  }
  return { save, matches };
}

describe("national teams", () => {
  it("exist for every nationality a player can have", () => {
    for (const nationality of NATIONALITIES) {
      expect(nationOf(nationality).name).toBe(nationality);
    }
    expect(new Set(NATIONS.map((nation) => nation.id)).size).toBe(NATIONS.length);
    expect(getTeam(CLUBS[0]!.id).name).toBe(CLUBS[0]!.name);
  });
});

describe("an international season", () => {
  const years = [2026, 2027, 2028, 2029];
  const all = NATIONS.flatMap((nation) =>
    years.map((startYear) => ({
      nation,
      startYear,
      season: nationalSeason({ seed: 7, nationId: nation.id, startYear }),
    })),
  );

  it("always has six group games and two in March, one at a time", () => {
    for (const { nation, season } of all) {
      const mine = season.fixtures.filter((fixture) => playsIn(fixture, nation.id));
      const steps = mine.map((fixture) => fixture.week);
      expect(steps.slice(0, 8), nation.name).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(steps).toEqual(steps.map((_, i) => i + 1));
      const home = mine.slice(0, 6).map((fixture) => fixture.home === nation.id);
      expect(home).toEqual([true, false, true, false, true, false]);
      expect(new Set(season.group).size).toBe(4);
      expect(
        season.fixtures.every((f) => season.results[f.id] && season.names[f.competition]),
      ).toBe(true);
      for (const row of groupTable(season, 6)) expect(row.played).toBe(6);
    }
  });

  it("has a tournament every other summer, only for those who qualify", () => {
    for (const { nation, startYear, season } of all) {
      const finals = season.fixtures.filter((fixture) => fixture.competition === FINALS);
      expect(season.tournament, nation.name).toBe(startYear % 2 === 1);
      expect(finals.length > 0, nation.name).toBe(season.qualified);
      if (season.qualified) expect(finals.length).toBeGreaterThanOrEqual(3);
      expect(finals.length).toBeLessThanOrEqual(6);
      if (startYear === 2027) expect(season.names[FINALS]).not.toBe("World Finals");
      if (startYear === 2029) expect(season.names[FINALS]).toBe("World Finals");
    }
    const share = all.filter(({ season }) => season.qualified).length / (all.length / 2);
    expect(share).toBeGreaterThan(0.35);
    expect(share).toBeLessThan(0.75);
  });

  it("is better for better nations", () => {
    const qualify = (id: string) =>
      Array.from({ length: 60 }, (_, seed) =>
        nationalSeason({ seed, nationId: id, startYear: 2027 }),
      ).filter((season) => season.qualified).length;
    expect(qualify("nation-spain")).toBeGreaterThan(qualify("nation-ireland") + 10);
  });

  it("stays the same, and follows the matches the player decided", () => {
    const setup = { seed: 9, nationId: "nation-portugal", startYear: 2027 };
    const season = nationalSeason(setup);
    expect(nationalSeason(setup)).toEqual(season);
    const lost = Object.fromEntries(
      season.fixtures
        .filter((fixture) => fixture.week <= 6 && playsIn(fixture, setup.nationId))
        .map((fixture) => [
          fixture.id,
          fixture.home === setup.nationId ? { home: 0, away: 3 } : { home: 3, away: 0 },
        ]),
    );
    const bad = nationalSeason(setup, lost);
    expect(groupTable(bad, 6).at(-1)?.clubId).toBe(setup.nationId);
    expect(bad.qualified).toBe(false);
  });
});

describe("the call-up", () => {
  it("goes to a good player who plays every week for a top club", () => {
    expect(failed(readyForCallUp())).toEqual([]);
    expect(assess(readyForCallUp()).called).toBe(true);
  });

  it("asks for minutes, form, level and health", () => {
    const save = readyForCallUp();
    const change = (edit: (draft: Save) => void) => {
      const draft = structuredClone(save);
      edit(draft);
      return failed(draft);
    };
    expect(change((s) => (s.stats.minutes = 60))).toContain("minutes");
    expect(change((s) => (s.stats.ratingTotal = s.stats.rated * 6))).toContain("form");
    expect(change((s) => (s.player.attributes.pace = s.player.attributes.vision = 1))).toContain(
      "level",
    );
    expect(change((s) => (s.injuredUntil = 12))).toEqual(["fit"]);
  });

  it("never looks at a second-division club that does not win, whatever the country", () => {
    let checked = 0;
    for (const club of CLUBS.filter((entry) => entry.division === 2)) {
      for (const nationality of ["Portugal", "Spain", "Cape Verde", "Mozambique"]) {
        const save = readyForCallUp(3, { nationality, week: BREAKS.november, clubId: club.id });
        // Even a star with a long history.
        save.stats.ratingTotal = save.stats.rated * 9;
        save.national.caps = 50;
        const row = leagueTable(save).rows.find((entry) => entry.isYou)!;
        if (row.won / row.played >= 0.4) continue;
        checked += 1;
        expect(assess(save).called, `${club.name}, ${nationality}`).toBe(false);
      }
    }
    expect(checked).toBeGreaterThan(40);
  });

  it("does not look at second divisions at all for a big nation's newcomers", () => {
    for (const club of CLUBS.filter((entry) => entry.division === 2)) {
      const save = readyForCallUp(4, {
        nationality: "Portugal",
        week: BREAKS.november,
        clubId: club.id,
      });
      save.stats.ratingTotal = save.stats.rated * 9;
      expect(failed(save), club.name).toContain("club");
    }
  });

  it("takes the best a small country has, by quality or by form", () => {
    const at = (nationality: string, value: number, average: number) => {
      // A second-division club that wins.
      const club = CLUBS.filter((entry) => entry.division === 2).find((entry) => {
        const { rows } = leagueTable(
          readyForCallUp(3, { week: BREAKS.november, clubId: entry.id }),
        );
        return rows[0]?.clubId === entry.id && rows[0].won / rows[0].played >= 0.5;
      })!;
      const save = readyForCallUp(3, { nationality, week: BREAKS.november, clubId: club.id });
      for (const attribute of ATTRIBUTES) save.player.attributes[attribute] = value;
      save.stats.ratingTotal = save.stats.rated * average;
      return failed(save);
    };
    expect(at("Cape Verde", 16, 6.7)).toEqual([]);
    expect(at("Portugal", 16, 6.7)).toEqual(["club"]);
    // Not quite good enough, until the form is right.
    const modest = [6, 7, 8, 9, 10, 11, 12].find(
      (value) =>
        at("Cape Verde", value, 6.7).includes("level") && !at("Cape Verde", value, 7.6).length,
    );
    expect(modest).toBeDefined();
  });

  it("trusts an established international for longer", () => {
    const save = readyForCallUp();
    save.stats.minutes = 90 * 3;
    for (const attribute of ["pace", "strength", "technique"] as const) {
      save.player.attributes[attribute] = 14;
    }
    expect(failed(save)).toContain("minutes");
    save.national.caps = 30;
    expect(failed(save)).not.toContain("minutes");
  });

  it("remembers last season in the autumn", () => {
    const save = readyForCallUp();
    save.season = 1;
    save.stats = { ...save.stats, appearances: 3, rated: 3, ratingTotal: 3 * 6.5 };
    const past = (average: number) => {
      save.history = [
        {
          season: "2025/26",
          clubId: save.clubId,
          division: 1,
          position: 1,
          appearances: 25,
          goals: 0,
          assists: 0,
          average,
        },
      ];
      return failed(save);
    };
    expect(past(7.6)).not.toContain("form");
    expect(past(6)).toContain("form");
  });
});

describe("away with the national team", () => {
  it("plays every match of the break before the club season goes on", () => {
    const start = readyForCallUp();
    const called = nextWeek(start);
    expect(currentScene(called)?.event.id).toBe("nt-first-call");
    expect(called.week).toBe(BREAKS.autumn);
    const { save, matches } = playBreak(called);
    expect(matches).toBe(4);
    expect(save.national.played).toBe(4);
    expect(save.week).toBe(BREAKS.autumn + 1);
    expect(save.phase).toBe("training");
    // Caps are not club appearances.
    expect(save.stats).toEqual(start.stats);
    expect(Object.keys(save.national.overrides)).toHaveLength(save.national.caps);
    expect(save.overrides).toEqual({});
    // It does not come round twice.
    expect(breakAfter({ ...save, week: BREAKS.autumn })).toBeNull();
  });

  it("gives the same story again after a reload", () => {
    const called = nextWeek(readyForCallUp(6));
    const again = saveSchema.parse(JSON.parse(JSON.stringify(called)));
    expect(playBreak(again).save).toEqual(playBreak(called).save);
  });

  it("celebrates the first cap, and goes home with the shirt", () => {
    for (let seed = 1; seed < 20; seed++) {
      const { save } = playBreak(nextWeek(readyForCallUp(seed)));
      if (save.national.caps === 0) continue;
      const said = JSON.stringify(save.feed);
      expect(said.split("first cap for")).toHaveLength(2);
      const home = submitTraining(save, { focus: "rest", intensity: "balanced" });
      expect(currentScene(home)?.event.id).toBe("nt-first-cap-home");
      return;
    }
    throw new Error("Nobody made a debut");
  });

  it("keeps its later stories for those who have been there for years", () => {
    const opened = (caps: number) =>
      Array.from({ length: 60 }, (_, seed) => {
        const save = readyForCallUp(seed + 1);
        save.national.caps = caps;
        save.everSeen.push("nt-first-call");
        const called = nextWeek(save);
        return called.national.camp ? (currentScene(called)?.event.id ?? "none") : null;
      }).filter((id) => id !== null);
    const needs = (id: string) => getEvent(id)?.requires?.minCaps ?? 0;
    const early = opened(5);
    expect(early.every((id) => needs(id) <= 5)).toBe(true);
    // Not every break begins with something to answer.
    expect(early).toContain("none");
    expect(new Set(early).size).toBeGreaterThan(3);
    expect(opened(110).some((id) => needs(id) >= 34)).toBe(true);
  });

  it("keeps the people of the country apart from those of the club", () => {
    let save = nextWeek(readyForCallUp());
    save = submitChoice(save, currentScene(save)!.event.options[0]!.id);
    expect(save.phase).toBe("match");
    const club = [holderKey(save, "coach"), holderKey(save, "captain")];
    const { save: after } = playBreak(save);
    const speakers = after.feed.flatMap((item) =>
      item.type === "match" ? item.report.events.flatMap((line) => line.speaker ?? []) : [],
    );
    expect(speakers.some((key) => club.includes(key))).toBe(false);
  });

  it("can go all the way in the summer", () => {
    for (let seed = 1; seed < 80; seed++) {
      const start = readyForCallUp(seed, {
        nationality: "Spain",
        week: 40,
        startYear: 2027,
        position: "ST",
        clubId: [...CLUBS].sort((a, b) => b.rating - a.rating)[0]!.id,
      });
      start.national.caps = 20;
      start.everSeen.push("nt-first-call");
      if (!nationalSeasonFor(start).won.includes(FINALS)) continue;
      const called = nextWeek(start);
      expect(called.scene?.eventId).toBe("nt-finals-call");
      const { save } = playBreak(called);
      expect(save.phase).toBe("done");
      expect(save.national.camp).toBeNull();
      if (!save.trophies.some((trophy) => trophy.name === "European Finals winners")) continue;
      expect(save.player.morale).toBe(100);
      const next = startNextSeason(save, save.clubId);
      expect(next.national).toMatchObject({ played: 0, seasonCaps: 0, overrides: {} });
      expect(next.national.caps).toBe(save.national.caps);
      expect(saveSchema.safeParse(next).success).toBe(true);
      return;
    }
    throw new Error("Nobody won it");
  });

  it("carries on when a saved scene no longer exists", () => {
    const save = nextWeek(readyForCallUp());
    save.scene!.eventId = "nt-gone";
    expect(skipRemovedScene(save).phase).toBe("match");
  });
});

describe("staying at home", () => {
  it("passes without a word for a player nobody is thinking of", () => {
    const save = readyForCallUp(5, { clubId: "torrense-sc" });
    const next = nextWeek(save);
    expect(next.week).toBe(BREAKS.autumn + 1);
    expect(next.national.played).toBe(4);
    expect(JSON.stringify(next.feed)).not.toContain("name their squad");
  });

  it("says why to someone who was close, and that they are being watched", () => {
    const save = readyForCallUp();
    save.injuredUntil = BREAKS.autumn + 1;
    const next = nextWeek(save);
    expect(JSON.stringify(next.feed)).toContain("You are not in it: you are injured.");
    expect(next.scheduled.map((entry) => entry.eventId)).toEqual(["nt-watched"]);
  });

  it("rings someone who has lost their place", () => {
    const save = readyForCallUp();
    save.national = { ...save.national, caps: 4, inSquad: true };
    save.stats.ratingTotal = save.stats.rated * 5;
    const next = nextWeek(save);
    expect(next.scheduled.map((entry) => entry.eventId)).toEqual(["nt-left-out"]);
    expect(next.national.inSquad).toBe(false);
  });
});

describe("national scenes", () => {
  it("offer one choice of each risk, aimed at someone in them", () => {
    const ids = ALL_NATIONAL_SCENES.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const event of ALL_NATIONAL_SCENES) {
      expect(getEvent(event.id)).toBe(event);
      expect(event.options.map((option) => option.risk)).toEqual(["safe", "balanced", "risky"]);
      for (const option of event.options) expect(event.roles, event.id).toContain(option.role);
    }
    expect(NATIONAL_SCENES.during.length).toBeGreaterThan(2);
  });
});

describe("what the screen shows", () => {
  it("explains the call-up and follows the group", () => {
    const start = readyForCallUp(5, { startYear: 2027 });
    const before = nationalView(start);
    expect(before.criteria).toHaveLength(6);
    expect(before.matches).toEqual([]);
    expect(before.group.status).toBe("playing");
    expect(before.next).toBe("The next squad is about to be named.");
    expect(groupPlace(start, before.nation.id)).toBe("");
    const { save } = playBreak(nextWeek(start));
    const after = nationalView(save);
    expect(after.matches).toHaveLength(4);
    expect(after.group.rows).toHaveLength(4);
    expect(after.next).toBe("The next squad is named after week 13.");
    expect(groupPlace(save, after.nation.id)).toMatch(/^[1-4] of 4/);
    const done = { ...save, national: { ...save.national, played: WINDOWS[2].to } };
    expect(nationalView(done).group.status).toMatch(/qualified|out/);
  });

  it("loads careers saved before there were national teams", () => {
    const old: Partial<Save> = readyForCallUp();
    delete old.national;
    const loaded = saveSchema.parse(old);
    expect(loaded.national).toMatchObject({ caps: 0, camp: null });
    expect(nextWeek(loaded).national.camp).toBe("autumn");
  });
});
