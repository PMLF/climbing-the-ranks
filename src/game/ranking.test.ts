import { describe, expect, it } from "vitest";
import { getEvent } from "./events";
import { afterGala, GALA_WEEK, inviteToGala, nameWinner } from "./gala";
import { ALL_GALA_SCENES, GALA_SCENES } from "./galaScenes";
import { newGame, retire, startNextSeason } from "./game";
import { choices, playSeason, startClub, step } from "./playthrough";
import { ATTRIBUTES } from "./player";
import {
  RANKED,
  rankSeason,
  SHORTLIST,
  starsOf,
  STEPS,
  takeSteps,
  topScorer,
  WORLD_PLAYER,
  worldRanking,
} from "./ranking";
import { transferOffers } from "./season";
import { seasonFor } from "./seasonData";
import { parseSave, type Save } from "./state";
import { moveClub, towards } from "./story";
import { CLUBS, getClub, initialClubStates, isAbroad } from "./world";

const states = initialClubStates();
const fresh = () => newGame(choices("ST"), startClub, 11);
const finished = playSeason(fresh());

/** The same finished season, with a player at the level given. */
function as(attributes: number, average: number, clubId = startClub): Save {
  const save = structuredClone(finished);
  save.clubId = clubId;
  for (const name of ATTRIBUTES) save.player.attributes[name] = attributes;
  save.stats = { ...save.stats, appearances: 45, rated: 45, ratingTotal: 45 * average };
  return save;
}
const biggest = [...CLUBS].sort((a, b) => b.rating - a.rating)[0]!.id;
const rank = (save: Save) => worldRanking(save, seasonFor(save, 40));

describe("the best players in the world", () => {
  it("are the same for the same career and differ between careers", () => {
    expect(starsOf(1, 2026, states)).toEqual(starsOf(1, 2026, states));
    expect(starsOf(1, 2026, states)).not.toEqual(starsOf(2, 2026, states));
  });

  it("grow a year older each season and make way for new ones", () => {
    const now = starsOf(5, 2026, states);
    const next = starsOf(5, 2027, states);
    const stayed = now.filter((star) => next.some((other) => other.id === star.id));
    expect(stayed.length).toBeLessThan(now.length);
    expect(stayed.length).toBeGreaterThan(now.length * 0.8);
    for (const star of stayed) {
      expect(next.find((other) => other.id === star.id)).toMatchObject({
        name: star.name,
        age: star.age + 1,
      });
    }
  });

  it("play in first divisions", () => {
    for (const star of starsOf(3, 2030, states)) {
      if (isAbroad(getClub(star.clubId))) continue;
      expect(states[star.clubId]?.division ?? getClub(star.clubId).division).toBe(1);
    }
  });
});

describe("the player's place among them", () => {
  it("is nowhere for a beginner and first for the best player at the biggest club", () => {
    expect(rank(finished).place).toBeGreaterThan(RANKED);
    const best = rank(as(20, 8.6, biggest));
    expect(best.place).toBe(1);
    expect(best.top[0]).toMatchObject({ isYou: true, clubId: biggest });
  });

  it("falls with a poor season, a small club and few matches", () => {
    const good = rank(as(17, 7.6, biggest)).place;
    expect(rank(as(17, 6, biggest)).place).toBeGreaterThan(good);
    expect(rank(as(17, 7.6, startClub)).place).toBeGreaterThan(good);
    const hurt = as(17, 7.6, biggest);
    hurt.stats.appearances = 8;
    expect(rank(hurt).place).toBeGreaterThan(good);
  });
});

