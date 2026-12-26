import { describe, expect, it } from "vitest";
import { getEvent } from "./events";
import { newGame, nextWeek, submitChoice, submitTraining, currentScene } from "./game";
import { finishMatch, isFullTime, kickOff, matchView, playMoment, prepareMatch } from "./matchplay";
import { choices, startClub } from "./playthrough";
import type { Position } from "./player";
import { nextFixture } from "./seasonData";
import { holderKey } from "./staff";
import { newTakers, parseSave, type Save, type Standing } from "./state";
import { applyEffects, moveClub } from "./story";
import {
  missingFor,
  reviewTakers,
  SET_PIECES,
  shootOutStanding,
  stand,
  standingIn,
} from "./takers";

const career = (position: Position = "CM", seed = 5): Save => {
  const save = newGame(choices(position), startClub, seed);
  save.preseason = null;
  save.scene = null;
  save.phase = "result";
  save.week = 12;
  return save;
};

/** Somebody who has done everything the manager asks for. */
const deserving = (position: Position = "CM"): Save => {
  const save = career(position);
  save.takers.starts = 30;
  save.relationships[holderKey(save, "coach")] = 30;
  save.player.attributes.composure = 20;
  save.player.attributes.technique = 20;
  return save;
};

/** One career, made ready for as many different matches as are asked for. */
const bases = new Map<Position, Save>();
const ready = (standing: Standing, position: Position, match: number, starts = true) => {
  if (!bases.has(position)) bases.set(position, career(position));
  const save = structuredClone(bases.get(position)!);
  save.takers.penalties = standing;
  save.takers.freeKicks = standing;
  const { fixture, season } = nextFixture(save)!;
  const id = `${fixture.id}-${match}`;
  const results = { [id]: season.results[fixture.id]! };
  prepareMatch(
    save,
    { ...fixture, id },
    { ...season, results },
    starts
      ? { involvement: "started", enterMinute: 0 }
      : { involvement: "substitute", enterMinute: 60 },
  );
  return save;
};
const perMatch = (id: string, standing: Standing, position: Position, starts = true) => {
  let found = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const { timeline } = ready(standing, position, seed, starts).match!;
    found += timeline.filter(({ momentId }) => momentId === id).length;
  }
  return found / 400;
};

describe("earning a place", () => {
  it("starts with nothing, and says what is missing", () => {
    const save = career();
    expect(reviewTakers(save)).toBeNull();
    for (const piece of SET_PIECES) {
      expect(save.takers[piece]).toBe("none");
      expect(missingFor(save, piece).join()).toContain("10 more starts");
    }
  });

  it.each(["starts", "trust", "skill"])("does not come without %s", (what) => {
    const save = deserving();
    if (what === "starts") save.takers.starts = 9;
    if (what === "trust") save.relationships[holderKey(save, "coach")] = -5;
    if (what === "skill") {
      save.player.attributes.composure = 5;
      save.player.attributes.technique = 5;
    }
    for (const piece of SET_PIECES) expect(missingFor(save, piece)).toHaveLength(1);
    expect(reviewTakers(save)).toBeNull();
  });

  it("goes one step at a time, with weeks in between", () => {
    const save = deserving();
    const seen: string[] = [];
    for (; save.week <= 40; save.week++) {
      const news = reviewTakers(save);
      if (news) seen.push(`${save.week} ${news.piece} ${news.standing}`);
    }
    expect(seen).toEqual([
      "12 penalties second",
      "18 penalties first",
      "24 freeKicks second",
      "30 freeKicks first",
    ]);
  });

  it("is told by the manager when the week ends, and can be kept in a save", () => {
    const next = nextWeek(deserving());
    expect(next.takers.penalties).toBe("second");
    const [said, effect] = next.feed.slice(-3);
    expect(said).toMatchObject({ type: "speech", who: holderKey(next, "coach") });
    expect(effect).toMatchObject({ items: ["Penalties: second choice"] });
    expect(parseSave(JSON.parse(JSON.stringify(next)))!.takers).toEqual(next.takers);
  });

  it("is never for a goalkeeper", () => {
    const save = deserving("GK");
    expect(reviewTakers(save)).toBeNull();
    save.takers.penalties = "first";
    expect(standingIn(save, "penalties", false)).toBe("none");
  });

  it("starts from nothing in careers saved before there was a list", () => {
    const { takers, ...old } = JSON.parse(JSON.stringify(career())) as Save;
    expect(takers).toBeDefined();
    expect(parseSave(old)!.takers).toEqual(newTakers());
  });
});

