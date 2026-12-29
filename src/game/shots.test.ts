import { describe, expect, it } from "vitest";
import { stretchTime } from "./pitch/dive";
import {
  newGame,
  submitAerial,
  submitMeeting,
  submitOpen,
  submitSave,
  submitShot,
  submitTackle,
} from "./game";
import {
  kickOff,
  matchScore,
  layOffFor,
  matchView,
  playMoment,
  openSetup,
  meetingFor,
  aerialFor,
  cornerSetup,
  stopFor,
  facedShot,
  prepareMatch,
  shotChance,
  tackleChance,
} from "./matchplay";
import { isWhole, MOMENTS } from "./moments";
import { chances, type Aim } from "./pitch/aim";
import { meets, type Decision } from "./pitch/open";
import { spotOf } from "./pitch/runners";
import type { Risk } from "./dice";
import { FREE, meetsCorner, TIGHT } from "./pitch/corner";
import { bestStop } from "./pitch/stop";
import { cornerSkill, stopAt, tackleWindow, withOthers, withRebound } from "./shots";
import { takeChance, type Loose } from "./pitch/rebound";
import { slowed } from "./pitch/slowed";
import { submitCorner, submitLayOff, submitStop } from "./game";
import { BEST } from "./pitch/header";
import { wayOfMeeting } from "./pitch/meeting";
import { decideTackle, type TackleStyle } from "./pitch/tackle";
import { emptyPoints, type Position } from "./player";
import { createRng } from "./rng";
import { nextFixture } from "./seasonData";
import { chanceFor } from "./shots";
import { parseSave, type Save } from "./state";

const EDGE = { right: 0.8, out: 19 };
const CORNER: Aim = { x: 2.7, y: 0.6 };

type Kind = "stop" | "shotFrom" | "tackle" | "facing" | "header" | "finish" | "aerial";
const POSITIONS: Record<Kind, Position> = {
  shotFrom: "ST",
  tackle: "CB",
  facing: "GK",
  header: "ST",
  finish: "CM",
  aerial: "CB",
  stop: "CB",
};

/** A match that has just kicked off. */
function started(seed: number, position: Position): Save {
  const save = newGame(
    {
      firstName: "Test",
      lastName: "Player",
      nationality: "Portugal",
      position,
      backgroundId: "academy",
      strengthId: "silky",
      flawId: "shy",
      points: { ...emptyPoints(), technique: 5 },
    },
    "torrense-sc",
    seed,
  );
  save.week = 3;
  const { fixture, season } = nextFixture(save)!;
  prepareMatch(save, fixture, season, { involvement: "started", enterMinute: 0 });
  kickOff(save);
  return save;
}

/** A match that has run up to a moment of one kind, from the first seed that has one. */
function atChance(
  seed: number,
  kind: Kind = "shotFrom",
  position = POSITIONS[kind],
  /** Of tackles, the ones made this way. */
  style: TackleStyle = "slide",
): { save: Save; optionId: string } {
  const save = started(seed, position);
  for (;;) {
    // Penalties are too rare to wait for one.
    const now = save.match!.timeline[save.match!.cursor];
    if (kind === "shotFrom" && now?.kind === "moment") now.momentId = "penalty";
    const options = matchView(save)?.moment?.moment.options;
    if (!options) return atChance(seed + 100, kind, position, style);
    const found = options.find((option) =>
      kind === "tackle" ? option.tackle === style : option[kind],
    );
    if (found) return { save, optionId: found.id };
    playMoment(save, options[0].id);
  }
}

