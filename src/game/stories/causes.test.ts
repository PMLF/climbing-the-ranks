import { describe, expect, it } from "vitest";
import { EVENTS, getEvent, type Effect, type Requirements, type StoryEvent } from "../events";
import { startScene } from "../feed";
import { newGame, startNextSeason, submitChoice, submitTraining } from "../game";
import { ALL_NATIONAL_SCENES } from "../national/scenes";
import { choices, playSeason, startClub, step } from "../playthrough";
import { PRESEASON, RETURNING } from "../preseason";
import { nextFixture } from "../seasonData";
import { holderKey } from "../staff";
import { saveSchema, type Save } from "../state";
import {
  applyEffects,
  changeAgent,
  eligibleEvents,
  ensurePeople,
  howLongAgo,
  isTurningPoint,
  meetsRequirements,
  pickScene,
} from "../story";

/** A quiet save in the middle of the first season. */
function midSeason(seed = 3, position: Parameters<typeof choices>[0] = "ST"): Save {
  const save = newGame(choices(position), startClub, seed);
  return { ...save, preseason: null, scene: null, phase: "training", week: 10 };
}

const effectsOf = (event: StoryEvent): Effect[] =>
  event.options.flatMap((option) =>
    Object.values(option.outcomes).flatMap((outcome) => outcome.effects ?? []),
  );

const probe = (requires: Requirements): StoryEvent => ({ ...EVENTS[0]!, id: "probe", requires });
const allows = (save: Save, requires: Requirements) => meetsRequirements(save, probe(requires));

/** The same save with this as last week's match. */
function after(
  save: Save,
  match: { ours: number; theirs: number; goals?: number; rating?: number; unused?: boolean },
): Save {
  const report = {
    competition: "League",
    round: "Round 9",
    home: "Us",
    away: "Them",
    score: `${match.ours}–${match.theirs}`,
    involvement: match.unused ? ("unused" as const) : ("started" as const),
    minutes: match.unused ? 0 : 90,
    rating: match.unused ? null : (match.rating ?? 6.5),
    goals: match.goals ?? 0,
    assists: 0,
    homeId: save.clubId,
    awayId: "someone-else",
    events: [],
  };
  return {
    ...save,
    lastResult: {
      week: save.week - 1,
      trainingNote: "",
      trainingGains: [],
      sceneTitle: null,
      choiceLabel: null,
      risk: null,
      roll: null,
      outcomeText: "",
      changes: [],
      matches: [report],
    },
  };
}

