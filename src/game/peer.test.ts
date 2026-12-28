import { describe, expect, it } from "vitest";
import { PEER_GOALS } from "./commentary";
import { SEASON_WEEKS } from "./calendar";
import { currentScene, newGame, startNextSeason, submitTraining } from "./game";
import {
  ensurePeer,
  facedPeer,
  isPeerGoal,
  makeRoom,
  meetPeer,
  noteDuel,
  PEER_KEY,
  peerClub,
  peerNumbers,
  peerSummer,
} from "./peer";
import { overallRating } from "./player";
import { choices, playSeason, startClub } from "./playthrough";
import { topScorer } from "./ranking";
import { seasonFor } from "./seasonData";
import { parseSave, saveSchema, type Save } from "./state";
import { getEvent } from "./events";
import { PEER } from "./stories/peer";
import { eligibleEvents } from "./story";
import { clubIn, divisionId } from "./world";

/** A career in which the two have come across each other. */
function known(seed = 1, position: Parameters<typeof choices>[0] = "ST"): Save {
  const save = newGame(choices(position), startClub, seed);
  Object.assign(save, { preseason: null, scene: null, phase: "training", week: 10 });
  ensurePeer(save);
  save.people[PEER_KEY] = meetPeer(save);
  return save;
}

const wayBeyond = (save: Save, by: number) => {
  save.peer!.level = overallRating(save.player) + by;
};

describe("the career rival", () => {
  it("begins in the same league, at another club, at the player's age and level", () => {
    for (let seed = 1; seed < 20; seed++) {
      const save = known(seed);
      const [his, yours] = [peerClub(save.peer!), save.clubId].map((id) =>
        clubIn(save.clubStates, id),
      );
      expect(his!.id).not.toBe(yours!.id);
      expect([his!.country, his!.division]).toEqual([yours!.country, yours!.division]);
      expect(save.people[PEER_KEY]!.age).toBe(save.player.age);
      expect(Math.abs(save.peer!.level - overallRating(save.player))).toBeLessThanOrEqual(3);
    }
  });

  it("is a striker for whoever keeps goals out, and plays in the player's place otherwise", () => {
    expect(known(1, "GK").peer!.position).toBe("ST");
    expect(known(1, "CB").peer!.position).toBe("ST");
    expect(known(1, "LW").peer!.position).toBe("LW");
  });

  it("is somebody else in another career", () => {
    const names = [1, 2, 3, 4, 5, 6].map((seed) => known(seed).people[PEER_KEY]!.name);
    expect(new Set(names).size).toBeGreaterThan(3);
  });

  it("comes into the story in the first weeks, once", () => {
    let save = known();
    delete save.people[PEER_KEY];
    save.week = 6;
    save = submitTraining(save, { intensity: "balanced" });
    expect(currentScene(save)?.event.requires?.peer).toBe("new");
    expect(save.people[PEER_KEY]?.clubId).toBe(peerClub(save.peer!));
    save.scene = null;
    expect(eligibleEvents(save).filter(({ requires }) => requires?.peer === "new")).toEqual([]);
  });

  it("joins a career that was begun before there was one", () => {
    const old = JSON.parse(JSON.stringify(known())) as Record<string, unknown>;
    delete old.peer;
    delete (old.people as Record<string, unknown>)[PEER_KEY];
    const save = parseSave(old)!;
    expect(save.peer).toBeNull();
    const next = submitTraining({ ...save, season: 4 }, { intensity: "balanced" });
    expect(next.peer).not.toBeNull();
    expect(saveSchema.safeParse(next).success).toBe(true);
  });
});

describe("his numbers", () => {
  it("never have more goals than his club scored, and only grow", () => {
    const save = known();
    const club = peerClub(save.peer!);
    const season = seasonFor(save, SEASON_WEEKS);
    const scored = season.fixtures.reduce((sum, { id, home, away }) => {
      const result = season.results[id];
      if (!result) return sum;
      return sum + (home === club ? result.home : away === club ? result.away : 0);
    }, 0);
    const half = peerNumbers(save, 20);
    const all = peerNumbers(save, SEASON_WEEKS);
    expect(all.goals).toBeGreaterThan(0);
    expect(all.goals).toBeLessThan(scored);
    expect(half.goals).toBeLessThanOrEqual(all.goals);
    expect(half.appearances).toBeLessThan(all.appearances);
  });

  it("count for the Golden Boot of his league", () => {
    const save = known();
    save.peer!.level = 94;
    const { country, division } = clubIn(save.clubStates, peerClub(save.peer!));
    const league = divisionId(country, division);
    const { goals } = peerNumbers(save, SEASON_WEEKS, league);
    expect(goals).toBeGreaterThan(10);
    expect(topScorer(save, seasonFor(save, SEASON_WEEKS), league)).toBeGreaterThanOrEqual(goals);
  });

  it("have no goals in matches that he does not play in", () => {
    const save = known();
    const club = peerClub(save.peer!);
    const matches = seasonFor(save, SEASON_WEEKS).fixtures.filter(
      ({ home, away }) => home === club || away === club,
    );
    const out = matches.filter((fixture) => !facedPeer(save, fixture));
    expect(out.length).toBeGreaterThan(0);
    for (const { id } of out) {
      expect([0, 1, 2, 3, 4].some((goal) => isPeerGoal(save, id, club, goal))).toBe(false);
    }
  });
});