describe("a free kick in a match", () => {
  const position = "CM";
  const atKick = (seed: number) => {
    const save = started(seed, position);
    const now = save.match!.timeline[save.match!.cursor]!;
    if (now.kind !== "moment") throw new Error(`No moment for ${seed}`);
    now.momentId = "free-kick";
    return save;
  };

  it("is never from the same place twice, and has a wall in front", () => {
    const spots = [1, 2, 3, 4, 5, 6].map((seed) => shotChance(atKick(seed), "over-wall")!);
    expect(new Set(spots.map(({ spot }) => spot.join())).size).toBe(6);
    expect(new Set(spots.map(({ spot }) => Math.sign(spot[0]))).size).toBe(2);
    for (const { wall } of spots) expect(wall!.men.length).toBeGreaterThanOrEqual(3);
    // Looking again, or choosing something else, does not move the ball.
    const save = atKick(1);
    const [low, high] = ["under-wall", "over-wall"].map((id) => shotChance(save, id)!);
    expect([low!.spot, low!.wall]).toEqual([high!.spot, high!.wall]);
  });

  it("tells it when the wall stops the ball", () => {
    for (let seed = 1; seed < 20; seed++) {
      const save = atKick(seed);
      const near = Math.sign(shotChance(save, "over-wall")!.spot[0]);
      const shot = submitShot(save, "over-wall", { first: { x: near * 2.4, y: 0.3 } })!;
      if (shot.made.play.result !== "blocked") continue;
      const line = shot.save.match!.log[save.match!.log.length]!;
      expect(line.text).toMatch(/wall/);
      expect(shot.save.match!.addedAgainst).toBe(save.match!.addedAgainst);
      return;
    }
    throw new Error("It never hit the wall");
  });
});

/** Whether a team-mate put in the ball that came back. */
const again = (loose: Loose | null) => loose?.second?.flight?.result === "goal";

