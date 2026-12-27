import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { chanceFor, finishAt, headerAt, inACrowd, withOthers } from "../shots";
import { chances, type Aim, type Chance } from "./aim";
import type { Flight } from "./ball";
import { meet, wayOfMeeting } from "./meeting";
import { hipsOf, toWorldFrom } from "./posed";
import {
  chaserAt,
  isPending,
  reboundBall,
  reboundOf,
  settledLoose,
  takeChance,
  type Chaser,
  type Loose,
} from "./rebound";
import { distance, type Vec } from "./vec";

const LOW: Aim = { x: 2.4, y: 0.5 };
const AGAIN: Aim = { x: -2.4, y: 0.4 };
const MID = chanceFor({ right: 2, out: 14 }, 3);

/** Every shot of many that somebody gets to again, from where they come from in the game. */
function many(count: number, again?: Aim) {
  const all: { flight: Flight; loose: Loose | null; chance: Chance; seed: number }[] = [];
  for (let seed = 1; seed <= count; seed++) {
    const rng = createRng(seed);
    const first = { x: seed % 2 ? 2.4 : -2.2, y: 0.4 + (seed % 5) * 0.25 };
    if (seed % 3 === 0) {
      const chance = withOthers(MID, rng);
      const { play, loose } = takeChance({ first, again }, chance, rng);
      all.push({ flight: play, loose, chance, seed });
    } else {
      const meeting =
        seed % 3 === 1
          ? headerAt({ right: 1, out: 8 }, 3, rng)
          : finishAt({ right: 1, out: 12, drops: false }, 3, rng);
      const way = wayOfMeeting(inACrowd(meeting, rng));
      const { play, loose } = meet(way, { first, again }, rng);
      all.push({ flight: play.flight!, loose, chance: way.chance, seed });
    }
  }
  return all;
}

describe("a ball that comes back", () => {
  it("comes from the keeper or the frame, and never from a goal or a miss", () => {
    const from = new Set<string>();
    const by = new Set<Chaser>();
    let [kept, all] = [0, 0];
    for (const { flight, loose } of many(400)) {
      if (["goal", "off target"].includes(flight.result)) expect(loose).toBeNull();
      if (flight.result === "saved") {
        all++;
        if (!loose) kept++;
      }
      if (!loose) continue;
      from.add(flight.result);
      by.add(loose.rebound.who);
    }
    expect([...from].sort()).toEqual(["post", "saved"]);
    // Nobody has it to himself, and the keeper holds some or turns them behind.
    expect([...by].sort()).toEqual(["marker", "mate", "player"]);
    expect(kept / all).toBeGreaterThan(0.08);
    expect(kept / all).toBeLessThan(0.7);
  });

  it("belongs to whoever can be there first", () => {
    const { flight, loose } = many(400).find(({ loose }) => loose?.rebound.who === "marker")!;
    const there = loose!.rebound.at;
    const near: Vec = [there[0], 0, there[2] + 0.5];
    const far: Vec = [there[0], 0, there[2] + 12];
    for (const who of ["player", "mate", "marker"] as const) {
      const rebound = reboundOf(flight, (one) => (one === who ? near : far));
      expect(rebound?.who).toBe(who);
    }
    expect(reboundOf(flight, () => [30, 0, 40])).toBeNull();
    expect(reboundOf(flight, () => null)).toBeNull();
  });

  it("waits for the player to aim, and the first shot stays what it was", () => {
    let [mine, scored] = [0, 0];
    const [before, after] = [many(400), many(400, AGAIN)];
    for (const [i, { flight, loose, chance }] of before.entries()) {
      const then = after[i]!;
      expect(then.flight.crossing).toEqual(flight.crossing);
      if (loose?.rebound.who !== "player") {
        expect(isPending(loose)).toBe(false);
        continue;
      }
      mine++;
      expect(isPending(loose)).toBe(true);
      expect(isPending(then.loose)).toBe(false);
      expect(then.loose!.rebound).toEqual(loose.rebound);
      if (then.loose!.second!.flight!.result === "goal") scored++;
      // Harder to place than the first, and there is always somewhere to put it.
      expect(loose.chance.unsteady).toBeGreaterThan(chance.unsteady);
      const best = Math.max(
        ...[-2.8, 0, 2.8].map((x) => chances({ x, y: 0.5 }, loose.chance).goal),
      );
      expect(best).toBeGreaterThan(0.25);
    }
    expect(mine).toBeGreaterThan(20);
    expect(scored / mine).toBeGreaterThan(0.2);
    expect(scored / mine).toBeLessThan(0.95);
  });

  it("is over after the player, a team-mate or a defender has played it", () => {
    for (const { loose } of many(200, AGAIN)) {
      if (!loose) continue;
      expect(Number.isFinite(settledLoose(loose))).toBe(true);
      const cleared = loose.rebound.who === "marker";
      expect(loose.second!.flight === null).toBe(cleared);
      if (!cleared) continue;
      // Away from goal, whatever side it was on.
      const { rebound } = loose;
      const later = reboundBall(rebound.time + 1, rebound, loose.second!);
      expect(later[2]).toBeGreaterThan(rebound.at[2] + 3);
    }
  });

  it("is run to without jumps, and met with a foot", () => {
    const step = 1 / 60;
    let met = 0;
    for (const { flight, loose } of many(60, AGAIN)) {
      if (!loose) continue;
      const { rebound, second } = loose;
      for (const who of ["player", "mate", "marker"] as const) {
        const home = rebound.homes[who]!;
        const at = (time: number) => {
          const ball =
            time > rebound.time ? reboundBall(time, rebound, second!) : flight.positionAt(time);
          return chaserAt(who, time, home, rebound, ball);
        };
        let last: Vec | null = null;
        for (let time = 0; time < rebound.time + 1.5; time += step) {
          const { place, pose } = at(time);
          const hips = hipsOf(place, pose);
          expect(hips.every(Number.isFinite)).toBe(true);
          if (last) expect(distance(last, hips) / step).toBeLessThan(9.5);
          last = hips;
        }
        if (who !== rebound.who) continue;
        met++;
        const { place, pose } = at(rebound.time);
        const feet = pose.ankles.map((ankle) => distance(toWorldFrom(place, ankle), rebound.at));
        expect(Math.min(...feet)).toBeLessThan(0.6);
      }
    }
    expect(met).toBeGreaterThan(10);
  });

  it("finds everybody outside the box at a penalty", () => {
    const { others } = withOthers(chanceFor({ right: 0, out: 11 }, 3), createRng(2));
    for (const spot of [others!.mate, others!.marker]) expect(spot[2]).toBeGreaterThan(16.5);
    const shot = withOthers(MID, createRng(2)).others!;
    expect(shot.mate[2]).toBeLessThan(16.5);
    // Whoever marks is between his man and the goal, so nobody is offside.
    expect(shot.marker[2]).toBeLessThan(shot.mate[2]);
  });

  it("ends with the first shot when nobody else is there", () => {
    for (let seed = 1; seed <= 30; seed++) {
      expect(takeChance({ first: LOW }, MID, createRng(seed)).loose).toBeNull();
    }
  });
});
