import { describe, expect, it } from "vitest";
import { newGame, submitAttack, submitHeader, submitSave, submitShot, submitTackle } from "./game";
import {
  kickOff,
  matchScore,
  matchView,
  playMoment,
  attackSetup,
  attackSkill,
  crossFor,
  facedShot,
  prepareMatch,
  shotChance,
  tackleChance,
} from "./matchplay";
import { MOMENTS } from "./moments";
import { chances, type Aim } from "./pitch/aim";
import type { Choice } from "./pitch/attack";
import { WIND_UP } from "./pitch/kick";
import { BEST } from "./pitch/header";
import { decideTackle } from "./pitch/tackle";
import { emptyPoints, type Position } from "./player";
import { nextFixture } from "./seasonData";
import { chanceFor } from "./shots";
import { parseSave, type Save } from "./state";

const EDGE = { right: 0.8, out: 19 };
const CORNER: Aim = { x: 2.7, y: 0.6 };

type Kind = "shotFrom" | "tackle" | "facing" | "header";
const POSITIONS: Record<Kind, Position> = {
  shotFrom: "ST",
  tackle: "CB",
  facing: "GK",
  header: "ST",
};

/** A match that has run up to a moment of one kind, from the first seed that has one. */
function atChance(seed: number, kind: Kind = "shotFrom"): { save: Save; optionId: string } {
  const save = newGame(
    {
      firstName: "Test",
      lastName: "Player",
      nationality: "Portugal",
      position: POSITIONS[kind],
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
  for (;;) {
    const options = matchView(save)?.moment?.moment.options;
    if (!options) return atChance(seed + 100, kind);
    const found = options.find((option) => option[kind]);
    if (found) return { save, optionId: found.id };
    playMoment(save, options[0].id);
  }
}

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
      const shot = submitShot(save, optionId, CORNER)!;
      const [before, after] = [save.match!, shot.save.match!];
      const scored = shot.flight.result === "goal" ? 1 : 0;
      seen.add(shot.flight.result);
      expect(after.goals - before.goals).toBe(scored);
      expect(after.addedFor - before.addedFor).toBe(scored);
      expect(after.addedAgainst).toBe(before.addedAgainst);
      expect(after.ratingDelta > before.ratingDelta).toBe(scored === 1);
      const line = after.log[before.log.length]!;
      expect(line.minute).toBe(minute);
      expect(line.tone === "goal").toBe(scored === 1);
      expect(line.detail).toMatch(/^Aimed low, right corner · (Safe|Balanced|Risky)$/);
      expect(after.cursor).toBeGreaterThan(before.cursor);
      expect(matchScore(after).home + matchScore(after).away).toBeGreaterThanOrEqual(scored);
      expect(parseSave(JSON.parse(JSON.stringify(shot.save)))).not.toBeNull();
    }
    expect(seen).toContain("goal");
    expect(seen).toContain("saved");
  });

  it("ends the same way every time, so starting again does not help", () => {
    const { save, optionId } = atChance(4);
    const [one, two] = [0, 1].map(() => submitShot(save, optionId, CORNER)!);
    expect(one!.flight.crossing).toEqual(two!.flight.crossing);
    expect(one!.save).toEqual(two!.save);
  });

  it("is refused where there is no chance to shoot", () => {
    const { save, optionId } = atChance(2);
    expect(submitShot(save, "square-dance", CORNER)).toBeNull();
    const other = matchView(save)!.moment!.moment.options.find((option) => !option.shotFrom)!;
    expect(submitShot(save, other.id, CORNER)).toBeNull();
    const after = submitShot(save, optionId, CORNER)!.save;
    expect(submitShot({ ...after, phase: "result" }, optionId, CORNER)).toBeNull();
  });

  it("can come to every outfield position", () => {
    for (const group of ["ATT", "MID", "DEF"]) {
      const options = MOMENTS.filter((moment) => moment.group === group).flatMap((m) => m.options);
      expect(options.some((option) => option.shotFrom)).toBe(true);
    }
  });
});