describe("a shot in a match", () => {
  it("is steadier for a better, fresher player, and never certain", () => {
    const goal = (modifier: number) => chances(CORNER, chanceFor(EDGE, modifier)).goal;
    expect(goal(6)).toBeGreaterThan(goal(2));
    expect(goal(2)).toBeGreaterThan(goal(-3));
    expect(goal(-3)).toBeGreaterThan(0.2);
    expect(goal(20)).toBeLessThan(0.75);

    const { save, optionId } = atChance(1);
    const fresh = shotChance(save, optionId)!.unsteady;
    save.player.energy = 10;
    expect(shotChance(save, optionId)!.unsteady).toBeGreaterThan(fresh);
  });

  it("counts: the score, the goals, the rating and the report follow what is shown", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const { save, optionId } = atChance(seed);
      const minute = save.match!.timeline[save.match!.cursor]!.minute;
      const shot = submitShot(save, optionId, { first: CORNER })!;
      const [before, after] = [save.match!, shot.save.match!];
      const { play, loose } = shot.made;
      const scored = play.result === "goal" ? 1 : 0;
      const [mates, pending] = [again(loose) ? 1 : 0, loose !== null && !loose.second];
      seen.add(shot.made.play.result);
      expect(after.goals - before.goals).toBe(scored);
      expect(after.addedFor - before.addedFor).toBe(scored + mates);
      expect(after.addedAgainst).toBe(before.addedAgainst);
      expect(after.ratingDelta > before.ratingDelta).toBe(scored + mates === 1);
      // Kept already, in case the player goes away instead of shooting again.
      if (pending) expect(after.log[before.log.length]!.text).toMatch(/the chance goes/);
      const line = after.log[before.log.length]!;
      expect(line.minute).toBe(minute);
      expect(line.tone === "goal").toBe(scored + mates === 1);
      expect(line.detail).toMatch(/^Aimed low, right corner · (Safe|Balanced|Risky)( · Rebound)?$/);
      expect(after.cursor).toBeGreaterThan(before.cursor);
      expect(matchScore(after).home + matchScore(after).away).toBeGreaterThanOrEqual(scored);
      expect(parseSave(JSON.parse(JSON.stringify(shot.save)))).not.toBeNull();
    }
    expect(seen).toContain("goal");
    expect(seen).toContain("saved");
  });

  it("can be put in at the second go, when the ball comes back", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const { save, optionId } = atChance(seed, "header");
      const first = submitMeeting(save, optionId, { first: CORNER })!;
      const { loose } = first.made;
      if (!loose) continue;
      const tried = { first: CORNER, again: { x: -2.4, y: 0.4 } };
      const { save: after, made } = submitMeeting(save, optionId, tried)!;
      const [was, now] = [save.match!, after.match!];
      const { rebound, second } = made.loose!;
      const scored = second?.flight?.result === "goal" ? 1 : 0;
      const mine = rebound.who === "player" ? scored : 0;
      expect(now.goals - was.goals).toBe(mine);
      // A team-mate who scores from a rebound was not set up by anybody.
      expect(now.assists).toBe(was.assists);
      expect(now.addedFor - was.addedFor).toBe(scored);
      expect(now.addedAgainst).toBe(was.addedAgainst);
      const line = now.log[was.log.length]!;
      expect(line.detail).toMatch(/Rebound$/);
      expect(line.tone === "goal").toBe(scored === 1);
      expect(parseSave(JSON.parse(JSON.stringify(after)))).not.toBeNull();
      seen.add(`${rebound.who} ${scored}`);
    }
    expect([...seen]).toEqual(expect.arrayContaining(["player 1", "marker 0"]));
  });

  it("is the team's goal, and not his, when a team-mate puts in the rebound", () => {
    const first = { result: "lost", rating: 0, text: "Saved.", detail: "Aimed low" } as const;
    let [goals, misses] = [0, 0];
    for (let seed = 1; seed <= 300; seed++) {
      const rng = createRng(seed);
      const { loose } = takeChance({ first: CORNER }, withOthers(chanceFor(EDGE, 0), rng), rng);
      if (loose?.rebound.who !== "mate") continue;
      const after = withRebound(first, loose, rng);
      expect(after.text).toMatch(/^Saved\. .*team-mate/);
      expect(after.result).toBe(again(loose) ? "team goal" : "lost");
      if (again(loose)) goals++;
      else misses++;
    }
    expect(goals).toBeGreaterThan(0);
    expect(misses).toBeGreaterThan(0);
  });

  it("ends the same way every time, so starting again does not help", () => {
    const { save, optionId } = atChance(4);
    const [one, two] = [0, 1].map(() => submitShot(save, optionId, { first: CORNER })!);
    expect(one!.made.play.crossing).toEqual(two!.made.play.crossing);
    expect(one!.save).toEqual(two!.save);
  });

  it("is refused where there is no chance to shoot", () => {
    const { save, optionId } = atChance(2);
    expect(submitShot(save, "square-dance", { first: CORNER })).toBeNull();
    const header = atChance(2, "header");
    expect(submitShot(header.save, header.optionId, { first: CORNER })).toBeNull();
    const after = submitShot(save, optionId, { first: CORNER })!.save;
    expect(submitShot({ ...after, phase: "result" }, optionId, { first: CORNER })).toBeNull();
  });

  it("is worth about as much by dice as in life when it is a penalty", () => {
    const scored = (optionId: string) => {
      let goals = 0;
      for (let seed = 1; seed <= 150; seed++) {
        const save = started(seed, "ST");
        const now = save.match!.timeline[save.match!.cursor]!;
        if (now.kind !== "moment") continue;
        now.momentId = "penalty";
        const before = save.match!.goals;
        playMoment(save, optionId);
        goals += save.match!.goals - before;
      }
      return goals / 150;
    };
    const [safe, middle] = [scored("side-foot"), scored("middle")];
    expect(safe).toBeGreaterThan(0.6);
    expect(safe).toBeLessThan(0.95);
    // Down the middle is the brave way, and it fails more often.
    expect(middle).toBeLessThan(safe);
    expect(middle).toBeGreaterThan(0.2);
  });

  it("is a penalty, for whoever takes them", () => {
    const { save } = atChance(2);
    expect(matchView(save)!.moment!.moment.id).toBe("penalty");
  });
});

