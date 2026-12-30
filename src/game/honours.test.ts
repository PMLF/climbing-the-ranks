import { describe, expect, it } from "vitest";
import { nameWinner } from "./gala";
import { newGame } from "./game";
import { cabinet, isCelebrated, prizeOf, type Honour } from "./honours";
import { ATTRIBUTES } from "./player";
import { choices, startClub, step } from "./playthrough";
import { WORLD_PLAYER } from "./ranking";
import { saveSchema, type Save } from "./state";
import { seasonSummary } from "./views";
import { CLUBS } from "./world";

/** A season from start to end, and everything won in it as it was told. */
function told(clubId: string, seed: number): { save: Save; honours: Honour[]; finals: number } {
  let save = newGame(choices("ST"), startClub, seed);
  save.clubId = clubId;
  // Good enough to play for any of them.
  for (const attribute of ATTRIBUTES) save.player.attributes[attribute] = 16;
  const honours: Honour[] = [];
  let finals = 0;
  for (let guard = 0; save.phase !== "done" && guard < 900; guard++) {
    const before = save.feedTotal;
    save = step(save);
    const fresh = save.feed.slice(Math.max(0, save.feed.length - (save.feedTotal - before)));
    fresh.forEach((item, i) => {
      if (item.type !== "honour") return;
      honours.push(item);
      if (item.title.endsWith("Cup winners") && fresh[i - 1]?.type === "match") finals++;
    });
  }
  return { save, honours, finals };
}

const strongest = [...CLUBS]
  .filter(({ country }) => country === "POR")
  .sort((a, b) => b.rating - a.rating);

describe("what is won", () => {
  it("is told once each, and a cup right after its final", () => {
    let finals = 0;
    let titles = 0;
    for (const seed of [1, 2, 3, 4]) {
      const played = told(strongest[seed % 2]!.id, seed);
      const { save, honours } = played;
      finals += played.finals;
      const names = honours.filter(isCelebrated).map(({ title }) => title);
      expect(new Set(names).size).toBe(names.length);
      if (save.stats.appearances === 0) continue;
      const kept = save.trophies.filter(({ kind }) => kind === "team").map(({ name }) => name);
      const shown = honours.filter(({ prize }) => prize === "trophy").map(({ title }) => title);
      expect(shown.sort()).toEqual(kept.sort());
      titles += kept.filter((name) => name.endsWith("champions")).length;
      expect(saveSchema.safeParse(save).success).toBe(true);
    }
    expect(finals).toBeGreaterThan(0);
    expect(titles).toBeGreaterThan(0);
  });

  it("includes going up, but only one celebration when the league was won too", () => {
    const seen = new Set<string>();
    const second = strongest.filter(({ division }) => division === 2).slice(0, 2);
    for (let seed = 1; seed < 12 && seen.size < 2; seed++) {
      const { save, honours } = told(second[seed % 2]!.id, seed);
      const { movement, position } = seasonSummary(save);
      const up = honours.filter(({ prize }) => prize === "promotion");
      if (movement !== "Promoted") {
        expect(up).toEqual([]);
      } else if (position === 1 && save.stats.appearances > 0) {
        expect(up).toEqual([]);
        expect(honours.some(({ note }) => note?.startsWith("Promoted to the "))).toBe(true);
        seen.add("champions");
      } else {
        expect(up).toHaveLength(1);
        seen.add("promoted");
      }
    }
    expect([...seen].sort()).toEqual(["champions", "promoted"]);
  });

  it("knows each prize by the name a career keeps", () => {
    const own = (name: string) => prizeOf({ season: "2026/27", name, kind: "individual" });
    expect(prizeOf({ season: "2026/27", name: "Portuguese Cup winners", kind: "team" })).toBe(
      "trophy",
    );
    expect(own(WORLD_PLAYER)).toBe("ball");
    expect(own("Golden Boot (Portuguese First Division, 24 goals)")).toBe("boot");
    expect(own("Player of the Month")).toBe("star");
  });

  it("puts the biggest first and a monthly prize once", () => {
    const trophy = (name: string, kind: "team" | "individual" = "individual") => ({
      season: "2026/27",
      name,
      kind,
    });
    const kept = cabinet([
      trophy("Player of the Month (August, Portuguese First Division)"),
      trophy("Player of the Month (May, Portuguese First Division)"),
      trophy("Golden Boot (Portuguese First Division, 24 goals)"),
      trophy("Portuguese First Division champions", "team"),
      trophy(WORLD_PLAYER),
    ]);
    expect(kept.map(({ prize }) => prize)).toEqual(["ball", "trophy", "boot", "star"]);
    expect(kept.at(-1)!.text).toBe("Player of the Month, 2 times");
  });

  it("stops the story for the big ones only", () => {
    const of = (prize: Honour["prize"]) =>
      isCelebrated({ type: "honour", prize, title: "", teamId: startClub, leads: false });
    expect((["trophy", "promotion", "ball", "boot", "star"] as const).map(of)).toEqual([
      true,
      true,
      true,
      true,
      false,
    ]);
  });

  it("has nothing for a gala somebody else won", () => {
    const save = newGame(choices("ST"), startClub, 1);
    nameWinner(save);
    expect(save.feed.some(({ type }) => type === "honour")).toBe(false);
  });
});
