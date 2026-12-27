import { describe, expect, it } from "vitest";
import { getEvent, EVENTS } from "./events";
import {
  REASONS,
  REUNION_TONES,
  farewellEvent,
  farewellWords,
  reunionEvent,
  reunionWords,
} from "./farewell";
import { currentScene, newGame, submitChoice, submitTraining } from "./game";
import { sharesLanguage, type Role } from "./people";
import { emptyPoints } from "./player";
import { ensurePeople, goodbyeTo, meetsRequirements } from "./story";
import { holderKey, reasonFor } from "./staff";
import { saveSchema, type Save } from "./state";

const ROLES = ["coach", "captain", "rival", "friend"] as const;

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

/** A save in the middle of a season where the team-mate has a goodbye due. */
function leaving(seed: number, reason: "choice" | "wants-out" | "pushed-out"): Save {
  const save = start(seed);
  ensurePeople(save, ["friend", "coach"]);
  save.preseason = null;
  save.scene = null;
  save.phase = "training";
  save.week = 21;
  save.departures = [{ key: holderKey(save, "friend"), role: "friend", reason, week: 21 }];
  return save;
}

const atGoodbye = (save: Save) =>
  submitTraining(save, { focus: "technique", intensity: "balanced" });

describe("scenes about leaving and meeting again", () => {
  const events = [
    ...ROLES.flatMap((role) =>
      REASONS.flatMap((reason) =>
        Array.from({ length: farewellWords(reason) }, (_, words) =>
          farewellEvent(reason, role, words)!,
        ),
      ),
    ),
    ...ROLES.flatMap((role) =>
      REUNION_TONES.flatMap((tone) =>
        Array.from({ length: reunionWords(tone) }, (_, words) => reunionEvent(tone, role, words)!),
      ),
    ),
  ];

  it("can be found again from a save by id", () => {
    for (const event of events) expect(getEvent(event.id)).toEqual(event);
    for (const id of [
      "farewell:bored:friend",
      "farewell:choice:nobody",
      "reunion:odd:friend",
      "reunion:warm:friend:99",
      "reunion:warm:friend:x",
    ]) {
      expect(getEvent(id)).toBeUndefined();
    }
  });

  it("offers one choice of each risk", () => {
    for (const event of events) {
      expect(event.options.map((option) => option.risk)).toEqual(["safe", "balanced", "risky"]);
    }
  });

  it("only names people who are in the scene", () => {
    for (const event of [...events, ...EVENTS]) {
      const text = [
        ...event.lines.map((line) => line.text),
        ...event.options.flatMap((option) => [
          option.say ?? "",
          ...Object.values(option.outcomes).map((outcome) => outcome.text),
        ]),
      ].join(" ");
      // Whoever may be a woman is “{agent:he}”, and a label cannot say it at all.
      const labels = event.options.map(({ label }) => label).join(" ");
      expect(labels, event.id).not.toContain("{");
      const named = [...text.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]?.split(":")[0]);
      for (const token of named) {
        if (["player", "club", "opponent"].includes(token!)) continue;
        // The club that has lent the player.
        if (token === "owner" && event.requires?.onLoan) continue;
        expect(event.roles, `${event.id} names {${token}}`).toContain(token as Role);
      }
      for (const line of event.lines) if (line.who) expect(event.roles).toContain(line.who);
    }
  });

  it("only sends away or keeps someone who is in the scene", () => {
    for (const event of [...events, ...EVENTS]) {
      for (const option of event.options) {
        for (const outcome of Object.values(option.outcomes)) {
          for (const effect of outcome.effects ?? []) {
            if (effect.type === "depart" || effect.type === "stay") {
              expect(event.roles, event.id).toContain(effect.role);
            }
          }
        }
      }
    }
  });
});