describe("a cross sent on to a team-mate", () => {
  const at = (seed: number, momentId: string, position: Position) => {
    const save = started(seed, position);
    const now = save.match!.timeline[save.match!.cursor]!;
    if (now.kind !== "moment") throw new Error(`No moment for ${seed}`);
    now.momentId = momentId;
    return save;
  };

  const toHim = (save: Save, optionId: string) => {
    const [x, , z] = layOffFor(save, optionId)!.at;
    return { grass: { x, z } };
  };

  it("counts what the team-mate does with it, for the team and for the player", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const save = at(seed, "cut-back", "ST");
      const made = submitLayOff(save, "stop-it", { first: toHim(save, "stop-it") })!;
      const [before, after] = [save.match!, made.save.match!];
      const { play, loose } = made.made;
      const scored = play.result === "assist" || again(loose) ? 1 : 0;
      seen.add(made.made.play.result);
      expect(after.addedFor - before.addedFor).toBe(scored);
      expect(after.ratingDelta > before.ratingDelta).toBe(made.made.play.result !== "loose");
      expect(after.cursor).toBeGreaterThan(before.cursor);
      expect(
        submitLayOff(save, "stop-it", { first: toHim(save, "stop-it") })!.made.play.result,
      ).toBe(made.made.play.result);
      expect(parseSave(JSON.parse(JSON.stringify(made.save)))).not.toBeNull();
    }
    expect([...seen]).toEqual(expect.arrayContaining(["assist", "mate saved"]));
  });

  it("counts a shot of the player's own as any other, along the ground as well", () => {
    const seen = { goal: 0, missed: 0 };
    const along = { grass: { x: 2.4, z: 1.5 } };
    for (let seed = 1; seed <= 60; seed++) {
      const save = at(seed, "cut-back", "ST");
      const first = seed % 3 ? { goal: { x: seed % 2 ? 2.8 : -2.8, y: 1.6 } } : along;
      const made = submitLayOff(save, "stop-it", { first })!;
      const { play, loose } = made.made;
      if (play.result !== "goal" && play.result !== "missed") throw new Error(play.result);
      seen[play.result]++;
      expect(play.result === "goal").toBe(play.flight!.result === "goal");
      const scored = play.result === "goal" || again(loose) ? 1 : 0;
      const [before, after] = [save.match!, made.save.match!];
      expect(after.addedFor - before.addedFor).toBe(scored);
      if (play.result === "goal") expect(after.goals).toBe(before.goals + 1);
      expect(after.addedAgainst).toBe(before.addedAgainst);
    }
    // It can go in, but it is a poor idea.
    expect(seen.goal).toBeGreaterThan(0);
    expect(seen.goal / 60).toBeLessThan(0.3);
  });

  it("is worth nothing when it goes to nobody, and never costs a goal", () => {
    const save = at(2, "far-post", "ST");
    const made = submitLayOff(save, "back-across", { first: { grass: { x: 30, z: 30 } } })!;
    expect(made.made.play.result).toBe("loose");
    expect(made.save.match!.ratingDelta).toBeLessThanOrEqual(save.match!.ratingDelta);
    expect(made.save.match!.addedAgainst).toBe(save.match!.addedAgainst);
    expect(submitLayOff(save, "down", { first: { grass: { x: 0, z: 5 } } })).toBeNull();
  });
});

describe("a tackle in a match", () => {
  /** A time to slide that ends as asked, for this player. */
  const when = (save: Save, optionId: string, result: string) => {
    const duel = tackleChance(save, optionId)!;
    for (let start = 0; ; start += 0.01) {
      if (decideTackle(start, duel).result === result) return start;
    }
  };

  it("keeps them out when it is timed well, and costs a card when it is not", () => {
    const { save, optionId } = atChance(3, "tackle");
    const won = submitTackle(save, optionId, when(save, optionId, "won"))!;
    expect(won.tackle.result).toBe("won");
    expect(won.save.match!.ratingDelta).toBeGreaterThan(save.match!.ratingDelta);
    expect(won.save.match!.addedAgainst).toBe(save.match!.addedAgainst);

    const foul = submitTackle(save, optionId, when(save, optionId, "foul"))!.save.match!;
    expect(foul.booked).toBe(true);
    expect(foul.ratingDelta).toBeLessThan(save.match!.ratingDelta);
    expect(foul.log.some((line) => line.text === "You are booked.")).toBe(true);
    expect(parseSave(JSON.parse(JSON.stringify({ ...save, match: foul })))).not.toBeNull();
  });

  it("is worth less standing up, and costs less too", () => {
    const { save, optionId } = atChance(3, "tackle", "CB", "stand");
    expect(optionId).toBe("jockey");
    const moved = (result: string) =>
      submitTackle(save, optionId, when(save, optionId, result))!.save;
    const change = (next: Save) => next.match!.ratingDelta - save.match!.ratingDelta;
    expect(change(moved("won"))).toBeCloseTo(0.6, 5);
    expect(change(moved("foul"))).toBeCloseTo(-0.4, 5);
    expect(moved("foul").match!.booked).toBe(false);
    expect(JSON.stringify(moved("won").match!.log)).toContain("Standing tackle · Ball won");
  });

  it("costs rating, but no goal, when nobody slides", () => {
    const { save, optionId } = atChance(3, "tackle");
    const { match } = submitTackle(save, optionId, null)!.save;
    expect(match!.addedAgainst).toBe(save.match!.addedAgainst);
    expect(match!.ratingDelta).toBeLessThan(save.match!.ratingDelta);
  });

  it("gives a stronger, fresher player more time, and is only for tackles", () => {
    const { save, optionId } = atChance(3, "tackle");
    const before = tackleChance(save, optionId)!;
    expect(tackleChance(save, optionId)).toEqual(before);
    save.player.attributes.strength += 6;
    expect(tackleChance(save, optionId)!.window).toBeGreaterThan(before.window);
    expect(submitTackle(save, "step", 1)).toBeNull();
    expect(submitShot(save, optionId, { first: CORNER })).toBeNull();
  });
});

