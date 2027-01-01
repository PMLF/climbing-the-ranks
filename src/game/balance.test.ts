import { expect, it, vi } from "vitest";
import { newGame } from "./game";
import { choices, step } from "./playthrough";
import type { Position } from "./player";
import type * as Dice from "./dice";
import type { Rng } from "./rng";

/** How often what the player tries in a match comes off, whatever it is. */
const player = vi.hoisted(() => ({ good: 0 }));
vi.mock("./dice", async (original) => {
  const dice = await original<typeof Dice>();
  const rollCheck: typeof dice.rollCheck = (rng: Rng, modifier, risk, harder) => {
    const roll = dice.rollCheck(rng, modifier, risk, harder);
    if (harder === undefined) return roll;
    return { ...roll, tier: rng.chance(player.good) ? "success" : "setback" };
  };
  return { ...dice, rollCheck };
});

/** Points a match of a small club among its equals, in the matches he started. */
function points(position: Position, good: number, seasons = 4): number {
  player.good = good;
  let [sum, matches] = [0, 0];
  for (let seed = 1; seed <= seasons; seed++) {
    let save = newGame(choices(position), "charnequense-fc", seed * 7919);
    for (let guard = 0; save.phase !== "done" && guard < 1500; guard++) {
      const { match } = save;
      save = step(save, () => "risky");
      if (match?.involvement !== "started" || save.match) continue;
      const item = save.feed.findLast(({ type }) => type === "match");
      const score = item?.type === "match" ? item.report.score : "";
      const [home, away] = score.split("–").map((goals) => parseInt(goals));
      const lead = (home! - away!) * (match.playerSide === "home" ? 1 : -1);
      sum += lead > 0 ? 3 : lead === 0 ? 1 : 0;
      matches++;
    }
  }
  return sum / matches;
}

it("gives a side about as much as it is worth, with a player who is a part of it", () => {
  const [poor, fair, great] = [0.15, 0.4, 0.75].map((good) => points("ST", good));
  // Equals get about 1.4 points a match, and champions of such a league about 2.
  expect(poor).toBeGreaterThan(0.85);
  expect(fair).toBeGreaterThan(1.2);
  expect(fair).toBeLessThan(1.65);
  // He makes a difference, and does not win a league by himself.
  expect(great).toBeGreaterThan(fair + 0.15);
  expect(great).toBeLessThan(2);
  expect(points("GK", 0.65)).toBeGreaterThan(1);
}, 120_000);
