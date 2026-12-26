import { describe, expect, it } from "vitest";
import { tellCard, tellGoal } from "./commentary";
import { createRng } from "./rng";

const said = (tell: (seed: number) => string) =>
  [...new Set(Array.from({ length: 200 }, (_, i) => tell(i + 1)))].join("\n");

describe("the commentary", () => {
  const goals = (own: number, other: number) =>
    said((seed) => tellGoal("Kett SC", { own, other }, createRng(seed)));

  it("says what the goal does to the match", () => {
    expect(goals(0, 0)).toMatch(/first/);
    expect(goals(0, 1)).toMatch(/equalise/);
    expect(goals(1, 1)).toMatch(/go in front/);
    expect(goals(2, 0)).toMatch(/Another one/);
    expect(goals(0, 3)).toMatch(/get one back/);
    expect(goals(0, 3)).not.toMatch(/level|lead|ahead/);
    expect(goals(2, 0)).not.toMatch(/level|equalise/);
  });

  it("always names the team, and tells it in several ways", () => {
    for (const text of [
      goals(0, 0),
      goals(1, 1),
      said((seed) => tellCard("Kett SC", "yellow", createRng(seed))),
      said((seed) => tellCard("Kett SC", "red", createRng(seed))),
    ]) {
      const lines = text.split("\n");
      expect(lines.length).toBeGreaterThanOrEqual(5);
      for (const line of lines) expect(line).toContain("Kett SC");
    }
  });
});
