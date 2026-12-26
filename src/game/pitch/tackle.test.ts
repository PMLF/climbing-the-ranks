import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { BONES, mirrored, type Skeleton } from "./body";
import { CYCLE } from "./jog";
import {
  away,
  decideTackle,
  defenderPose,
  duelOf,
  forwardPose,
  lastCall,
  tackledBall,
  timing,
  type Duel,
  type Tackle,
} from "./tackle";
import { distance } from "./vec";

const WINDOW = 0.3;
const STEP = 1 / 120;
const drawn = Array.from({ length: 60 }, (_, seed) => duelOf(WINDOW, createRng(seed)));
/** One of every rhythm there is. */
const duels = [...new Map(drawn.map((duel) => [duel.strides.join(), duel])).values()];
const named = duels.map((duel) => [duel.strides.join("-"), duel] as const);
const bothWays = duels.flatMap((duel) => [duel, { ...duel, style: "stand" as const }]);
const starts = (duel: Duel) =>
  Array.from({ length: Math.floor(lastCall(duel) / 0.02) }, (_, i) => i * 0.02);
const each = (duel: Duel, result: Tackle["result"]) =>
  starts(duel)
    .map((start) => decideTackle(start, duel))
    .filter((tackle) => tackle.result === result);

describe("the forward", () => {
  it("runs in many ways, from both sides and from different places", () => {
    expect(duels.length).toBeGreaterThanOrEqual(6);
    expect(new Set(drawn.map((duel) => duel.mirrored)).size).toBe(2);
    expect(new Set(drawn.map(({ across, out }) => `${across},${out}`)).size).toBeGreaterThan(40);
  });

  it.each(named)("always leaves a fair chance, with touches of %s strides", (_, duel) => {
    // Even the least skilled have a good moment that lasts long enough to press in.
    for (const window of [0.16, 0.5]) {
      let [longest, now] = [0, 0];
      for (let start = 0; start <= lastCall(duel); start += STEP) {
        now = decideTackle(start, { ...duel, window }).result === "won" ? now + STEP : 0;
        longest = Math.max(longest, now);
      }
      expect(longest).toBeGreaterThan(window - 2 * STEP);
    }
  });
});

describe("the timing of a tackle", () => {
  it.each(named)("wins the ball away from his feet only (%s)", (_, duel) => {
    for (const { contact } of each(duel, "won")) expect(away(contact, duel)).toBeGreaterThan(0.75);
    for (const start of starts(duel)) {
      const { result, contact } = decideTackle(start, duel);
      if (away(contact, duel) < 0.05) expect(result).not.toBe("won");
      // The circle is full exactly when the ball would be won.
      expect(timing(start, duel) === 1).toBe(result === "won");
    }
    expect(each(duel, "foul").length).toBeGreaterThan(0);
  });

  it("gives a chance to go through on goal if it never comes", () => {
    for (const duel of duels) {
      expect(decideTackle(null, duel).result).toBe("beaten");
      expect(decideTackle(lastCall(duel) + 0.1, duel).result).toBe("beaten");
    }
  });

  it("is more forgiving with a wider window, and after a longer touch", () => {
    const duel = { ...duels[0]!, strides: [1, 3] };
    const wins = (window: number) => each({ ...duel, window }, "won").length;
    expect(wins(0.5)).toBeGreaterThan(wins(0.2));
    const change = CYCLE * 1.5;
    const [short, long] = [true, false].map(
      (early) => each(duel, "won").filter(({ contact }) => contact < change === early).length,
    );
    expect(long).toBeGreaterThan(short!);
  });
});