describe("a goodbye", () => {
  it("comes before anything else that week, with the person who is going", () => {
    const save = atGoodbye(leaving(4, "choice"));
    expect(save.scene?.eventId).toMatch(/^farewell:choice:friend/);
    expect(save.scene?.cast.friend).toBe(save.departures[0]?.key);
  });

  it("ends with them gone, and a card saying where", () => {
    const before = atGoodbye(leaving(4, "choice"));
    const key = before.scene?.cast.friend ?? "";
    const after = submitChoice(before, currentScene(before)!.event.options[0]!.id);
    expect(after.departures).toEqual([]);
    expect(after.people[key]?.clubId).not.toBe(after.clubId);
    expect(after.feed).toContainEqual(
      expect.objectContaining({ type: "transfer", who: key, label: "Your team-mate" }),
    );
    expect(holderKey(after, "friend")).not.toBe(key);
    // Nothing is said after the outcome of a goodbye.
    expect(after.feed.slice(before.feed.length).map((item) => item.type)).not.toContain("speech");
    expect(saveSchema.safeParse(after).success).toBe(true);
  });

  it("can end with them staying", () => {
    // Asking them to stay is a risk: look for a save where it comes off and one where it fails.
    const results = Array.from({ length: 40 }, (_, seed) => {
      const before = atGoodbye(leaving(seed, "choice"));
      const key = before.scene?.cast.friend ?? "";
      const after = submitChoice(before, "stay");
      return after.people[key]?.clubId === after.clubId;
    });
    expect(results).toContain(true);
    expect(results).toContain(false);
  });

  it("brings in the manager when someone is being pushed out", () => {
    const save = atGoodbye(leaving(4, "pushed-out"));
    expect(currentScene(save)?.event.roles).toEqual(["friend", "coach"]);
    expect(save.scene?.cast.coach).toBe(holderKey(save, "coach"));
  });

  it("never says a manager asked to leave", () => {
    const save = leaving(4, "choice");
    const coach = save.people[holderKey(save, "coach")]!;
    save.relationships[coach.key] = -60;
    expect(reasonFor(save, coach, "moved")).toBe("choice");
    expect(reasonFor(save, coach, "sacked")).toBe("sacked");
  });
});

describe("a falling-out", () => {
  it("can leave someone wanting out when the next window opens", () => {
    const left: Save[] = [];
    for (let seed = 0; seed < 80 && left.length === 0; seed++) {
      const save = start(seed);
      const cast = ensurePeople(save, ["captain", "friend"]);
      save.preseason = null;
      save.week = 10;
      save.phase = "scene";
      save.scene = { eventId: "bust-up", cast };
      const after = submitChoice(save, "side");
      if (after.departures.length > 0) left.push(after);
    }
    expect(left[0]?.departures[0]).toMatchObject({
      role: "friend",
      reason: "pushed-out",
      week: 21,
    });
  });
});

describe("languages", () => {
  it("knows who already speaks the language", () => {
    expect(sharesLanguage("Portugal", "Brazil")).toBe(true);
    expect(sharesLanguage("England", "Nigeria")).toBe(true);
    expect(sharesLanguage("Italy", "Portugal")).toBe(false);
    expect(sharesLanguage("Spain", "Japan")).toBe(false);
  });

  it("is only a problem on arriving from somewhere it is not spoken", () => {
    const lost = getEvent("language")!;
    const at = (clubId: string, beforeId: string) => {
      const save = start(6);
      const past = { season: "2026/27", division: 2, position: 5, average: 6.8 };
      save.history = [{ ...past, clubId: beforeId, appearances: 20, goals: 0, assists: 0 }];
      save.clubId = clubId;
      save.week = 5;
      return meetsRequirements(save, lost);
    };
    expect(at("crewe-railwaymen", "torrense-sc")).toBe(true);
    expect(at("blackburn-roses", "crewe-railwaymen")).toBe(false);
    expect(at("varzinista-sc", "torrense-sc")).toBe(false);
  });
});

describe("the words for it", () => {
  it("are not the same again until all of them have been used", () => {
    const save = leaving(4, "choice");
    const used = new Set<string>();
    for (let season = 1; season <= farewellWords("choice"); season++) {
      save.season = season;
      const { id } = goodbyeTo(save, "choice", season % 2 ? "friend" : "captain");
      save.lastSeen[id] = season;
      used.add(id.split(":")[3] ?? "0");
    }
    expect(used.size).toBe(farewellWords("choice"));
  });
});