describe("a save in a match", () => {
  it("keeps the score when it is made, and lets a goal in when it is not", () => {
    const { save, optionId } = atChance(4, "facing");
    const { faced } = facedShot(save, optionId)!;
    const { x, y } = faced.meets;
    const at = faced.arrival - stretchTime(x) - 0.11;
    const made = submitSave(save, optionId, { at, x, y })!;
    expect(made.play.saved).toBe(true);
    expect(made.save.match!.addedAgainst).toBe(save.match!.addedAgainst);
    expect(made.save.match!.ratingDelta).toBeGreaterThan(save.match!.ratingDelta);

    for (const dive of [null, { at, x: -x - Math.sign(x), y }]) {
      const beaten = submitSave(save, optionId, dive)!.save;
      expect(beaten.match!.addedAgainst).toBe(save.match!.addedAgainst + 1);
      expect(beaten.match!.ratingDelta).toBeLessThan(save.match!.ratingDelta);
      expect(parseSave(JSON.parse(JSON.stringify(beaten)))).not.toBeNull();
    }
  });

  it("faces the same shot however often it is asked, and only where there is one", () => {
    const { save, optionId } = atChance(4, "facing");
    expect(facedShot(save, optionId)!.faced.shot).toEqual(facedShot(save, optionId)!.faced.shot);
    expect(submitShot(save, optionId, { first: CORNER })).toBeNull();
    const striker = atChance(3);
    expect(submitSave(striker.save, striker.optionId, null)).toBeNull();
  });

  it("is easier to read for a better keeper", () => {
    const { save, optionId } = atChance(4, "facing");
    const before = facedShot(save, optionId)!.blur;
    const { attribute } = matchView(save)!.moment!.moment.options.find(
      ({ id }) => id === optionId,
    )!;
    save.player.attributes[attribute] += 6;
    expect(facedShot(save, optionId)!.blur).toBeLessThan(before);
  });
});

