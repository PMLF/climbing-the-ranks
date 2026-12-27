import { describe, expect, it } from "vitest";
import {
  armbandOf,
  hasAnotherCaptain,
  isCaptain,
  missingForArmband,
  reviewArmband,
  wear,
  whoIs,
} from "./captaincy";
import { getEvent } from "./events";
import { newGame } from "./game";
import { kickOff, prepareMatch } from "./matchplay";
import { choices, startClub } from "./playthrough";
import { seasonFor } from "./seasonData";
import { holderKey } from "./staff";
import type { Save } from "./state";
import { captainIsNeeded, eligibleEvents, ensurePeople, moveClub, rollModifier } from "./story";
import { clubStaff } from "./views";

/** Somebody who has done all there is to do. */
function leader(): Save {
  const save = newGame(choices("CM"), startClub, 9);
  save.week = 12;
  save.player.age = 26;
  save.player.attributes.charisma = 16;
  save.takers.starts = 80;
  ensurePeople(save, ["coach", "captain"]);
  save.relationships[holderKey(save, "coach")] = 50;
  save.scheduled = [];
  return save;
}
const review = (save: Save, free = true) => {
  for (save.week = 1; save.week < 40; save.week++) {
    const news = reviewArmband(save, free);
    if (news) return news;
  }
  return null;
};

describe("the armband", () => {
  it("goes to the vice-captain first, and only then to the captain", () => {
    const save = leader();
    expect(missingForArmband(save)).toEqual([]);
    expect(review(save)?.armband).toBe("vice");
    expect(armbandOf(save)).toBe("vice");
    expect(review(save)?.armband).toBe("captain");
    expect(isCaptain(save)).toBe(true);
    expect(missingForArmband(save)).toEqual([]);
    expect(review(save)).toBeNull();
  });

  it.each([
    ["age", (save: Save) => (save.player.age = 19), "to be at least 21"],
    ["starts", (save: Save) => (save.takers.starts = 24), "1 more start for the club"],
    ["trust", (save: Save) => save.tags.push("coach-doubts"), "more trust from the manager"],
    ["charisma", (save: Save) => (save.player.attributes.charisma = 5), "better charisma"],
  ])("asks for %s", (_, spoil, missing) => {
    const save = leader();
    spoil(save);
    expect(missingForArmband(save)).toEqual([missing]);
    expect(review(save)).toBeNull();
  });

  it("does not change arms in the middle of a story with the captain in it", () => {
    const save = leader();
    wear(save, "vice");
    save.scheduled = [{ eventId: "owner-wages", week: 14, cast: {} }];
    expect(captainIsNeeded(save)).toBe(true);
    expect(review(save, false)).toBeNull();
    expect(armbandOf(save)).toBe("vice");
  });

  it("is taken away by a manager who has had enough, and stays at the club", () => {
    const save = leader();
    wear(save, "captain");
    save.relationships[holderKey(save, "coach")] = -40;
    expect(review(save)?.armband).toBe("none");
    wear(save, "captain");
    moveClub(save, "man-ufc");
    expect(armbandOf(save)).toBe("none");
  });
});

describe("being the captain", () => {
  it("means that nobody else is", () => {
    const save = leader();
    const captain = save.people[holderKey(save, "captain")]!;
    expect(whoIs(save, captain)).toMatch(/^captain/);
    const before = eligibleEvents(save);
    wear(save, "captain");
    expect(whoIs(save, captain)).toBe("your vice-captain");
    expect(clubStaff(save, startClub).captain).toBe(save.player.name);
    const after = eligibleEvents(save);
    expect(before.some((event) => hasAnotherCaptain(event, getEvent))).toBe(true);
    expect(after.some((event) => hasAnotherCaptain(event, getEvent))).toBe(false);
    // There is still a lot to happen, and some of it only to a captain.
    expect(after.length).toBeGreaterThan(50);
    expect(after.some(({ id }) => id.startsWith("lead-"))).toBe(true);
    expect(before.some(({ id }) => id.startsWith("lead-"))).toBe(false);
  });

  it("sees another captain further on in a story too", () => {
    expect(hasAnotherCaptain(getEvent("owner-wages")!, getEvent)).toBe(true);
    expect(hasAnotherCaptain(getEvent("lead-old-armband")!, getEvent)).toBe(false);
  });

  it("makes people listen, and is said at kick-off", () => {
    const save = leader();
    const talk = { attribute: "charisma", role: undefined } as const;
    const before = rollModifier(save, talk, {});
    wear(save, "captain");
    expect(rollModifier(save, talk, {})).toBe(before + 1);
    const season = seasonFor(save, 40);
    const fixture = season.fixtures.find(({ home, away }) => [home, away].includes(startClub))!;
    prepareMatch(save, fixture, season, { involvement: "started", enterMinute: 0 });
    kickOff(save);
    expect(save.match!.log[0]!.text).toBe("Kick-off. You lead them out.");
  });
});
