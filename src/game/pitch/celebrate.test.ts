import { describe, expect, it } from "vitest";
import type { Skeleton } from "./body";
import {
  APART,
  cheeringPose,
  holds,
  LIFTED,
  lifterPose,
  ownPrizeAt,
  playerLifts,
  scarfPose,
  STAND,
  trophyAt,
  winnerPose,
} from "./celebrate";
import { length, sub, type Vec } from "./vec";

const TIMES = Array.from({ length: 100 }, (_, i) => i / 10);
const apart = (a: Vec, b: Vec) => length(sub(a, b));

/** How far the hands are from what is being held. */
const grip = ({ hands }: Skeleton, prize: Vec) => Math.max(...hands.map((h) => apart(h, prize)));

describe("lifting what was won", () => {
  it.each([true, false])("somebody always has the trophy in his hands (leads: %s)", (leads) => {
    for (const time of TIMES) {
      const holders = (["player", "captain"] as const).filter((who) => holds(who, time, leads));
      expect(holders.length).toBeGreaterThan(0);
      const closest = Math.min(
        ...holders.map((who) => {
          const x = leads ? 0 : who === "player" ? APART : -APART;
          return grip(lifterPose(who, time, leads), sub(trophyAt(time, leads), [x, 0, 0]));
        }),
      );
      expect(closest, `at ${time}`).toBeLessThan(0.3);
    }
  });

  it("ends with the trophy over the player's head", () => {
    for (const leads of [true, false]) {
      expect(holds("player", LIFTED, leads)).toBe(true);
      expect(playerLifts(leads)).toBeLessThan(LIFTED);
      const { head } = lifterPose("player", LIFTED, leads);
      expect(trophyAt(LIFTED, leads)[1]).toBeGreaterThan(head[1] + 0.1);
    }
  });

  it("takes a prize of his own from its stand and never lets go of it", () => {
    expect(ownPrizeAt(0)).toEqual(STAND);
    for (const time of TIMES.filter((time) => time >= 1)) {
      expect(grip(winnerPose(time), ownPrizeAt(time)), `at ${time}`).toBeLessThan(0.3);
    }
  });

  it("moves without jumping from one place to another", () => {
    const poses: ((time: number) => Skeleton)[] = [
      (time) => lifterPose("player", time, false),
      (time) => lifterPose("player", time, true),
      winnerPose,
      scarfPose,
      (time) => cheeringPose(time, 0.4, { since: time - 1 }),
    ];
    for (const pose of poses) {
      for (let time = 0.02; time < 9; time += 0.02) {
        const [before, after] = [pose(time - 0.02), pose(time)];
        expect(apart(before.head, after.head), `head at ${time}`).toBeLessThan(0.12);
      }
    }
  });
});