describe("a tackle in a match", () => {
  /** A time to slide that ends as asked, for this player. */
  const when = (save: Save, optionId: string, result: string) => {
    const window = tackleChance(save, optionId)!;
    for (let start = 0; ; start += 0.01) {
      if (decideTackle(start, window).result === result) return start;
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

  it("costs rating, but no goal, when nobody slides", () => {
    const { save, optionId } = atChance(3, "tackle");
    const { match } = submitTackle(save, optionId, null)!.save;
    expect(match!.addedAgainst).toBe(save.match!.addedAgainst);
    expect(match!.ratingDelta).toBeLessThan(save.match!.ratingDelta);
  });

  it("gives a stronger, fresher player more time, and is only for tackles", () => {
    const { save, optionId } = atChance(3, "tackle");
    const before = tackleChance(save, optionId)!;
    save.player.attributes.strength += 6;
    expect(tackleChance(save, optionId)!).toBeGreaterThan(before);
    expect(submitTackle(save, "jockey", 1)).toBeNull();
    expect(submitShot(save, optionId, CORNER)).toBeNull();
  });
});

describe("a save in a match", () => {
  it("keeps the score when it is made, and lets a goal in when it is not", () => {
    const { save, optionId } = atChance(4, "facing");
    const { faced } = facedShot(save, optionId)!;
    const { x, y } = faced.shot.target;
    const made = submitSave(save, optionId, { at: -0.2, x, y })!;
    expect(made.play.saved).toBe(true);
    expect(made.save.match!.addedAgainst).toBe(save.match!.addedAgainst);
    expect(made.save.match!.ratingDelta).toBeGreaterThan(save.match!.ratingDelta);

    for (const dive of [null, { at: -0.2, x: -x - Math.sign(x), y }]) {
      const beaten = submitSave(save, optionId, dive)!.save;
      expect(beaten.match!.addedAgainst).toBe(save.match!.addedAgainst + 1);
      expect(beaten.match!.ratingDelta).toBeLessThan(save.match!.ratingDelta);
      expect(parseSave(JSON.parse(JSON.stringify(beaten)))).not.toBeNull();
    }
  });

  it("faces the same shot however often it is asked, and only where there is one", () => {
    const { save, optionId } = atChance(4, "facing");
    expect(facedShot(save, optionId)!.faced.shot).toEqual(facedShot(save, optionId)!.faced.shot);
    expect(submitShot(save, optionId, CORNER)).toBeNull();
    const striker = atChance(3);
    expect(submitSave(striker.save, striker.optionId, null)).toBeNull();
  });

  it("is easier to read for a calmer keeper", () => {
    const { save, optionId } = atChance(4, "facing");
    const before = facedShot(save, optionId)!.blur;
    save.player.attributes.composure += 6;
    expect(facedShot(save, optionId)!.blur).toBeLessThan(before);
  });
});

describe("a header in a match", () => {
  it("counts as it is shown: a goal, a miss, or the cross going by", () => {
    const results = new Set<string>();
    for (let seed = 1; seed <= 25; seed++) {
      const { save, optionId } = atChance(seed, "header");
      const made = submitHeader(save, optionId, { at: BEST, aim: { x: -2.2, y: 0.6 } })!;
      expect(made.header.met).toBe("cleanly");
      const { result } = made.header.flight!;
      const [before, after] = [save.match!, made.save.match!];
      expect(after.goals - before.goals).toBe(result === "goal" ? 1 : 0);
      expect(after.addedFor - before.addedFor).toBe(result === "goal" ? 1 : 0);
      expect(parseSave(JSON.parse(JSON.stringify(made.save)))).not.toBeNull();
      results.add(result);
    }
    expect(results.has("goal")).toBe(true);
    expect(results.size).toBeGreaterThan(1);

    const { save, optionId } = atChance(2, "header");
    for (const leap of [null, { at: BEST + 0.32, aim: { x: 0, y: 1 } }]) {
      const { header, save: after } = submitHeader(save, optionId, leap)!;
      expect(header.flight).toBeNull();
      expect(after.match!.goals).toBe(save.match!.goals);
      expect(after.match!.ratingDelta).toBeLessThan(save.match!.ratingDelta);
    }
  });

  it("is easier for a stronger player, never certain, and only where there is a cross", () => {
    const { save, optionId } = atChance(2, "header");
    const before = crossFor(save, optionId)!;
    save.player.attributes.strength += 6;
    const after = crossFor(save, optionId)!;
    expect(after.window).toBeGreaterThan(before.window);
    expect(after.chance.unsteady).toBeLessThan(before.chance.unsteady);
    save.player.attributes.strength = 60;
    expect(chances({ x: -2.4, y: 0.6 }, crossFor(save, optionId)!.chance).goal).toBeLessThan(0.75);
    expect(submitShot(save, optionId, CORNER)).toBeNull();
    const shot = atChance(3);
    expect(submitHeader(shot.save, shot.optionId, null)).toBeNull();
  });
});

/** A match that has run up to an attack that is played as a whole. */
function atBreak(seed: number, position: Position): Save {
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
  for (;;) {
    const moment = matchView(save)?.moment?.moment;
    if (!moment) return atBreak(seed + 100, position);
    if (moment.onTheBreak) return save;
    playMoment(save, moment.options[0].id);
  }
}

describe("an attack in a match", () => {
  const onTime = (save: Save) => attackSetup(save)!.level - WIND_UP - 0.05;
  const take = (save: Save, choice: Choice, at = onTime(save)) =>
    submitAttack(save, { choice, at, aim: CORNER })!;

  it.each(["ST", "CM"] as const)("comes up for a %s and counts for what it was", (position) => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 25; seed++) {
      const save = atBreak(seed, position);
      for (const choice of ["pass", "shoot", "through"] as const) {
        const { save: after, attack } = take(save, choice);
        const [was, now] = [save.match!, after.match!];
        expect(now.cursor).toBeGreaterThan(was.cursor);
        expect(now.goals - was.goals).toBe(attack.ending === "goal" ? 1 : 0);
        expect(now.assists - was.assists).toBe(attack.ending === "assist" ? 1 : 0);
        const line = now.log.find(({ detail }) => /Pass|Shot|Through/.test(detail ?? ""))!;
        expect(line.text).not.toBe("");
        seen.add(attack.ending);
      }
    }
    expect([...seen]).toEqual(expect.arrayContaining(["goal", "missed", "kept", "assist"]));
  });

  it("ends the same way every time, and survives saving", () => {
    const save = atBreak(3, "ST");
    const once = take(save, "through").save;
    expect(take(save, "through").save.match).toEqual(once.match);
    expect(parseSave(JSON.parse(JSON.stringify(once)))).not.toBeNull();
  });

  it("is lost when nothing is chosen, without a goal at the other end", () => {
    const save = atBreak(4, "CM");
    const { save: after, attack } = submitAttack(save, null)!;
    expect(attack.ending).toBe("tackled");
    expect(after.match!.addedAgainst).toBe(save.match!.addedAgainst);
  });

  it("can still be rolled for, and is not offered for other moments", () => {
    const save = atBreak(5, "ST");
    expect(attackSkill(save)).not.toBeNull();
    expect(playMoment(save, "through")).toBe(true);
    const { save: other } = atChance(5);
    expect(attackSkill(other)).toBeNull();
    expect(submitAttack(other, null)).toBeNull();
  });

  it("has the three choices in order wherever it comes up", () => {
    for (const moment of MOMENTS.filter(({ onTheBreak }) => onTheBreak)) {
      expect(moment.options.map(({ id }) => id)).toEqual(["pass", "shoot", "through"]);
      expect(moment.options.map(({ risk }) => risk)).toEqual(["safe", "balanced", "risky"]);
    }
  });
});
