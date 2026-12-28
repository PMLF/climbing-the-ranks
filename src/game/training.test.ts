import { describe, expect, it } from "vitest";
import { newGame, submitTraining } from "./game";
import { startClub, choices } from "./playthrough";
import { ATTRIBUTES, POSITIONS } from "./player";
import { parseSave, type Save } from "./state";
import { PEER } from "./stories/peer";
import { coachPlan, drillBoost } from "./training";

const base = newGame(choices("CM"), startClub, 1);
const at = (week: number, over: Partial<Save["player"]> = {}): Save => ({
  ...base,
  phase: "training",
  preseason: null,
  scene: null,
  // His first scene would come in every one of these weeks.
  everSeen: PEER.map(({ id }) => id),
  week,
  player: { ...base.player, energy: 80, ...over },
});
const WEEKS = Array.from({ length: 200 }, (_, i) => i + 1);

describe("the coach's plan for the week", () => {
  it("is the same however often it is asked for, and not the same every week", () => {
    expect(coachPlan(at(4))).toEqual(coachPlan(at(4)));
    expect(new Set(WEEKS.map((week) => coachPlan(at(week)).focus)).size).toBe(6);
  });

  it("has something to do with the ball for every position, every week", () => {
    for (const position of POSITIONS) {
      for (const week of WEEKS.slice(0, 60)) {
        const { focus, drill, says } = coachPlan(at(week, { position }));
        expect(focus).not.toBe("rest");
        expect(drill).not.toBeNull();
        expect(says).not.toBe("");
        // Nobody asks an outfield player to go in goal.
        if (position !== "GK") expect(drill).not.toBe("save");
      }
    }
  });

  it("works more on what the player lacks", () => {
    const weeks = (technique: number) =>
      WEEKS.filter(
        (week) =>
          coachPlan(at(week, { attributes: { ...base.player.attributes, technique } })).focus ===
          "technique",
      ).length;
    expect(weeks(3)).toBeGreaterThan(weeks(16) * 1.5);
  });

  it("looks back on a match only once there has been one", () => {
    const said = (save: (week: number) => Save) =>
      WEEKS.some((week) => coachPlan(save(week)).says.startsWith("We were second to"));
    expect(said((week) => at(week))).toBe(false);
    expect(said((week) => ({ ...at(week), stats: { ...base.stats, appearances: 1 } }))).toBe(true);
  });

  it("lets a tired player recover, whatever was asked for", () => {
    const tired = at(4, { energy: 20 });
    expect(coachPlan(tired)).toMatchObject({ focus: "rest", drill: null });
    const after = submitTraining(tired, { intensity: "heavy", drill: 3 });
    expect(after.training?.focus ?? "rest").toBe("rest");
    if (!after.scene) expect(after.player.energy).toBeGreaterThan(tired.player.energy);
  });
});

describe("the drill of the week", () => {
  it("is worth more when it comes off, and trying it is never worse than skipping it", () => {
    expect(drillBoost(1)).toBeGreaterThan(drillBoost(0));
    expect(drillBoost(0)).toBe(drillBoost(undefined));
    // Careers saved when there were three goes a week.
    expect(drillBoost(3)).toBe(drillBoost(1));
  });

  it("makes the player better, sooner", () => {
    const grown = (drill: number) => {
      let points = 0;
      for (const week of WEEKS.slice(0, 40)) {
        const before = at(week);
        const { xp, attributes } = submitTraining(before, { intensity: "balanced", drill }).player;
        for (const key of ATTRIBUTES) {
          points += xp[key] + (attributes[key] - before.player.attributes[key]) * 80;
        }
      }
      return points;
    };
    expect(grown(1)).toBeGreaterThan(grown(0) * 1.2);
  });

  it("is told in the story, and kept in the career", () => {
    const weeks = WEEKS.slice(3, 20).map((week) =>
      submitTraining(at(week), { intensity: "balanced", drill: 1 }),
    );
    const trained = weeks.filter(({ scene }) => !scene);
    expect(trained.length).toBeGreaterThan(0);
    for (const save of trained) {
      expect(JSON.stringify(save.feed)).toContain("the drill came off");
    }
    for (const save of weeks) {
      if (save.scene) expect(save.training!.drill).toBe(1);
      expect(parseSave(JSON.parse(JSON.stringify(save)))).not.toBeNull();
    }
  });
});