describe("a header in a match", () => {
  it("counts as it is shown: a goal, a save or a miss", () => {
    const results = new Set<string>();
    for (let seed = 1; seed <= 25; seed++) {
      const { save, optionId } = atChance(seed, "header");
      const made = submitMeeting(save, optionId, { first: { x: -2.2, y: 0.6 } })!;
      expect(made.made.play.met).toBe("cleanly");
      const { result } = made.made.play.flight!;
      const [before, after] = [save.match!, made.save.match!];
      expect(after.goals - before.goals).toBe(result === "goal" ? 1 : 0);
      expect(after.addedFor - before.addedFor).toBe(
        result === "goal" || again(made.made.loose) ? 1 : 0,
      );
      expect(parseSave(JSON.parse(JSON.stringify(made.save)))).not.toBeNull();
      results.add(result);
    }
    expect(results.has("goal")).toBe(true);
    expect(results.size).toBeGreaterThan(1);
  });

  it("is easier for a stronger player, never certain, and only where there is a cross", () => {
    const { save, optionId } = atChance(2, "header");
    const before = meetingFor(save, optionId)!;
    const { options } = matchView(save)!.moment!.moment;
    const option = options.find(({ id }) => id === optionId)!;
    save.player.attributes[option.attribute] += 6;
    const after = meetingFor(save, optionId)!;
    const steadiness = (meeting: typeof before) => wayOfMeeting(meeting).chance.unsteady;
    expect(steadiness(after)).toBeLessThan(steadiness(before));
    save.player.attributes[option.attribute] = 60;
    const best = wayOfMeeting(meetingFor(save, optionId)!).chance;
    expect(chances({ x: -2.4, y: 0.6 }, best).goal).toBeLessThan(0.95);
    expect(submitShot(save, optionId, { first: CORNER })).toBeNull();
    const shot = atChance(3);
    expect(submitMeeting(shot.save, shot.optionId, { first: CORNER })).toBeNull();
  });

  it("comes from either side, and not always to the same place", () => {
    const crosses = Array.from({ length: 12 }, (_, i) => {
      const { save, optionId } = atChance(i + 1, "header");
      return wayOfMeeting(meetingFor(save, optionId)!);
    });
    expect(new Set(crosses.map(({ side }) => side)).size).toBe(2);
    expect(new Set(crosses.map(({ chance }) => chance.spot[0].toFixed(2))).size).toBeGreaterThan(8);
  });
});

describe("a first-time finish in a match", () => {
  it("counts as it is shown", () => {
    const results = new Set<string>();
    for (let seed = 1; seed <= 25; seed++) {
      const { save, optionId } = atChance(seed, "finish");
      const { made, save: after } = submitMeeting(save, optionId, {
        first: { x: -2.4, y: 0.6 },
      })!;
      expect(made.play.met).toBe("cleanly");
      const { result } = made.play.flight!;
      expect(after.match!.goals - save.match!.goals).toBe(result === "goal" ? 1 : 0);
      expect(after.match!.log.some(({ detail }) => detail?.startsWith("First time"))).toBe(true);
      results.add(result);
    }
    expect(results.has("goal")).toBe(true);
    expect(results.size).toBeGreaterThan(1);
  });
});

describe("a cross into the player's own box", () => {
  it("is cleared by a good jump, and only a keeper's mistake is a goal", () => {
    for (const position of ["CB", "GK"] as const) {
      const { save, optionId } = atChance(3, "aerial", position);
      const won = submitAerial(save, optionId, BEST)!;
      expect(won.play.result).toBe("won");
      expect(won.save.match!.ratingDelta).toBeGreaterThan(save.match!.ratingDelta);
      for (const at of [null, BEST - 0.6]) {
        const lost = submitAerial(save, optionId, at)!;
        expect(lost.play.result).toBe("lost");
        expect(lost.play.against!.result === "goal").toBe(position === "GK");
        expect(lost.save.match!.addedAgainst - save.match!.addedAgainst).toBe(
          position === "GK" ? 1 : 0,
        );
        expect(parseSave(JSON.parse(JSON.stringify(lost.save)))).not.toBeNull();
      }
    }
    const shot = atChance(3);
    expect(aerialFor(shot.save, shot.optionId)).toBeNull();
    expect(submitAerial(shot.save, shot.optionId, 0)).toBeNull();
  });
});

describe("a forward to stop near goal", () => {
  it("is won at the right moment, and never scores", () => {
    for (let seed = 1; seed < 8; seed++) {
      const { save, optionId } = atChance(seed, "stop");
      const stop = stopFor(save, optionId)!;
      expect(stopFor(save, optionId)).toEqual(stop);
      const won = submitStop(save, optionId, bestStop(stop))!;
      expect(won.play.result).toBe("won");
      expect(won.save.match!.ratingDelta).toBeGreaterThan(save.match!.ratingDelta);
      const lost = submitStop(save, optionId, null)!;
      expect(lost.play.result).toBe("lost");
      expect(lost.save.match!.ratingDelta).toBeLessThan(save.match!.ratingDelta);
      expect(lost.save.match!.addedAgainst).toBe(save.match!.addedAgainst);
      expect(parseSave(JSON.parse(JSON.stringify(lost.save)))).not.toBeNull();
    }
    const shot = atChance(3);
    expect(stopFor(shot.save, shot.optionId)).toBeNull();
    expect(submitStop(shot.save, shot.optionId, 0)).toBeNull();
  });
});

