import { describe, expect, it } from "vitest";
import { newGame, submitSave, submitShot, submitTackle } from "./game";
import {
  kickOff,
  matchScore,
  matchView,
  playMoment,
  facedShot,
  prepareMatch,
  shotChance,
  tackleChance,
} from "./matchplay";
import { MOMENTS } from "./moments";
import { chances, type Aim } from "./pitch/aim";
import { decideTackle } from "./pitch/tackle";
import { emptyPoints, type Position } from "./player";
import { clubFixture } from "./seasonData";
import { chanceFor } from "./shots";
import { parseSave, type Save } from "./state";

const EDGE = { right: 0.8, out: 19 };
const CORNER: Aim = { x: 2.7, y: 0.6 };

/** A match of a striker that has run up to a chance to shoot. */
function atChance(seed: number, position: Position = "ST"): { save: Save; optionId: string } {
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
    "cd-tomar",
    seed,
  );
  save.week = 3;
  const { fixture, season } = clubFixture(save, 3)!;
  prepareMatch(save, fixture, season, { involvement: "started", enterMinute: 0 });
  kickOff(save);
  for (;;) {
    const options = matchView(save)!.moment!.moment.options;
    const shot = options.find((option) =>
      position === "ST" ? option.shotFrom : position === "GK" ? option.facing : option.tackle,
    );
    if (shot) return { save, optionId: shot.id };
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
    const { save, optionId } = atChance(3, "CB");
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

  it("lets a goal in when nobody slides", () => {
    const { save, optionId } = atChance(3, "CB");
    const { match } = submitTackle(save, optionId, null)!.save;
    expect(match!.addedAgainst).toBe(save.match!.addedAgainst + 1);
  });

  it("gives a stronger, fresher player more time, and is only for tackles", () => {
    const { save, optionId } = atChance(3, "CB");
    const before = tackleChance(save, optionId)!;
    save.player.attributes.strength += 6;
    expect(tackleChance(save, optionId)!).toBeGreaterThan(before);
    expect(submitTackle(save, "jockey", 1)).toBeNull();
    expect(submitShot(save, optionId, CORNER)).toBeNull();
  });
});

describe("a save in a match", () => {
  it("keeps the score when it is made, and lets a goal in when it is not", () => {
    const { save, optionId } = atChance(4, "GK");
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
    const { save, optionId } = atChance(4, "GK");
    expect(facedShot(save, optionId)!.faced.shot).toEqual(facedShot(save, optionId)!.faced.shot);
    expect(submitShot(save, optionId, CORNER)).toBeNull();
    const striker = atChance(3);
    expect(submitSave(striker.save, striker.optionId, null)).toBeNull();
  });

  it("is easier to read for a calmer keeper", () => {
    const { save, optionId } = atChance(4, "GK");
    const before = facedShot(save, optionId)!.blur;
    save.player.attributes.composure += 6;
    expect(facedShot(save, optionId)!.blur).toBeLessThan(before);
  });
});
