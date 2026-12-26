import { describe, expect, it } from "vitest";
import { tellCard, tellGoal, type Told } from "./commentary";
import { createRng } from "./rng";

const said = (tell: (seed: number) => string) =>
  [...new Set(Array.from({ length: 200 }, (_, i) => tell(i + 1)))].join("\n");

const told = (minute = 80, said: string[] = []): Told => ({
  minute,
  teams: ["Kett SC", "Marl FC"],
  said,
});

describe("the commentary", () => {
  const goals = (own: number, other: number) =>
    said((seed) => tellGoal("Kett SC", { own, other }, createRng(seed), told()));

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
      said((seed) => tellCard("Kett SC", "yellow", createRng(seed), told())),
      said((seed) => tellCard("Kett SC", "red", createRng(seed), told())),
    ]) {
      const lines = text.split("\n");
      expect(lines.length).toBeGreaterThanOrEqual(5);
      for (const line of lines) expect(line).toContain("Kett SC");
    }
  });

  it("does not say the same thing twice in a match, about either team", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const rng = createRng(seed);
      const said: string[] = [];
      for (let card = 0; card < 6; card++) {
        said.push(tellCard(card % 2 ? "Kett SC" : "Marl FC", "yellow", rng, told(80, said)));
      }
      const plain = said.map((line) => line.replace(/Kett SC|Marl FC/, ""));
      expect(new Set(plain).size).toBe(6);
    }
  });

  it("only counts to four fouls, and looks for its coat, when it is time to", () => {
    const early = said((seed) => tellCard("Kett SC", "yellow", createRng(seed), told(12)));
    const goal = (minute: number) =>
      said((seed) => tellGoal("Kett SC", { own: 2, other: 0 }, createRng(seed), told(minute)));
    expect(early).not.toMatch(/fourth foul/);
    expect(said((seed) => tellCard("Kett SC", "yellow", createRng(seed), told(60)))).toMatch(
      /fourth foul/,
    );
    expect(goal(20)).not.toMatch(/coats/);
    expect(goal(85)).toMatch(/coats/);
  });
});
