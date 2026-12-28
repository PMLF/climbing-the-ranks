import { describe, expect, it } from "vitest";
import { leaveOpen } from "./cliffhanger";
import { EVENTS, getEvent } from "./events";
import { nextWeek, newGame, startNextSeason, submitTraining } from "./game";
import { breakAfter } from "./national/camp";
import { choices, startClub, step } from "./playthrough";
import { saveSchema, type Save } from "./state";
import { HINTS } from "./stories/hints";
import { renderText } from "./story";

/** What was left open, by season and week, and what the week after began with. */
function playOut(seed: number, seasons: number) {
  const left: { kind: string; text: string; answer: string | null; season: number }[] = [];
  let save = newGame(choices(seed % 2 ? "ST" : "CB"), startClub, seed);
  for (let guard = 0; guard < 1500 * seasons && save.season < seasons; guard++) {
    if (save.phase === "done") {
      save = startNextSeason(save, save.clubId);
      continue;
    }
    if (save.phase === "retired") break;
    const { phase, week } = save;
    const last = save.feed.at(-1);
    if (phase === "result" && last?.type === "open") {
      let then = nextWeek(save);
      expect(then.week).toBe(week + 1);
      then = submitTraining(then, { intensity: "balanced" });
      const answer = then.scene ? getEvent(then.scene.eventId)!.id : null;
      left.push({ kind: last.kind, text: last.text, answer, season: save.season });
    }
    save = step(save);
  }
  return { left, save };
}

describe("a week that ends with something open", () => {
  const careers = [3, 4, 5].map((seed) => playOut(seed, 4));
  const left = careers.flatMap((career) => career.left);

  it("is always answered in the next one, by the scene it hinted at", () => {
    expect(left.length).toBeGreaterThan(30);
    for (const { kind, text, answer } of left) {
      expect(answer, text).not.toBeNull();
      if (kind === "chapter") expect(getEvent(answer!)!.title).toBe(text);
      else expect(HINTS[answer!]?.kind, text).toBe(kind);
    }
  });

  it("happens now and then, not every week, and never twice the same way in a career", () => {
    for (const { left: open } of careers) {
      expect(open.length / 4).toBeGreaterThan(3);
      expect(open.length / 4).toBeLessThan(18);
      const hints = open.filter(({ kind }) => kind !== "chapter").map(({ text }) => text);
      expect(new Set(hints).size).toBe(hints.length);
    }
  });

  it("leaves a save that can be read back", () => {
    for (const { save } of careers) expect(saveSchema.safeParse(save).success).toBe(true);
  });
});

describe("when something is left open", () => {
  it("does not hint at a scene the player already knows", () => {
    const save = newGame(choices(), startClub, 3);
    Object.assign(save, { preseason: null, scene: null, phase: "result", season: 20 });
    const hinted = () => {
      let count = 0;
      for (let week = 2; week < 40; week++) {
        const draft = { ...structuredClone(save), week, scheduled: [] };
        leaveOpen(draft);
        if (draft.scheduled.length > 0) count++;
      }
      return count;
    };
    expect(hinted()).toBeGreaterThan(0);
    save.everSeen = Object.keys(HINTS);
    save.lastSeen = Object.fromEntries(save.everSeen.map((id) => [id, 0]));
    expect(hinted()).toBe(0);
  });

  /** A save at the end of a week, with a chapter due in the next one. */
  function endOf(week: number, change: (save: Save) => void = () => {}): Save {
    const save = newGame(choices(), startClub, 3);
    Object.assign(save, { preseason: null, scene: null, phase: "result", week });
    const { id } = EVENTS.find(({ followUp, atClub }) => followUp && !atClub)!;
    save.scheduled = [{ eventId: id, week: week + 1, cast: {} }];
    change(save);
    leaveOpen(save);
    return save;
  }
  const isOpen = (save: Save) => save.feed.at(-1)?.type === "open";

  it("names the next chapter of a story, unless that is further off", () => {
    expect(isOpen(endOf(10))).toBe(true);
    const later = endOf(10, (save) => (save.scheduled[0]!.week = 14));
    expect(later.feed.at(-1)).not.toMatchObject({ kind: "chapter" });
  });

  it("does not promise what a goodbye, a break or the summer would put off", () => {
    expect(isOpen(endOf(40))).toBe(false);
    expect(isOpen(endOf(19))).toBe(false);
    const leaving = endOf(10, (save) => {
      save.departures = [{ key: "somebody", role: "coach", reason: "choice", week: 11 }];
    });
    expect(isOpen(leaving)).toBe(false);
    const weeks = Array.from({ length: 39 }, (_, i) => i + 1);
    const breaks = weeks.filter((week) => breakAfter(endOf(week)));
    expect(breaks.length).toBeGreaterThan(0);
    for (const week of breaks) expect(isOpen(endOf(week)), String(week)).toBe(false);
  });
});

describe("the hints", () => {
  const entries = Object.entries(HINTS);

  it("belong to scenes that can come up by themselves, whatever the last match was like", () => {
    for (const [id] of entries) {
      const event = getEvent(id);
      expect(event, id).toBeDefined();
      expect(event!.followUp, id).toBeFalsy();
      const need = event!.requires ?? {};
      for (const about of ["last", "match", "benched", "leftOut", "final", "against"] as const) {
        expect(need[about], id).toBeUndefined();
      }
    }
  });

  it("only name people who are in the scene, and are each their own", () => {
    const save = newGame(choices(), startClub, 3);
    const { key } = Object.values(save.people)[0]!;
    for (const [id, { text }] of entries) {
      const cast = Object.fromEntries(getEvent(id)!.roles.map((role) => [role, key]));
      expect(renderText(text, save, cast), id).not.toContain("{");
    }
    expect(new Set(entries.map(([, { text }]) => text)).size).toBe(entries.length);
  });
});