describe("what a choice leaves behind", () => {
  it("always leads somewhere: no tag is set and then forgotten", () => {
    const every = [...EVENTS, ...PRESEASON, ...RETURNING, ...ALL_NATIONAL_SCENES];
    const set = new Set(
      every.flatMap(effectsOf).flatMap((e) => (e.type === "tag" && !e.remove ? [e.tag] : [])),
    );
    const read = new Set(EVENTS.flatMap((event) => event.requires?.tagsAll ?? []));
    expect([...set].filter((tag) => !read.has(tag))).toEqual([]);
  });

  it("reminds the player which choice it was, and how long ago", () => {
    const save = midSeason();
    const before = applyEffects(
      save,
      [{ type: "tag", tag: "mocked" }],
      {},
      {
        title: "A microphone",
        choice: "Say you will be the best in the world",
        season: 0,
        week: 7,
      },
    );
    expect(before).toEqual([]);
    startScene(save, getEvent("paper-faces")!, {}, save.causes.mocked);
    expect(save.feed).toContainEqual({
      type: "because",
      choice: "Say you will be the best in the world",
      when: "3 weeks ago",
    });
    expect(saveSchema.safeParse(save).success).toBe(true);
  });

  it.each([
    [0, 9, "last week"],
    [0, 10, "this week"],
    [0, 4, "6 weeks ago"],
  ])("counts the weeks from season %i, week %i as %s", (season, week, words) => {
    expect(howLongAgo(midSeason(), { title: "", choice: "", season, week })).toBe(words);
  });

  it("counts in seasons after a summer", () => {
    const later = { ...midSeason(), season: 3 };
    expect(howLongAgo(later, { title: "", choice: "", season: 2, week: 39 })).toBe("last season");
    expect(howLongAgo(later, { title: "", choice: "", season: 0, week: 39 })).toBe("3 seasons ago");
  });

  it("passes the choice on to the next chapter of a storyline", () => {
    for (let seed = 0; seed < 40; seed++) {
      const save = midSeason(seed);
      const cast = ensurePeople(save, ["agent", "rival"]);
      const answered = submitChoice(
        { ...save, phase: "scene", scene: { eventId: "two-clients", cast } },
        "safe",
      );
      const [entry] = answered.scheduled;
      if (!entry) continue;
      expect(entry.cause).toMatchObject({ choice: "Say you are fine with it, for now", week: 10 });
      const due = { ...structuredClone(answered), week: entry.week, departures: [] };
      expect(pickScene(due)).toMatchObject({ eventId: "missed-call", cause: entry.cause });
      return;
    }
    throw new Error("The storyline never went on");
  });

  it("does not let a manager doubt and back the player at once", () => {
    const save = midSeason();
    applyEffects(save, [{ type: "tag", tag: "coach-doubts" }], {});
    applyEffects(save, [{ type: "tag", tag: "coach-backer" }], {});
    expect(save.tags).toContain("coach-backer");
    expect(save.tags).not.toContain("coach-doubts");
  });

  it("takes something away for good when a body is pushed too far", () => {
    const save = midSeason();
    const { pace } = save.player.attributes;
    applyEffects(save, [{ type: "attribute", attribute: "pace", amount: -2 }], {});
    expect(save.player.attributes.pace).toBe(Math.max(1, pace - 2));
    applyEffects(save, [{ type: "attribute", attribute: "pace", amount: -50 }], {});
    expect(save.player.attributes.pace).toBe(1);
  });
});

describe("what is remembered at the end", () => {
  const outcome = { text: "" };
  it("is big risks and the ends of storylines, not small things", () => {
    const alone = getEvent("driving-test")!;
    expect(isTurningPoint(alone, outcome, "triumph", "risky")).toBe(true);
    expect(isTurningPoint(alone, outcome, "disaster", "safe")).toBe(false);
    expect(isTurningPoint(alone, outcome, "success", "risky")).toBe(false);
    const end = getEvent("landlady-letter")!;
    expect(isTurningPoint(end, outcome, "setback", "safe")).toBe(true);
    const goesOn = { text: "", effects: [{ type: "schedule", eventId: "x", inWeeks: 2 } as const] };
    expect(isTurningPoint(end, goesOn, "setback", "safe")).toBe(false);
  });
});

describe("a new agent", () => {
  it("is another person, and nobody hears from the old one", () => {
    const save = midSeason();
    const { agent: old } = ensurePeople(save, ["agent"]);
    save.tags.push("agent-suspicious");
    changeAgent(save);
    const { agent } = ensurePeople(save, ["agent"]);
    expect(agent).not.toBe(old);
    expect(holderKey(save, "agent")).toBe(agent);
    expect(save.people[old!]!.status).toBe("retired");
    expect(save.tags).toContain("new-agent");
    expect(save.tags).not.toContain("agent-suspicious");
  });

  it("follows from firing the one before, whatever the dice say", () => {
    const fired = getEvent("agent-suspicion")!.options.find((option) => option.id === "fire")!;
    for (const outcome of Object.values(fired.outcomes)) {
      expect(outcome.effects).toContainEqual({ type: "new-agent" });
    }
  });
});

