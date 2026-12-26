import { describe, expect, it } from "vitest";
import { newGame, startNextSeason } from "./game";
import { FIRST_DATES } from "./dates";
import { MEETINGS } from "./meetings";
import { choices, playSeason, startClub } from "./playthrough";
import { holderKey } from "./staff";
import { applyEffects, eligibleEvents, ensurePeople, planTalk, talksWith } from "./story";

describe("partners", () => {
  const adult = (seed: number) => {
    const first = playSeason(newGame(choices(), startClub, seed));
    return startNextSeason(first, first.clubId);
  };

  it("never start before the player is 18", () => {
    const save = playSeason(newGame(choices(), startClub, 3), () => "risky");
    expect(Object.values(save.people).some((person) => person.role === "partner")).toBe(false);
  });

  it("can lead to marriage, and the wife takes the player's last name after her own", () => {
    let save = adult(3);
    save.player.age = 24;
    applyEffects(save, [{ type: "partner", stage: "together" }], ensurePeople(save, ["partner"]));
    const key = holderKey(save, "partner");
    const before = save.people[key]!.name;
    // She may need asking more than once. The wedding is in the summer after that.
    for (let year = 0; year < 10 && !save.tags.includes("married"); year++) {
      if (talksWith(save, key).includes("proposal")) save = planTalk(save, "proposal");
      save = playSeason(save, () => "safe");
      save = startNextSeason(save, save.clubId);
    }
    expect(save.people[key]).toMatchObject({ bond: "married", name: `${before} Player` });
  }, 60_000);

  it("can be met in enough ways for a whole career", () => {
    const single = { ...adult(3), week: 10, preseason: null };
    single.player.age = 24;
    const met = () => eligibleEvents(single).filter((event) => MEETINGS.includes(event));
    expect(met()).toHaveLength(MEETINGS.length);
    expect(MEETINGS.length).toBeGreaterThanOrEqual(8);
    // The same evening does not come round again for years.
    single.everSeen = [MEETINGS[0]!.id];
    single.lastSeen = { [MEETINGS[0]!.id]: single.season };
    expect(met()).not.toContain(MEETINGS[0]);
  });

  it("are met once a season at most", () => {
    const single = { ...adult(3), week: 10, preseason: null };
    single.player.age = 24;
    single.seenEvents = [MEETINGS[0]!.id];
    expect(eligibleEvents(single).filter((event) => MEETINGS.includes(event))).toEqual([]);
  });

  it("have a different first date each time, and none left over from last season", () => {
    const save = { ...adult(3), week: 10, everSeen: [] as string[] };
    const seen = FIRST_DATES.map(() => {
      save.scheduled = [];
      applyEffects(save, [{ type: "schedule", eventId: "first-date", inWeeks: 2 }], {});
      save.everSeen.push(save.scheduled[0]!.eventId);
      return save.scheduled[0]!.eventId;
    });
    expect([...seen].sort()).toEqual([...FIRST_DATES].sort());
    const done = playSeason(adult(3));
    done.scheduled = FIRST_DATES.map((eventId) => ({ eventId, week: 60, cast: {} }));
    expect(
      startNextSeason(done, done.clubId).scheduled.filter((e) => FIRST_DATES.includes(e.eventId)),
    ).toEqual([]);
  });

  it("goes through the steps again with somebody new, and only then", () => {
    const save = { ...adult(3), everSeen: ["move-in", "parent-ill"] };
    applyEffects(save, [{ type: "partner", stage: "together" }], ensurePeople(save, ["partner"]));
    expect(save.everSeen).toContain("move-in");
    applyEffects(save, [{ type: "partner", stage: "over" }], {
      partner: holderKey(save, "partner"),
    });
    expect(save.everSeen).toEqual(["parent-ill"]);
  });
});