describe("a corner in a match", () => {
  const atCorner = (seed: number) => {
    const save = started(seed, "CM");
    const now = save.match!.timeline[save.match!.cursor]!;
    if (now.kind !== "moment") throw new Error(`No moment for ${seed}`);
    now.momentId = "corner-taker";
    return save;
  };

  it("counts what comes of it, and is the same however often it is asked for", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 40; seed++) {
      const save = atCorner(seed);
      expect(cornerSetup(save)).toEqual(cornerSetup(save));
      const { corner } = cornerSetup(save)!;
      const spots = (["short", "near", "far"] as const).map((to) => meetsCorner(corner, to));
      for (const to of [...spots, { x: 0, z: 0.8 }, { x: 0, z: 30 }]) {
        const tried = { first: to, again: { x: 2.6, y: 0.6 } };
        const { save: after, made } = submitCorner(save, tried)!;
        const { play, loose } = made;
        expect(submitCorner(save, tried)!.made.play.ending).toBe(play.ending);
        seen.add(play.ending);
        if (loose) seen.add(loose.rebound.who);
        const scored = loose?.second?.flight?.result === "goal";
        const own = scored && loose.rebound.who === "player";
        const [was, is] = [save.match!, after.match!];
        expect(is.goals - was.goals).toBe(play.ending === "goal" || own ? 1 : 0);
        expect(is.assists - was.assists).toBe(play.ending === "assist" ? 1 : 0);
        expect(is.addedAgainst).toBe(was.addedAgainst);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(10);
    expect([...seen]).toEqual(expect.arrayContaining(["player", "mate", "marker"]));
    expect(submitCorner(atChance(3).save, { first: { x: 0, z: 5 } })).toBeNull();
  });

  it("is better taken by a better player", () => {
    const [bad, good] = [-4, 10].map((modifier) =>
      cornerSkill({ balanced: modifier, risky: modifier }),
    );
    expect(good!.room).toBeLessThan(bad!.room);
    expect(good!.finish).toBeGreaterThan(bad!.finish);
    expect(good!.direct).toBeGreaterThan(bad!.direct);
    expect(bad!.room).toBeLessThan(FREE);
    expect(good!.room).toBeGreaterThan(TIGHT);
  });
});

/** A match that has run up to an attack that is played as a whole. */
function atAttack(seed: number, position: Position): Save {
  const save = started(seed, position);
  for (;;) {
    const moment = matchView(save)?.moment?.moment;
    if (!moment) return atAttack(seed + 100, position);
    if (moment.open) return save;
    playMoment(save, moment.options[0].id);
  }
}