describe("asking to be first", () => {
  it.each([
    ["penalties", "penalty-argument"],
    ["freeKicks", "free-kick-argument"],
  ] as const)("comes a few weeks after being second on %s, once", (piece, eventId) => {
    const save = career();
    stand(save, piece, "second");
    expect(save.scheduled.map((entry) => entry.eventId)).toEqual([eventId]);
    save.week += 3;
    save.phase = "training";
    const asked = submitTraining(save, { focus: "rest", intensity: "balanced" });
    expect(currentScene(asked)?.event.id).toBe(eventId);
    expect(submitChoice(asked, "wait").phase).not.toBe("scene");

    save.everSeen.push(eventId);
    save.scheduled = [];
    stand(save, piece, "second");
    expect(save.scheduled).toEqual([]);
  });

  it("can put you first, and there is nothing to ask for after that", () => {
    for (const [piece, eventId] of [
      ["penalties", "penalty-argument"],
      ["freeKicks", "free-kick-argument"],
    ] as const) {
      const save = career();
      stand(save, piece, "second");
      const ways = getEvent(eventId)!.options.filter(({ outcomes }) =>
        outcomes.triumph.effects?.some((effect) => effect.type === "taker"),
      );
      expect(ways).toHaveLength(2);
      const notes = applyEffects(save, ways[0]!.outcomes.triumph.effects!, {});
      expect(save.takers[piece]).toBe("first");
      expect(notes.join()).toContain("first choice");
      expect(save.scheduled).toEqual([]);
    }
  });
});

describe("losing it", () => {
  it("takes two missed penalties in a row", () => {
    const save = deserving();
    save.takers.penalties = "first";
    save.takers.freeKicks = "first";
    save.takers.missed = 1;
    expect(reviewTakers(save)).toBeNull();
    save.takers.missed = 2;
    expect(reviewTakers(save)).toMatchObject({ piece: "penalties", standing: "second" });
    expect(save.takers).toMatchObject({ missed: 0, freeKicks: "first" });
  });

  it("happens to someone the manager cannot stand", () => {
    const save = deserving();
    save.takers.freeKicks = "first";
    save.relationships[holderKey(save, "coach")] = -40;
    expect(reviewTakers(save)).toMatchObject({ piece: "freeKicks", standing: "second" });
  });

  it("starts again at a new club", () => {
    const save = deserving();
    stand(save, "penalties", "second");
    moveClub(save, "man-ufc");
    expect(save.takers).toEqual(newTakers());
    expect(save.scheduled).toEqual([]);
  });
});

describe("in a match", () => {
  it("never leaves one to somebody who is not on the list", () => {
    for (const position of ["ST", "CM", "CB", "GK"] as const) {
      expect(perMatch("penalty", "none", position)).toBe(0);
      expect(perMatch("free-kick", "none", position)).toBe(0);
    }
    expect(perMatch("penalty", "first", "GK")).toBe(0);
  });

  it("gives the first choice a few penalties a season, from any position", () => {
    for (const position of ["ST", "CB"] as const) {
      const first = perMatch("penalty", "first", position);
      expect(first).toBeGreaterThan(0.07);
      expect(first).toBeLessThan(0.17);
      expect(perMatch("free-kick", "first", position)).toBeGreaterThan(0.14);
      expect(perMatch("penalty", "second", position)).toBeLessThan(first / 2);
      expect(perMatch("penalty", "first", position, false)).toBeLessThan(first / 1.5);
    }
  });

  it("counts how the penalties went, and tells the second in line another story", () => {
    const told = { first: new Set<string>(), second: new Set<string>() };
    const missed = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      for (const standing of ["first", "second"] as const) {
        const save = ready(standing, "ST", seed);
        save.takers.missed = 1;
        for (const entry of save.match!.timeline) {
          if (entry.kind !== "moment") continue;
          entry.momentId = "penalty";
          entry.telling = seed;
        }
        const real = nextFixture(save)!.fixture.id;
        const { length } = save.match!.timeline.filter(({ kind }) => kind === "moment");
        kickOff(save);
        const { moment } = matchView(save)!;
        told[standing].add(moment!.segments.map(({ text }) => text).join(""));
        while (!isFullTime(save.match!)) playMoment(save, "side-foot");
        const scored = save.match!.goals;
        // The end is about the match that is really being played.
        save.match!.fixtureId = real;
        finishMatch(save);
        expect(save.takers.starts).toBe(1);
        if (scored === length) expect(save.takers.missed).toBe(0);
        missed.add(save.takers.missed);
      }
    }
    expect(missed.size).toBeGreaterThan(1);
    expect([...told.first].filter((text) => told.second.has(text))).toEqual([]);
    expect(told.second.size).toBeGreaterThan(1);
  });

  it("counts being written down by the country's manager in its shoot-outs, and only there", () => {
    const save = career();
    expect(shootOutStanding(save, true)).toBe("none");
    save.tags.push("nt-penalties");
    expect(shootOutStanding(save, true)).toBe("second");
    expect(shootOutStanding(save, false)).toBe("none");
  });

  it("asks more of someone who plays for a country", () => {
    const save = deserving();
    save.takers.penalties = "second";
    expect(standingIn(save, "penalties", true)).toBe("none");
    save.takers.penalties = "first";
    expect(standingIn(save, "penalties", true)).toBe("second");
    save.national.caps = 30;
    for (const attribute of Object.keys(save.player.attributes)) {
      save.player.attributes[attribute as "pace"] = 20;
    }
    expect(standingIn(save, "penalties", true)).toBe("first");
  });
});
