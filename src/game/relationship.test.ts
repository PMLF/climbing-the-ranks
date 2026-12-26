import { describe, expect, it } from "vitest";
import { EVENTS, getEvent } from "./events";
import { FIRST_DATES } from "./dates";
import { MEETINGS } from "./meetings";
import { newGame, submitChoice, submitTraining } from "./game";
import { choices, startClub } from "./playthrough";
import { holderKey } from "./staff";
import { saveSchema, type Save } from "./state";
import {
  applyEffects,
  eligibleEvents,
  ensurePeople,
  planTalk,
  plannedTalk,
  talksWith,
} from "./story";

function together(...tags: string[]): Save {
  const save = newGame(choices("CM"), startClub, 3);
  Object.assign(save, { preseason: null, scene: null, phase: "training", week: 10 });
  save.player.age = 25;
  const cast = ensurePeople(save, ["partner"]);
  applyEffects(save, [{ type: "partner", stage: "together" }], cast);
  save.tags.push(...tags);
  return save;
}
const plan = { focus: "vision", intensity: "light" } as const;
const partnerOf = (save: Save) => holderKey(save, "partner");

describe("a relationship is up to the player", () => {
  it("is never ended by the dice of an ordinary evening", () => {
    // Only where nothing had begun yet, or where ending it is what the scene is about.
    const about = [...MEETINGS.map(({ id }) => id), ...FIRST_DATES];
    const ends = [...EVENTS]
      .filter((event) =>
        event.options.some((option) =>
          Object.values(option.outcomes).some(({ effects = [] }) =>
            effects.some((effect) => effect.type === "partner" && effect.stage === "over"),
          ),
        ),
      )
      .map(({ id }) => id);
    expect(ends.filter((id) => !about.includes(id)).sort()).toEqual([
      "break-up",
      "divorce",
      "partner-doubts",
    ]);
  });

  it("never leads to an engagement the player did not ask for", () => {
    for (const event of EVENTS) {
      for (const option of event.options) {
        for (const { effects = [] } of Object.values(option.outcomes)) {
          if (effects.some((effect) => effect.type === "partner" && effect.stage === "engaged")) {
            expect(event.id === "proposal" || option.id === "now", event.id).toBe(true);
          }
        }
      }
    }
    expect(eligibleEvents(together("living-together")).map(({ id }) => id)).not.toContain(
      "proposal",
    );
  });

  it("can be ended, whatever the dice say", () => {
    const save = planTalk(together(), "break-up");
    expect(plannedTalk(save)).toBe("break-up");
    const talking = submitTraining(save, plan);
    expect(talking.scene?.eventId).toBe("break-up");
    const after = submitChoice(talking, "kind");
    expect(after.tags).not.toContain("has-partner");
    expect(after.people[partnerOf(save)]?.bond).toBe("ex");
    expect(saveSchema.safeParse(after).success).toBe(true);
  });

  it("can be thought better of, before the talk and during it", () => {
    const save = together();
    expect(plannedTalk(planTalk(planTalk(save, "break-up"), null))).toBeNull();
    const after = submitChoice(submitTraining(planTalk(save, "break-up"), plan), "stay");
    expect(after.tags).toContain("has-partner");
  });

  it("offers what fits, to the right person", () => {
    const save = together();
    expect(talksWith(save, partnerOf(save))).toEqual(["move-in", "proposal", "break-up"]);
    const home = together("living-together");
    expect(talksWith(home, partnerOf(home))).toEqual(["proposal", "break-up"]);
    expect(talksWith(save, holderKey(save, "coach"))).toEqual([]);
    const engaged = together("living-together", "engaged");
    expect(talksWith(engaged, partnerOf(engaged))).toEqual(["break-up"]);
    const married = together("married");
    expect(talksWith(married, partnerOf(married))).toEqual(["divorce"]);
    expect(planTalk(married, "proposal")).toBe(married);
    const single = newGame(choices("CM"), startClub, 3);
    expect(talksWith(single, partnerOf(single))).toEqual([]);
  });

  it("is asked about when she has been unhappy for a long time, and only then", () => {
    const save = together();
    const asks = (value: number) =>
      eligibleEvents({ ...save, relationships: { [partnerOf(save)]: value } }).some(
        ({ id }) => id === "partner-doubts",
      );
    expect(asks(-30)).toBe(true);
    expect(asks(0)).toBe(false);
  });

  it("gives a proposal three ways, and she may still say no", () => {
    const { options } = getEvent("proposal")!;
    for (const option of options) {
      const engaged = (tier: "setback" | "success") =>
        option.outcomes[tier].effects?.some(
          (effect) => effect.type === "partner" && effect.stage === "engaged",
        );
      expect(engaged("success")).toBe(true);
      expect(engaged("setback")).toBeFalsy();
    }
  });
});