describe("an attack in a match", () => {
  /** What somebody who means this would point at. */
  const meant = (save: Save, risk: Risk): Decision => {
    const { play } = openSetup(save)!;
    const act = play.acts[risk];
    if (act.kind === "shoot") return { target: { goal: CORNER } };
    if (act.kind === "pass") return { target: { grass: meets(play, act.to) } };
    const [x, , z] = spotOf(play.runners.player!.line, play.holds);
    const grass = { x: x - play.pressed * 1.8, z: z - 1.6 };
    return { target: { grass }, then: CORNER };
  };
  const take = (save: Save, risk: Risk) => submitOpen(save, { first: meant(save, risk) })!;

  it("is kept only once the shot after going past somebody has been aimed", () => {
    let waited = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const save = atAttack(seed, "ST");
      const { play } = openSetup(save)!;
      const risk = (["balanced", "risky"] as const).find((r) => play.acts[r].kind === "carry");
      if (!risk) continue;
      const { target } = meant(save, risk);
      const first = submitOpen(save, { first: { target } })!;
      if (first.made.play.onward === null) continue;
      waited++;
      expect(first.save.match).toEqual(save.match);
      const second = submitOpen(save, { first: { target, then: CORNER } })!;
      expect(second.save.match!.cursor).toBeGreaterThan(save.match!.cursor);
    }
    expect(waited).toBeGreaterThan(0);
  });

  it("is dangerous for a goalkeeper only when he gives it away", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const save = atAttack(seed, "GK");
      const { save: after, made } = take(save, "safe");
      const attack = made.play;
      const kept = ["kept", "past"].includes(attack.ending);
      expect(after.match!.ratingDelta > save.match!.ratingDelta).toBe(kept);
      if (kept) expect(after.match!.addedAgainst).toBe(save.match!.addedAgainst);
    }
    const save = atAttack(2, "GK");
    const { match } = submitOpen(save, null)!.save;
    expect(match!.addedAgainst).toBe(save.match!.addedAgainst + 1);
  });

  it.each(["ST", "CM", "RB"] as const)(
    "comes up for a %s and counts for what it was",
    (position) => {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 25; seed++) {
        const save = atAttack(seed, position);
        for (const choice of ["safe", "balanced", "risky"] as const) {
          const { save: after, made } = take(save, choice);
          const attack = made.play;
          const [was, now] = [save.match!, after.match!];
          expect(now.cursor).toBeGreaterThan(was.cursor);
          expect(now.goals - was.goals).toBe(attack.ending === "goal" ? 1 : 0);
          expect(now.assists - was.assists).toBe(attack.ending === "assist" ? 1 : 0);
          expect(now.addedAgainst).toBe(was.addedAgainst);
          const line = now.log[was.log.length]!;
          expect(line.text).not.toBe("");
          expect(line.detail).not.toBe("");
          seen.add(attack.ending);
        }
      }
      expect([...seen]).toEqual(expect.arrayContaining(["goal", "missed", "assist"]));
    },
  );

  it("ends the same way every time, and survives saving", () => {
    const save = atAttack(3, "ST");
    const once = take(save, "risky").save;
    expect(take(save, "risky").save.match).toEqual(once.match);
    expect(parseSave(JSON.parse(JSON.stringify(once)))).not.toBeNull();
  });

  it("is lost when nothing is chosen, without a goal at the other end", () => {
    const save = atAttack(4, "CM");
    const { save: after, made } = submitOpen(save, null)!;
    expect(made.play.ending).toBe("tackled");
    expect(after.match!.addedAgainst).toBe(save.match!.addedAgainst);
  });

  it("can still be rolled for, and is not offered for other moments", () => {
    const save = atAttack(5, "ST");
    expect(playMoment(save, matchView(save)!.moment!.moment.options[2].id)).toBe(true);
    const { save: other } = atChance(5, "header");
    expect(openSetup(other)).toBeNull();
    expect(submitOpen(other, null)).toBeNull();
  });

  it("has its choices from safe to risky wherever all of it is played", () => {
    for (const moment of MOMENTS.filter(isWhole)) {
      expect(moment.options.map(({ risk }) => risk)).toEqual(["safe", "balanced", "risky"]);
    }
  });
});

describe("the right moment to go in", () => {
  /** In seconds as they go by for whoever is playing. */
  const lasts = (window: number) => window / slowed(1);

  it("takes some doing, and is there for everybody", () => {
    const rng = createRng(4);
    for (const risk of ["safe", "balanced", "risky"] as const) {
      const times = [-2, 2, 6].flatMap((modifier) => [
        lasts(tackleWindow(modifier, risk)),
        lasts(stopAt("nick", modifier, rng, risk).window),
      ]);
      // Nobody reacts in less than about a fifth of a second, and a whole second is no test.
      for (const time of times) {
        expect(time).toBeGreaterThan(0.2);
        expect(time).toBeLessThan(1.1);
      }
    }
    expect(lasts(tackleWindow(0, "balanced"))).toBeLessThan(0.6);
  });

  it("is longer for a better player and for a safer choice", () => {
    expect(tackleWindow(4, "balanced")).toBeGreaterThan(tackleWindow(0, "balanced"));
    expect(tackleWindow(2, "safe")).toBeGreaterThan(tackleWindow(2, "risky"));
  });
});