describe("his career", () => {
  it("is never at the player's club, whoever moves", () => {
    for (let seed = 1; seed < 15; seed++) {
      const save = known(seed);
      const there = peerClub(save.peer!);
      makeRoom(save, there);
      expect(peerClub(save.peer!)).not.toBe(there);
      save.season = 1;
      const next = peerClub(save.peer!);
      peerSummer(save, next);
      expect(peerClub(save.peer!)).not.toBe(next);
      expect(save.people[PEER_KEY]!.clubId).toBe(peerClub(save.peer!));
    }
  });

  it("goes up and down, without getting out of sight", () => {
    const gaps = Array.from({ length: 12 }, (_, seed) => {
      const save = known(seed + 1);
      return Array.from({ length: 12 }, (_, year) => {
        save.season = year + 1;
        peerSummer(save, save.clubId);
        return save.peer!.level - overallRating(save.player);
      });
    }).flat();
    expect(Math.max(...gaps)).toBeGreaterThan(5);
    expect(Math.min(...gaps)).toBeLessThan(-5);
    expect(gaps.every((gap) => Math.abs(gap) < 25)).toBe(true);
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    expect(Math.abs(mean)).toBeLessThan(3);
  });

  it("has a line for every season, and carries on into the next", () => {
    const done = playSeason(newGame(choices(), startClub, 3));
    expect(done.peer!.years).toHaveLength(1);
    expect(done.peer!.years[0]!.season).toBe(done.history[0]!.season);
    const next = startNextSeason(done, done.clubId);
    expect(next.peer!.years).toHaveLength(1);
    expect(next.people[PEER_KEY]!.age).toBe(next.player.age);
    expect(saveSchema.safeParse(next).success).toBe(true);
  });

  it("ends one day, and then he is in nobody's team", () => {
    const save = known();
    save.people[PEER_KEY]!.age = 38;
    peerSummer(save, save.clubId);
    expect(save.people[PEER_KEY]!.status).toBe("retired");
    expect(peerNumbers(save, SEASON_WEEKS)).toEqual({ appearances: 0, goals: 0 });
    const ids = eligibleEvents(save).flatMap(({ requires }) => requires?.peer ?? []);
    expect(new Set(ids)).toEqual(new Set(["retired"]));
  });
});

describe("the scenes about him", () => {
  const eligible = (save: Save) =>
    new Set(eligibleEvents(save).flatMap(({ requires }) => requires?.peer ?? []));

  it("follow what happened in the last match against him", () => {
    const save = known();
    save.player.age = 25;
    noteDuel(save, "lost");
    save.week += 1;
    expect(eligible(save)).toContain("lost");
    expect(eligible(save)).not.toContain("won");
    save.week += 1;
    expect(eligible(save)).not.toContain("lost");
    expect(save.peer!.duels).toEqual({ won: 0, drawn: 0, lost: 1 });
  });

  it("know who is far above whom", () => {
    const save = known();
    save.player.age = 25;
    const his = peerClub(save.peer!);
    save.clubStates[his]!.rating = 80;
    wayBeyond(save, 5);
    expect(eligible(save)).toContain("above");
    save.clubStates[his]!.rating = 40;
    expect(eligible(save)).toContain("below");
    expect(eligible(save)).not.toContain("above");
  });

  it("come up in a week when he is in the other team, and the match knows him", () => {
    const save = known();
    const against = seasonFor(save, 1).fixtures.find(
      ({ home, away }) =>
        [home, away].includes(save.clubId) && [home, away].includes(peerClub(save.peer!)),
    )!;
    save.week = against.week;
    save.peer!.level = 94;
    expect(facedPeer(save, against)?.key).toBe(PEER_KEY);
    expect(eligible(save)).toContain("facing");
  });

  it("leaves room for his name when he scores", () => {
    for (const line of PEER_GOALS) {
      expect(line).toContain("{name}");
      expect(line.length).toBeLessThanOrEqual(26);
    }
  });

  it("are all about him, and each needs something", () => {
    expect(PEER.length).toBeGreaterThanOrEqual(16);
    for (const { id, roles, requires, share } of PEER) {
      expect(roles[0], id).toBe("peer");
      expect(requires?.peer, id).toBeDefined();
      expect(share, id).toBeGreaterThan(0);
      expect(getEvent(id), id).toBeDefined();
    }
  });
});
