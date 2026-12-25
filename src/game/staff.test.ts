import { describe, expect, it } from "vitest";
import { describePerson } from "./characters";
import {
  currentScene,
  newGame,
  nextWeek,
  startNextSeason,
  submitChoice,
  submitFullTime,
  submitKickOff,
  submitMoment,
  submitTraining,
} from "./game";
import { matchView } from "./matchplay";
import { emptyPoints } from "./player";
import { seasonFor } from "./seasonData";
import { SEAT_ROLES, holderKey, midSeasonSackings, personAt, summerTurnover } from "./staff";
import { saveSchema, type Save } from "./state";
import { clubStaff, reunions } from "./views";
import { CLUBS } from "./world";

const start = (seed: number): Save =>
  newGame(
    {
      firstName: "Test",
      lastName: "Player",
      nationality: "Portugal",
      position: "CM",
      backgroundId: "academy",
      strengthId: "silky",
      flawId: "shy",
      points: { ...emptyPoints(), vision: 5 },
    },
    "torrense-sc",
    seed,
  );

function play(save: Save): Save {
  let current = save;
  for (let guard = 0; current.phase !== "done" && guard < 600; guard++) {
    if (current.phase === "training") {
      current = submitTraining(current, { focus: "technique", intensity: "balanced" });
    } else if (current.phase === "scene") {
      current = submitChoice(current, currentScene(current)?.event.options[0]?.id ?? "");
    } else if (current.phase === "result") current = nextWeek(current);
    else {
      const view = matchView(current);
      if (!view?.state.kickedOff) current = submitKickOff(current);
      else if (view.moment) current = submitMoment(current, view.moment.moment.options[0].id);
      else current = submitFullTime(current);
    }
  }
  return current;
}

/** Applies one summer to a copy of a finished season. */
function summer(finished: Save) {
  const draft = structuredClone(finished);
  draft.season += 1;
  const changes = summerTurnover(draft, seasonFor(finished, 40), finished.clubStates);
  return { draft, changes };
}

describe("living clubs", () => {
  const finished = play(start(3));

  it("replaces managers and players over a summer", () => {
    const { draft, changes } = summer(finished);
    const changed = Object.keys(draft.seats).length;
    expect(changed).toBeGreaterThan(30);
    expect(changed).toBeLessThan(CLUBS.length * SEAT_ROLES.length * 0.5);
    expect(
      changes.world.some((line) => line.includes("manager") || line.includes("retiring")),
    ).toBe(true);
  });

  it("gives a job to someone new when it is vacated", () => {
    const { draft } = summer(finished);
    // Only seats this summer changed: some changed halfway through the season already.
    const [seat] = Object.keys(draft.seats).filter(
      (id) => id.endsWith(":coach") && draft.seats[id] !== finished.seats[id],
    );
    const clubId = seat!.split(":")[0]!;
    expect(holderKey(draft, "coach", clubId)).not.toBe(holderKey(finished, "coach", clubId));
    expect(personAt(draft, "coach", clubId).name).not.toBe(
      personAt(finished, "coach", clubId).name,
    );
    expect(clubStaff(draft, clubId).manager).toBe(personAt(draft, "coach", clubId).name);
  });

  it("keeps the people the player knows as the same people, wherever they go", () => {
    let moved = 0;
    // Few people the player knows move in one summer, so the same year ends many times.
    for (let year = 0; year < 40; year++) {
      const before = { ...finished, season: year };
      const { draft } = summer(before);
      for (const person of Object.values(draft.people)) {
        const was = before.people[person.key]!;
        expect(person.name).toBe(was.name);
        if (person.status !== "moved" || person.clubId === was.clubId) continue;
        moved += 1;
        expect(person.metAt).toBe(was.metAt);
        // They really hold the job at their new club.
        expect(holderKey(draft, person.role, person.clubId)).toBe(person.key);
        expect(describePerson(person, draft.clubId)).toMatch(/your former|a journalist|manager of/);
        expect(reunions(draft, person.clubId!).join(" ")).toContain(
          person.role === "journalist" ? "" : person.name,
        );
      }
    }
    expect(moved).toBeGreaterThan(2);
  });

  it("retires players the player knows once they are old", () => {
    const draft = structuredClone(finished);
    for (const person of Object.values(draft.people)) {
      if (person.role === "captain") person.age = 37;
    }
    let retired = false;
    for (let i = 0; i < 6 && !retired; i++) {
      draft.season += 1;
      summerTurnover(draft, seasonFor(finished, 40), finished.clubStates);
      retired = Object.values(draft.people).some((p) => p.status === "retired");
    }
    expect(retired).toBe(true);
    const old = Object.values(draft.people).find((p) => p.status === "retired")!;
    expect(describePerson(old, draft.clubId)).toContain("retired");
  });

  it("sacks some managers of struggling clubs halfway through", () => {
    const draft = structuredClone(finished);
    draft.seats = {};
    const changes = midSeasonSackings(draft, seasonFor(finished, 19));
    const seats = Object.keys(draft.seats);
    expect(seats.length).toBeGreaterThan(0);
    expect(seats.length).toBeLessThanOrEqual(9);
    expect(seats.every((id) => id.endsWith(":coach"))).toBe(true);
    expect(changes.world.length + changes.personal.length).toBeGreaterThan(0);
  });

  it("stays consistent and loadable over many seasons", () => {
    let save = finished;
    for (let year = 0; year < 8; year++) {
      save = play(startNextSeason(save, save.offers[0] ?? save.clubId));
      const holders = Object.values(save.seats);
      expect(new Set(holders).size).toBe(holders.length);
      for (const person of Object.values(save.people)) {
        if (!person.metAt || person.status === "retired") continue;
        expect(holderKey(save, person.role, person.clubId)).toBe(person.key);
      }
    }
    expect(saveSchema.safeParse(save).success).toBe(true);
    expect(JSON.stringify(save).length).toBeLessThan(900_000);
  }, 120_000);

  it("still loads a save from before clubs came alive", () => {
    const old = JSON.parse(JSON.stringify(start(2))) as Record<string, unknown>;
    delete old.seats;
    delete old.worldNews;
    expect(saveSchema.safeParse(old).success).toBe(true);
  });
});