describe("the award", () => {
  const shortlisted = (place: number): Save => {
    const save = as(20, 8.6, biggest);
    rankSeason(save, seasonFor(save, 40));
    save.world.last!.place = place;
    if (place > 1) save.world.last!.top = rank(as(8, 6)).top;
    return save;
  };

  it("keeps the place secret until the gala, then gives the trophy to the winner", () => {
    const save = shortlisted(1);
    expect(save.world).toMatchObject({ last: { open: true } });
    expect(save.world.best).toBeGreaterThan(SHORTLIST);
    expect(save.trophies.some((trophy) => trophy.name === WORLD_PLAYER)).toBe(false);
    save.week = GALA_WEEK;
    afterGala(save, GALA_SCENES.first.id);
    expect(save.world).toMatchObject({ best: 1, last: { open: false } });
    expect(save.trophies.filter((trophy) => trophy.name === WORLD_PLAYER)).toHaveLength(1);
    expect(save.world.steps).toContain("best");
    expect(save.scheduled.at(-1)).toMatchObject({
      eventId: GALA_SCENES.best.id,
      week: GALA_WEEK + 1,
    });
    nameWinner(save);
    expect(save.trophies.filter((trophy) => trophy.name === WORLD_PLAYER)).toHaveLength(1);
    expect(parseSave(JSON.parse(JSON.stringify(save)))).not.toBeNull();
  });

  it("gives nothing to those who come second or lower, and names who won", () => {
    const save = shortlisted(2);
    afterGala(save, GALA_SCENES.first.id);
    expect(save.trophies.some((trophy) => trophy.name === WORLD_PLAYER)).toBe(false);
    expect(save.world.steps).toContain("podium");
    expect(save.world.steps).not.toContain("best");
    expect(JSON.stringify(save.feed.at(-1))).toContain(save.world.last!.top[0]!.name);
  });

  it("is only decided by a gala scene", () => {
    const save = shortlisted(1);
    afterGala(save, "nt-first-call");
    expect(save.world.last!.open).toBe(true);
  });

  it("invites only the shortlist", () => {
    const listed = shortlisted(SHORTLIST);
    inviteToGala(listed);
    expect(listed.scheduled.at(-1)).toMatchObject({
      eventId: GALA_SCENES.first.id,
      week: GALA_WEEK,
    });
    const before = finished.scheduled.length;
    const other = structuredClone(finished);
    inviteToGala(other);
    expect(other.scheduled).toHaveLength(before);
  });

  it("comes up in the autumn of the next season", () => {
    const save = shortlisted(1);
    save.offers = [];
    save.clubId = startClub;
    let current = startNextSeason(save, startClub);
    const seen: number[] = [];
    for (let guard = 0; current.week <= GALA_WEEK + 3 && guard < 300; guard++) {
      if (current.scene?.eventId === GALA_SCENES.first.id) seen.push(current.week);
      current = step(current);
    }
    expect(new Set(seen).size).toBe(1);
    expect(seen[0]).toBeGreaterThanOrEqual(GALA_WEEK);
    expect(current.trophies.some((trophy) => trophy.name === WORLD_PLAYER)).toBe(true);
  });

  it("is not lost when the player retires first", () => {
    const save = shortlisted(1);
    save.player.age = 36;
    const over = retire(save);
    expect(over.trophies.some((trophy) => trophy.name === WORLD_PLAYER)).toBe(true);
  });

  it("has scenes the game can find, with something to lose and win in each", () => {
    for (const scene of ALL_GALA_SCENES) {
      expect(getEvent(scene.id)).toBe(scene);
      expect(scene.options.map((option) => option.risk)).toEqual(["safe", "balanced", "risky"]);
    }
  });
});

describe("the way to the top", () => {
  it("starts with nothing done and notes each step once", () => {
    const save = fresh();
    takeSteps(save);
    expect(save.world.steps).toEqual([]);
    save.stats.appearances = 20;
    save.national.caps = 1;
    save.overrides["champions-r1-0"] = { home: 1, away: 0 };
    save.trophies.push({ season: "2026/27", name: "Champions Cup winners", kind: "team" });
    takeSteps(save);
    takeSteps(save);
    expect(save.world.steps).toEqual(["regular", "cap", "europe", "title"]);
    const known = STEPS.map((entry) => entry.id as string);
    expect(save.world.steps.every((entry) => known.includes(entry))).toBe(true);
  });

  it("counts what careers from before it already did", () => {
    const old = structuredClone(finished) as Partial<Save>;
    delete old.world;
    const save = parseSave(JSON.parse(JSON.stringify(old)))!;
    expect(save.world).toEqual({ steps: [], best: null, last: null });
    save.history[0] = { ...save.history[0]!, appearances: 30, division: 1 };
    save.stats.appearances = 0;
    takeSteps(save);
    expect(save.world.steps).toEqual(expect.arrayContaining(["regular", "first-division"]));
  });
});

describe("the Golden Boot", () => {
  it("compares the player with the other clubs' scorers", () => {
    const season = seasonFor(finished, 40);
    const league = Object.keys(season.tables).find(
      (id) => id.startsWith("ENG-1") && season.tables[id]!.clubs.length === 20,
    )!;
    const best = topScorer(finished, season, league);
    expect(best).toBeGreaterThan(12);
    expect(best).toBeLessThan(45);
  });

  it("starts again when the player moves to another league", () => {
    const save = structuredClone(finished);
    const abroad = CLUBS.find((club) => club.country === "ENG" && club.division === 1)!;
    moveClub(save, abroad.id);
    expect(save.stats.leagueGoals).toBe(0);
    expect(save.stats.goals).toBe(finished.stats.goals);
  });

  it("counts league goals only", () => {
    expect(finished.stats.leagueGoals).toBeGreaterThan(0);
    expect(finished.stats.leagueGoals).toBeLessThanOrEqual(finished.stats.goals);
  });
});

describe("what it takes", () => {
  it("brings offers from the biggest clubs to an outstanding player at a small one", () => {
    const offers = Array.from({ length: 20 }, (_, seed) =>
      transferOffers(
        seed,
        startClub,
        states,
        {
          overall: 88,
          averageRating: 8.3,
          appearances: 45,
          reputation: 100,
          age: 24,
        },
        { free: false, stranded: false },
      ),
    ).flat();
    expect(offers).toHaveLength(60);
    expect(Math.min(...offers.map((id) => getClub(id).rating))).toBeGreaterThan(70);
  });

  it("makes the last stretch before a limit the hardest", () => {
    expect(towards(50, 10, 0, 100)).toBe(60);
    expect(towards(85, 10, 0, 100)).toBe(90);
    expect(towards(100, 10, 0, 100)).toBe(100);
    expect(towards(10, -9, 0, 100)).toBe(7);
  });
});