describe("scenes that depend on what happened", () => {
  const save = midSeason();

  it("know how the last match ended", () => {
    const won = after(save, { ours: 3, theirs: 1, goals: 3, rating: 9.2 });
    const lost = after(save, { ours: 0, theirs: 2, rating: 4.1 });
    expect(allows(won, { last: "won", minGoals: 3, minRating: 9 })).toBe(true);
    expect(allows(won, { last: "lost" })).toBe(false);
    expect(allows(won, { minGoals: 4 })).toBe(false);
    expect(allows(lost, { last: "lost", maxRating: 4.8 })).toBe(true);
    expect(allows(lost, { last: "won" })).toBe(false);
    expect(allows(after(save, { ours: 1, theirs: 1 }), { last: "won" })).toBe(false);
    expect(allows(after(save, { ours: 1, theirs: 1 }), { last: "lost" })).toBe(false);
  });

  it("do not say that a regular was left out", () => {
    expect(allows(after(save, { ours: 1, theirs: 0 }), { benched: true })).toBe(false);
    expect(allows(after(save, { ours: 1, theirs: 0, unused: true }), { benched: true })).toBe(true);
    // Nothing has been played yet.
    expect(allows({ ...save, lastResult: null }, { benched: true })).toBe(false);
  });

  it("do not count a match for a club the player has left", () => {
    const moved = { ...after(save, { ours: 3, theirs: 0, goals: 3 }), clubId: "sport-lisbonera" };
    expect(allows(moved, { minGoals: 1 })).toBe(false);
  });

  it("know who is on the fixture list", () => {
    const { fixture } = nextFixture(save)!;
    const opponent = fixture.home === save.clubId ? fixture.away : fixture.home;
    expect(allows(save, { match: true })).toBe(true);
    expect(allows(save, { oldClub: true })).toBe(false);
    const returning = { ...save, clubs: [{ clubId: opponent, fromWeek: 1 }, ...save.clubs] };
    expect(allows(returning, { oldClub: true })).toBe(true);
    expect(allows(save, { final: true })).toBe(fixture.roundName === "Final");
  });

  it("know the history of the player and the club", () => {
    const year = {
      season: "2025/26",
      clubId: save.clubId,
      division: 3,
      position: 1,
      appearances: 30,
      goals: 1,
      assists: 1,
      average: 6.5,
    };
    const up = { ...save, history: [year, year, year] };
    expect(allows(save, { newClub: true })).toBe(true);
    expect(allows(up, { newClub: true })).toBe(false);
    expect(allows(up, { moved: "up" })).toBe(true);
    expect(allows(up, { moved: "down" })).toBe(false);
    expect(allows({ ...save, history: [{ ...year, division: 1 }] }, { moved: "down" })).toBe(true);
    expect(allows({ ...save, history: [{ ...year, clubId: "x" }] }, { moved: "up" })).toBe(false);
    expect(allows(up, { minYearsHere: 3 })).toBe(true);
    expect(allows(up, { minYearsHere: 4 })).toBe(false);
    expect(
      allows({ ...up, history: [year, { ...year, clubId: "x" }, year] }, { minYearsHere: 2 }),
    ).toBe(false);
  });

  it("know when an attacker has not scored", () => {
    const played = (goals: number, appearances: number) => ({
      ...save,
      stats: { ...save.stats, goals, appearances },
    });
    expect(allows(played(0, 9), { goalless: true })).toBe(true);
    expect(allows(played(1, 9), { goalless: true })).toBe(false);
    expect(allows(played(0, 2), { goalless: true })).toBe(false);
  });
});