describe("the movement", () => {
  const bones = (s: Skeleton) =>
    ([0, 1] as const).flatMap((i) => [
      [distance(s.hips[i], s.knees[i]), BONES.thigh],
      [distance(s.knees[i], s.ankles[i]), BONES.shin],
      [distance(s.shoulders[i], s.elbows[i]), BONES.upperArm],
      [distance(s.elbows[i], s.hands[i]), BONES.foreArm],
    ]);
  /** The first, the middle and the last way there is of ending like this. */
  const some = (duel: Duel, result: Tackle["result"]) => {
    const all = each(duel, result);
    return [...new Set([all[0]!, all[Math.floor(all.length / 2)]!, all.at(-1)!])];
  };
  const cases = bothWays.flatMap((duel) =>
    (["won", "loose", "foul", "beaten"] as const).flatMap((result) =>
      (result === "beaten" ? [decideTackle(null, duel)] : some(duel, result)).map(
        (tackle) => [`${duel.style} ${duel.strides.join("-")} ${result}`, tackle, duel] as const,
      ),
    ),
  );
  const made = cases.filter(([, { result }]) => result !== "beaten");

  it.each(cases)("holds together when it ends %s", (_, tackle, duel) => {
    for (const pose of [defenderPose, forwardPose]) {
      let before = pose(0, tackle, duel);
      for (let time = STEP; time < lastCall(duel) + 1.5; time += STEP) {
        const now = pose(time, tackle, duel);
        for (const [length, bone] of bones(now)) expect(length).toBeCloseTo(bone!, 5);
        for (const height of [...now.ankles, ...now.hands, now.head].map((point) => point[1])) {
          expect(height).toBeGreaterThan(0.04);
        }
        const speed = (a: "pelvis" | "head") => distance(now[a], before[a]) / STEP;
        expect(speed("pelvis")).toBeLessThan(8);
        expect(speed("head")).toBeLessThan(10);
        for (const i of [0, 1] as const) {
          // A leg thrown out at full stretch. A shot is faster still, at about 20.
          expect(distance(now.ankles[i], before.ankles[i]) / STEP).toBeLessThan(16);
          expect(distance(now.hands[i], before.hands[i]) / STEP).toBeLessThan(13);
        }
        before = now;
      }
    }
  });

  it.each(made)("puts the boot on the ball when it arrives (%s)", (_, tackle, duel) => {
    const { ankles } = defenderPose(tackle.contact, tackle, duel);
    // The far leg when he slides, the near one when he stays up.
    const boot = ankles[duel.style === "slide" ? 0 : 1];
    expect(distance(boot, tackledBall(tackle.contact, tackle, duel))).toBeLessThan(0.25);
  });

  it.each(made)("never sends one player through the other (%s)", (_, tackle, duel) => {
    for (let time = tackle.start; time < tackle.contact + 1.5; time += STEP) {
      const defender = defenderPose(time, tackle, duel);
      const forward = forwardPose(time, tackle, duel);
      for (const point of [defender.chest, defender.head]) {
        expect(distance(point, forward.pelvis), `${time - tackle.contact}`).toBeGreaterThan(0.33);
      }
    }
  });

  it("stays on his feet, and keeps the ball he has won", () => {
    for (const [, tackle, duel] of made.filter(([, , { style }]) => style === "stand")) {
      for (let time = tackle.start; time < tackle.contact + 1.5; time += STEP) {
        const defender = defenderPose(time, tackle, duel);
        expect(defender.pelvis[1]).toBeGreaterThan(0.75);
        if (tackle.result !== "won" || time < tackle.contact) continue;
        const ball = tackledBall(time, tackle, duel);
        const forward = forwardPose(time, tackle, duel).pelvis;
        expect(distance(ball, defender.pelvis)).toBeLessThan(3);
        expect(distance(ball, forward)).toBeGreaterThan(1.2);
      }
    }
  });

  it("is the same the other way round, with left for right", () => {
    const pose = defenderPose(0.6, each(duels[0]!, "won")[0]!, duels[0]!);
    const other = mirrored(pose);
    expect(other.ankles[1]).toEqual([-pose.ankles[0][0], pose.ankles[0][1], pose.ankles[0][2]]);
    // To the right of him is still to the right of him.
    expect(other.hipRight[0]).toBeCloseTo(pose.hipRight[0], 6);
    expect(mirrored(other)).toEqual(pose);
  });
});
