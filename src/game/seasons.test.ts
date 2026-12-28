import { FIRST_DATES } from "./dates";
import { describe, expect, it } from "vitest";
import { getEvent, isCommon } from "./events";
import { canRetire, mustRetire, newGame, retire, startNextSeason } from "./game";
import { choices, playSeason, startClub, step } from "./playthrough";
import { clubFixtures, seasonFor } from "./seasonData";
import { saveSchema, type Save } from "./state";
import { competitionRuns, seasonSummary } from "./views";
import { MAX_IMPORT_BYTES, exportSave } from "./storage";
import { leagueClubs } from "./world";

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
    expect(startNextSeason(first, "man-ufc").season).toBe(first.offers.includes("man-ufc") ? 1 : 0);
    const offer = first.offers[0];
    if (offer) {
      const moved = startNextSeason(first, offer);
      expect(moved.clubId).toBe(offer);
      expect(moved.clubs.length).toBe(first.clubs.length + 1);
    }
  });

  it("goes on until the player retires, and tells what is not ordinary only once", () => {
    let save = newGame(choices("CM"), startClub, 6);
    const told = new Map<string, number>();
    /** The season each way of telling a reunion last came up in. */
    const reunited = new Map<string, number>();
    let messages = 0;
    const play = () => {
      for (let guard = 0; save.phase !== "done" && guard < 900; guard++) {
        const before = save.scene;
        const { heard } = save;
        save = step(save);
        for (const [line, season] of Object.entries(save.heard)) {
          if (heard[line] === undefined) messages++;
          else if (heard[line] !== season) expect(season - heard[line]).toBeGreaterThanOrEqual(8);
        }
        const id = save.scene?.eventId;
        if (id && id !== before?.eventId) told.set(id, (told.get(id) ?? 0) + 1);
        if (id?.startsWith("reunion:") && id !== before?.eventId) {
          const [, tone, , words] = id.split(":");
          const last = reunited.get(`${tone}:${words}`) ?? -8;
          expect(save.season - last, id).toBeGreaterThanOrEqual(8);
          reunited.set(`${tone}:${words}`, save.season);
        }
      }
    };
    play();
    let guard = 0;
    while (!mustRetire(save) && guard++ < 30) {
      const before = save.scene;
      save = startNextSeason(save, save.offers[0] ?? save.clubId);
      const id = save.scene?.eventId;
      if (id && save.scene !== before) told.set(id, (told.get(id) ?? 0) + 1);
      play();
    }
    const again = [...told].filter(([id, times]) => {
      // This player changes clubs every summer, so there are always people to part from.
      if (/^(farewell|reunion):/.test(id)) return times > 3;
      // There are only so many first dates, and this one goes on more of them than that.
      if (FIRST_DATES.includes(id)) return times > 2;
      const event = getEvent(id);
      return times > 1 && event && !isCommon(event) && !event.again;
    });
    expect(again).toEqual([]);
    expect(messages).toBeGreaterThan(200);
    expect(told.size).toBeGreaterThan(150);
    expect(Math.max(...told.values())).toBeLessThan(8);
    expect(save.player.age).toBe(39);
    expect(save.history).toHaveLength(23);
    const parsed = saveSchema.safeParse(save);
    expect(parsed.success ? [] : parsed.error.issues.slice(0, 4)).toEqual([]);
    expect(exportSave(save).length).toBeLessThan(MAX_IMPORT_BYTES);
    expect(startNextSeason(save, save.clubId)).toBe(save);
    expect(retire(save).phase).toBe("retired");
  }, 180_000);

  it("only lets a player retire from 32", () => {
    expect(canRetire(career(4))).toBe(false);
  });
});

describe("a club that leaves the leagues", () => {
  it("has to be left for one that is still in them", () => {
    const first = playSeason(newGame(choices("CM"), startClub, 4));
    // The last club of the lowest division goes down, whoever that is.
    const season = seasonFor(first, 40);
    const last = season.fixtures.filter((f) => f.competition === "POR-3-stay-north")[0]!;
    const table = season.tables["POR-3-stay-north"]!.clubs;
    expect(table).toContain(last.home);
    const own = table.find((clubId) => seasonSummary({ ...first, clubId }).outside)!;
    const save: Save = { ...first, clubId: own, offers: [startClub] };
    expect(startNextSeason(save, own)).toBe(save);
    const next = startNextSeason(save, startClub);
    expect(next.clubId).toBe(startClub);
    expect(leagueClubs(next.clubStates).some((club) => club.id === own)).toBe(false);
  });
});

describe("a week with two matches", () => {
  it("is played one match at a time, and both count", () => {
    let save = newGame(choices("CM"), "sport-lisbonera", 4);
    let between = 0;
    for (let guard = 0; save.week < 12 && guard < 300; guard++) {
      save = step(save);
      if (save.weekMatches.length > 0) {
        between += 1;
        expect(save.phase).toBe("match");
        expect(saveSchema.safeParse(save).success).toBe(true);
      }
      if (save.phase !== "result") continue;
      const ids = clubFixtures(save, save.week).fixtures.map((fixture) => fixture.id);
      expect(save.lastResult!.matches).toHaveLength(ids.length);
      const { results } = seasonFor(save, save.week);
      save.lastResult!.matches.forEach((report, i) => {
        const { home, away } = results[ids[i]!]!;
        expect(report.score).toContain(`${home}–${away}`);
      });
    }
    expect(between).toBeGreaterThan(3);
  });
});