describe("the pace of a career", () => {
  it("leaves a scene alone for some seasons, unless there is a new reason", () => {
    const seen = { ...midSeason(), season: 6, tags: ["coach-doubts"] };
    const can = (id: string, save: Save) => eligibleEvents(save).some((event) => event.id === id);
    const doubts = (season: number) => ({
      "coach-doubts": { title: "", choice: "", season, week: 3 },
    });
    expect(can("doubts-door", seen)).toBe(true);
    expect(can("doubts-door", { ...seen, lastSeen: { "doubts-door": 4 } })).toBe(false);
    const again = { ...seen, lastSeen: { "doubts-door": 4 }, causes: doubts(6) };
    expect(can("doubts-door", again)).toBe(true);
    expect(can("doubts-door", { ...again, lastSeen: { "doubts-door": 5 } })).toBe(false);
    expect(can("doubts-door", { ...seen, lastSeen: { "doubts-door": 1 } })).toBe(true);
  });

  it("begins at most two storylines in a season", () => {
    const opens = (save: Save) => eligibleEvents(save).filter((event) => event.opensStory).length;
    const save = { ...midSeason(), player: { ...midSeason().player, age: 28 } };
    expect(opens(save)).toBeGreaterThan(3);
    expect(opens({ ...save, seenEvents: ["next-locker"] })).toBeGreaterThan(3);
    expect(opens({ ...save, seenEvents: ["next-locker", "two-clients"] })).toBe(0);
  });

  it("lets older scenes come back sooner rather than have nothing to tell", () => {
    const save = { ...midSeason(), season: 3 };
    const all = eligibleEvents(save).map((event) => event.id);
    const usual = all.filter((id) => !getEvent(id)!.once);
    // Everything that could come up did, two seasons ago.
    const told = (season: number) => ({
      ...save,
      everSeen: all,
      lastSeen: Object.fromEntries(all.map((id) => [id, season])),
    });
    expect(usual.length).toBeGreaterThan(5);
    expect(eligibleEvents(told(1)).map((event) => event.id)).toEqual(expect.arrayContaining(usual));
    // Last season is too soon, whatever is left.
    expect(eligibleEvents(told(2)).filter((event) => !event.again)).toEqual([]);
  });

  it("gives the big steps in a life a chance that new scenes do not dilute", () => {
    const met = Array.from({ length: 300 }, (_, seed) => {
      const save = midSeason(seed);
      return pickScene({ ...save, player: { ...save.player, age: 24 } })?.eventId ?? "";
    }).filter((id) => id.startsWith("meet-")).length;
    expect(met / 300).toBeGreaterThan(0.06);
    expect(met / 300).toBeLessThan(0.2);
  });

  it("does not play the same fixture the same way every season", () => {
    // The same week of the same calendar, with the same squad, in five different years.
    const played = [0, 1, 2, 3, 4].map((season) => {
      let save: Save = { ...midSeason(), season };
      const { week } = save;
      while (save.week === week && save.phase !== "done") save = step(save, () => "safe");
      const report = save.lastResult?.matches[0];
      expect(report).toBeDefined();
      return JSON.stringify([report!.score, report!.minutes, report!.events]);
    });
    expect(new Set(played).size).toBeGreaterThan(3);
  });

  it("does not open every summer with the same words", () => {
    let save = playSeason(newGame(choices("CB"), startClub, 4));
    const seen: string[] = [];
    for (let summer = 0; summer < 3; summer++) {
      save = startNextSeason(save, save.clubId);
      while (save.scene?.eventId.startsWith("farewell:")) save = step(save);
      seen.push(save.scene!.eventId);
      save = { ...save, phase: "done", preseason: null, scene: null, week: 41 };
    }
    expect(new Set(seen).size).toBe(3);
  });
});

describe("an injured player", () => {
  it("rests, whatever the plan says", () => {
    const save = { ...midSeason(), injuredUntil: 12 };
    save.player = { ...save.player, energy: 40 };
    const { xp } = save.player;
    let next = submitTraining(save, { focus: "pace", intensity: "heavy" });
    while (next.phase === "scene") next = step(next, () => "safe");
    const training = next.feed.findLast((item) => item.type === "training");
    expect(training).toMatchObject({ note: "Recovery", gains: [] });
    expect(next.player.xp.pace).toBeLessThanOrEqual(xp.pace + 60);
    expect(next.player.energy).toBeGreaterThan(40);
  });
});
