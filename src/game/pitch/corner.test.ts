import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { GOAL } from "./ball";
import {
  CORNER_CAST,
  cornerBall,
  cornerMan,
  cornerOf,
  decideCorner,
  comesBack,
  takeCorner,
  FREE,
  LAST_WORD,
  cornerProspect,
  meetsCorner,
  roomOf,
  TIGHT,
  type Corner,
  type CornerPlay,
  type CornerSkill,
} from "./corner";
import type { Aim } from "./aim";
import type { Spot } from "./spot";
import { BALL_RADIUS } from "./strike";
import { distance, type Vec } from "./vec";

const SKILL: CornerSkill = { room: 1.4, stray: 1.4, finish: 0.5, direct: 0.15, unsteady: 1.3 };
const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);
const STEP = 1 / 60;

/** Pointing at each of them, at the goal, and at nobody. */
const targets = (corner: Corner): Record<"short" | "near" | "far" | "direct" | "nobody", Spot> => ({
  short: meetsCorner(corner, "short"),
  near: meetsCorner(corner, "near"),
  far: meetsCorner(corner, "far"),
  direct: { x: 0, z: 0.8 },
  nobody: { x: 0, z: 30 },
});

const hips = (
  who: (typeof CORNER_CAST)[number],
  time: number,
  seed: number,
  play: CornerPlay | null,
) => {
  const { at, turn, pose } = cornerMan(who, time, cornerOf(createRng(seed)), play);
  const [x, y, z] = pose.pelvis;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [at[0] + x * cos + z * sin, y, at[2] - x * sin + z * cos] satisfies Vec;
};

describe("a corner", () => {
  it("always has somebody free, and never leaves it in doubt who", () => {
    let [near, far, followed] = [0, 0, 0];
    for (const seed of SEEDS) {
      const corner = cornerOf(createRng(seed));
      const free = (["near", "far"] as const).filter((to) => {
        const room = roomOf(corner, to, corner[to].arrives);
        expect(room > FREE || room < TIGHT, `${seed} ${to} ${room}`).toBe(true);
        return room > FREE;
      });
      expect(free.length).toBeGreaterThan(0);
      if (free.includes("near")) near += 1;
      if (free.includes("far")) far += 1;
      const room = roomOf(corner, "short", corner.short.arrives);
      expect(room > FREE || room < TIGHT, `${seed} short ${room}`).toBe(true);
      if (room < TIGHT) followed += 1;
    }
    for (const count of [near, far]) {
      expect(count).toBeGreaterThan(SEEDS.length * 0.4);
      expect(count).toBeLessThan(SEEDS.length * 0.8);
    }
    expect(followed).toBeGreaterThan(SEEDS.length * 0.2);
  });

  it("shows who is free in time to choose, even to the worst player", () => {
    for (const seed of SEEDS) {
      const corner = cornerOf(createRng(seed));
      for (const to of ["near", "far"] as const) {
        const free = roomOf(corner, to, corner[to].arrives) > FREE;
        expect(roomOf(corner, to, LAST_WORD - 0.1) > TIGHT + 0.3, `${seed} ${to}`).toBe(free);
      }
    }
  });

  it("goes to whoever is there, and is never a goal against", () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const corner = cornerOf(createRng(seed));
      for (const [to, spot] of Object.entries(targets(corner))) {
        const { ending, to: meant } = decideCorner(spot, corner, SKILL, createRng(seed + 9));
        seen.add(ending);
        if (to === "nobody") {
          expect(["cleared", "lost"]).toContain(ending);
          expect(cornerProspect(corner, spot, SKILL).to).toBeNull();
        }
        if ((to === "near" || to === "far") && meant === to) {
          const free = roomOf(corner, to, corner[to].arrives) > FREE;
          if (!free) expect(ending).toBe("cleared");
        }
      }
    }
    expect([...seen].sort()).toEqual(
      ["assist", "cleared", "goal", "kept", "lost", "mate saved", "saved", "wide"].sort(),
    );
  });

  it("usually reaches the one it is aimed at when he is free", () => {
    let [free, met] = [0, 0];
    for (const seed of SEEDS) {
      const corner = cornerOf(createRng(seed));
      for (const to of ["near", "far"] as const) {
        if (roomOf(corner, to, corner[to].arrives) <= FREE) continue;
        free++;
        const play = decideCorner(targets(corner)[to], corner, SKILL, createRng(seed + 5));
        if (play.ending === "assist" || play.ending === "mate saved") met++;
      }
    }
    expect(met / free).toBeGreaterThan(0.6);
  });

  it("moves everybody, and the ball, as they would move", () => {
    for (const seed of SEEDS.slice(0, 24)) {
      const corner = cornerOf(createRng(seed));
      for (const [to, spot] of Object.entries(targets(corner))) {
        const play = decideCorner(spot, corner, SKILL, createRng(seed + 9));
        const at = (time: number) => {
          // As on the screen: nobody knows where it goes until it has been chosen.
          const now = time > LAST_WORD ? play : null;
          return {
            ball: cornerBall(time, corner, now),
            men: CORNER_CAST.map((who) => hips(who, time, seed, now)),
          };
        };
        let last = at(-1);
        for (let time = -1 + STEP; time < play.settled + 1.5; time += STEP) {
          const next = at(time);
          const when = `${seed} ${to} ${time.toFixed(2)}`;
          expect(next.ball.every(Number.isFinite)).toBe(true);
          expect(next.ball[1], when).toBeGreaterThanOrEqual(BALL_RADIUS - 1e-6);
          expect(distance(next.ball, last.ball) / STEP, `ball ${when}`).toBeLessThan(42);
          next.men.forEach((man, i) =>
            expect(distance(man, last.men[i]!) / STEP, `${CORNER_CAST[i]} ${when}`).toBeLessThan(9),
          );
          last = next;
        }
      }
    }
  });

  it("goes in between the posts, and only when it is a goal", () => {
    for (const seed of SEEDS) {
      const corner = cornerOf(createRng(seed));
      const play = decideCorner(targets(corner).direct, corner, SKILL, createRng(seed));
      let inside = false;
      for (let time = 0.1; time < play.settled + 1; time += STEP) {
        const [x, y, z] = cornerBall(time, corner, play);
        if (z < -0.12 && Math.abs(x) < GOAL.halfWidth && y < GOAL.height) inside = true;
        // It comes in from the front, and never through the side of the net.
        if (z < 0) expect(time).toBeGreaterThan(1.5);
      }
      expect(inside, `${seed} ${play.ending}`).toBe(play.ending === "goal");
    }
  });
});

