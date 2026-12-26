import { describe, expect, it } from "vitest";
import { newGame, submitChoice, submitTraining, currentScene, nextWeek } from "../game";
import { emptyPoints } from "../player";
import { parseSave, type Save } from "../state";
import { exportSave, importSave } from "../storage";
import { buildContext, careerWeek, dueThread, pickSeeds } from "./context";
import {
  applyOutcome,
  awaitingScene,
  openScene,
  outcomeRequest,
  rollReply,
  sceneRequest,
  skipScene,
} from "./engine";
import { contextSchema, outcomeSchema, requestSchema, sceneSchema } from "./schema";
import { applyEffects, ensurePeople } from "../story";
import { SEEDS } from "./seeds";

const choices = {
  firstName: "Rui",
  lastName: "Teste",
  nationality: "Portugal",
  position: "CM" as const,
  backgroundId: "academy",
  strengthId: "silky",
  flawId: "shy",
  points: { ...emptyPoints(), vision: 5 },
};

/** A generated career, past pre-season and at the first week's training. */
function start(): Save {
  let save = newGame(choices, "torrense-sc", 7, { generated: true });
  while (save.preseason !== null) {
    save = submitChoice(save, currentScene(save)!.event.options[0]!.id);
  }
  return save;
}

/** Plays on until a scene is waiting to be written. */
function toScene(from: Save = start()): Save {
  let save = from;
  for (let week = 0; week < 8; week++) {
    save = submitTraining(save, { focus: "rest", intensity: "balanced" });
    if (awaitingScene(save)) return save;
    save = nextWeek({ ...save, phase: "result" });
  }
  throw new Error("no generated scene in eight weeks");
}

const scene = sceneSchema.parse({
  title: "A word after training",
  mainRole: "coach",
  lines: [
    { who: null, text: "{coach} waits by the gate." },
    { who: "coach", text: "Could you play on the left on Saturday, {player}?" },
  ],
  options: [
    { label: "Say yes", say: "Yes, boss.", risk: "safe", attribute: "composure" },
    { label: "Ask why", say: "Why the left?", risk: "balanced", attribute: "charisma" },
    { label: "Refuse", say: "No.", risk: "risky", attribute: "charisma" },
  ],
  open: true,
});

const ending = outcomeSchema.parse({
  lines: [{ who: "coach", text: "Right. We will see." }],
  summary: "{coach} is trying you on the left.",
  consequences: {
    relationships: [{ role: "coach", change: "better" }],
    morale: "better",
    injuryWeeks: 4,
    fact: "You agreed to try playing on the left.",
    thread: { title: "The left side", summary: "A trial on the left.", nextInWeeks: 2 },
  },
});

function opened(): Save {
  const save = toScene();
  return openScene(save, scene, sceneRequest(save));
}

const safeReply = { said: "Yes, boss.", risk: "safe" as const, attribute: "composure" as const };