describe("a corner that comes back", () => {
  const taken = SEEDS.flatMap((seed) => {
    const corner = cornerOf(createRng(seed));
    return (["near", "far"] as const).map((to) => {
      const first = targets(corner)[to];
      const take = (again?: Aim) =>
        takeCorner({ first, ...(again && { again }) }, corner, SKILL, createRng(seed + 3));
      return { corner, take, made: take() };
    });
  });
  const loose = taken.filter(({ made }) => made.loose);

  it("is anybody's: a team-mate's, a defender's, or the player's who followed it in", () => {
    const by = (who: string) => loose.filter(({ made }) => made.loose!.rebound.who === who).length;
    for (const who of ["player", "mate", "marker"]) expect(by(who), who).toBeGreaterThan(25);
  });

  it("does not come back once it is in, or caught", () => {
    for (const { made } of loose) expect(["cleared", "mate saved"]).toContain(made.play.ending);
  });

  it("is picked up where the ball is, not before it is met", () => {
    for (const { corner, made } of loose) {
      const { flight, struck } = comesBack(corner, made.play)!;
      const { at, time } = made.loose!.rebound;
      expect(struck).toBeGreaterThan(0.5);
      expect(distance(flight.positionAt(time), at)).toBeLessThan(1e-9);
      expect(distance(cornerBall(struck + time, corner, made.play), at)).toBeLessThan(1e-9);
    }
  });

  it("is the player's to shoot, and what came first does not change", () => {
    const own = loose.filter(({ made }) => made.loose!.rebound.who === "player");
    const goals = own.map(({ take, made }) => {
      expect(made.loose!.second).toBeNull();
      const again = take({ x: 2.6, y: 0.6 });
      expect(again.play.ending).toBe(made.play.ending);
      expect(again.loose!.rebound.at).toEqual(made.loose!.rebound.at);
      return again.loose!.second!.flight!.result === "goal";
    });
    const share = goals.filter(Boolean).length / goals.length;
    expect(share).toBeGreaterThan(0.08);
    expect(share).toBeLessThan(0.5);
  });
});