describe("generated scenes", () => {
  it("asks for a scene with everything the model needs, within the server's limits", () => {
    const save = toScene();
    const request = sceneRequest(save);
    expect(requestSchema.safeParse(request).success).toBe(true);
    expect(currentScene(save)).toBeNull();
    const context = buildContext(save);
    expect(context.people.map((p) => p.role)).toContain("coach");
    // Building the context must not give anyone a profile they have not earned.
    expect(Object.values(save.people).some((person) => person.role === "journalist")).toBe(false);
  });

  it("survives a reload while the scene is still to be written", () => {
    const save = toScene();
    expect(importSave(exportSave(save))).toEqual({ save });
  });

  it("puts the scene in the story with real names", () => {
    const save = opened();
    expect(awaitingScene(save)).toBe(false);
    const coach = save.people[save.scene!.cast.coach!]!;
    expect(JSON.stringify(save.feed)).toContain(coach.name);
    expect(JSON.stringify(save.feed)).not.toContain("{player}");
    expect(parseSave(save)).toEqual(save);
  });

  it("rolls the same dice if the same answer is asked for twice", () => {
    const save = opened();
    expect(rollReply(save, safeReply)).toEqual(rollReply(save, safeReply));
    expect(requestSchema.safeParse(outcomeRequest(save, safeReply)).success).toBe(true);
  });

  it("remembers what happened, brings the storyline back and plays the week", () => {
    const save = opened();
    const next = applyOutcome(save, safeReply, ending);
    expect(next.scene).toBeNull();
    expect(["match", "result"]).toContain(next.phase);
    expect(next.story!.facts.at(-1)).toContain("left");
    expect(next.story!.threads).toHaveLength(1);
    expect(next.story!.threads[0]!.due).toBe(careerWeek(save) + 2);
    expect(parseSave(next)).toEqual(next);

    const later = { ...next, week: next.week + 2 };
    expect(dueThread(later)?.title).toBe("The left side");
    const request = sceneRequest(later);
    expect(request.step === "scene" && request.due).toContain("The left side");
  });

  it("only injures you when the dice went badly", () => {
    const save = opened();
    const roll = rollReply(save, safeReply)!;
    const next = applyOutcome(save, safeReply, ending);
    const bad = roll.tier === "disaster" || roll.tier === "setback";
    expect(next.injuredUntil >= save.week).toBe(bad);
  });

  it("lets a conversation go on, but not for ever", () => {
    let save = opened();
    const going = { ...ending, next: { options: scene.options, open: false } };
    save = applyOutcome(save, safeReply, going);
    expect(save.phase).toBe("scene");
    expect(save.story!.current!.turn).toBe(2);
    save = applyOutcome(save, safeReply, going);
    save = applyOutcome(save, safeReply, going);
    expect(save.scene).toBeNull();
    expect(save.story!.current).toBeNull();
  });

  it("leaves marrying and separating to the player", () => {
    const save = opened();
    save.player.age = 24;
    const cast = ensurePeople(save, ["partner"]);
    applyEffects(save, [{ type: "partner", stage: "together" }], cast);
    const over = {
      ...ending,
      consequences: { ...ending.consequences, partner: "over" as const },
    };
    expect(applyOutcome(save, safeReply, over).tags).toContain("has-partner");
    // Someone who has been treated badly for long enough does go.
    save.relationships[cast.partner!] = -40;
    expect(applyOutcome(save, safeReply, over).tags).not.toContain("has-partner");

    for (const partner of ["engaged", "married"]) {
      const asked = { ...ending, consequences: { ...ending.consequences, partner } };
      expect(outcomeSchema.safeParse(asked).success).toBe(false);
    }
    expect(outcomeSchema.safeParse(over).success).toBe(true);
  });

  it("can be skipped when the model is not there", () => {
    const next = skipScene(toScene());
    expect(next.scene).toBeNull();
    expect(["match", "result"]).toContain(next.phase);
  });

  it("leaves written careers as they were", () => {
    expect(newGame(choices, "torrense-sc", 7).story).toBeNull();
  });
});

describe("seeds", () => {
  it("have unique names and offer a few that suit the player", () => {
    expect(new Set(SEEDS.map((s) => s.id)).size).toBe(SEEDS.length);
    const picked = pickSeeds(toScene());
    expect(picked).toHaveLength(3);
    expect(picked.every((s) => !s.partner && (s.minAge ?? 0) <= 17)).toBe(true);
  });
});

describe("what the model may answer", () => {
  it("strips control characters and cuts text that runs long", () => {
    const parsed = sceneSchema.parse({
      ...scene,
      title: `A\u0000 title ${"x".repeat(200)}`,
    });
    expect(parsed.title.startsWith("A  title")).toBe(true);
    expect(parsed.title).toHaveLength(80);
  });

  it("refuses unknown people, risks and attributes", () => {
    expect(sceneSchema.safeParse({ ...scene, mainRole: "president" }).success).toBe(false);
    const bad = [{ ...scene.options[0], attribute: "luck" }, scene.options[1]];
    expect(sceneSchema.safeParse({ ...scene, options: bad }).success).toBe(false);
  });

  it("keeps long careers within the limits sent to the server", () => {
    const save = toScene();
    save.story!.facts = Array.from({ length: 40 }, () => "f".repeat(300));
    expect(contextSchema.safeParse(buildContext(save)).success).toBe(true);
    expect(JSON.stringify(sceneRequest(save)).length).toBeLessThan(60_000);
  });
});
