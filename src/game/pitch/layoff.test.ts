import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { layOffAt } from "../shots";
import { chances } from "./aim";
import {
  decideLayOff,
  getsThere,
  isOwnShot,
  layingOff,
  layOffBall,
  layOffMan,
  settledLayOff,
  shotIn,
  type LayOff,
} from "./layoff";
import { spotOf } from "./runners";
import { distance, type Vec } from "./vec";

const PLACES = [
  { by: "head", right: 0.8, out: 8 },
  { by: "head", right: -2.6, out: 6 },
  { by: "head", right: 2.4, out: 5.8 },
  { by: "foot", right: 1.8, out: 8 },
  { by: "foot", right: 1.4, out: 11 },
  { by: "foot", right: 1.5, out: 12.5, held: true },
] as const;
const on = (place: (typeof PLACES)[number], seed: number) => layOffAt(place, 3, createRng(seed));
const toHim = ({ at }: LayOff) => ({ grass: { x: at[0], z: at[2] } });
const away = ({ at }: LayOff) => ({ grass: { x: -at[0] * 2, z: at[2] + 8 } });
const seeds = Array.from({ length: 60 }, (_, i) => i + 1);

describe.each(PLACES)("sending it on with the $by from $right, $out", (place) => {
  it("gets to a team-mate who is onside when it is aimed at him", () => {
    let got = 0;
    for (const seed of seeds) {
      const ball = on(place, seed);
      expect(getsThere(ball, toHim(ball).grass)).toBeGreaterThan(0.8);
      const play = decideLayOff(toHim(ball), ball, createRng(seed));
      expect(spotOf(ball.mate, 0)[2]).toBeGreaterThan(ball.way.chance.spot[2]);
      if (!play.flight) continue;
      got++;
      expect(play.flight.result === "goal").toBe(play.result === "assist");
      expect(distance(play.flight.positionAt(0), play.lands)).toBeLessThan(0.55);
    }
    expect(got).toBeGreaterThan(seeds.length * 0.8);
  });

  it("goes to nobody when it is aimed away from him", () => {
    for (const seed of seeds.slice(0, 15)) {
      const ball = on(place, seed);
      expect(getsThere(ball, away(ball).grass)).toBe(0);
      const play = decideLayOff(away(ball), ball, createRng(seed));
      expect(play.result).toBe("loose");
      expect(play.flight).toBeNull();
    }
  });

  it("moves the ball without jumps, above the grass", () => {
    for (const seed of seeds.slice(0, 15)) {
      const ball = on(place, seed);
      for (const to of [toHim(ball), away(ball)]) {
        const play = decideLayOff(to, ball, createRng(seed));
        let before = layOffBall(-1, ball, play);
        for (let time = -0.99; time < settledLayOff(play); time += 0.01) {
          const now = layOffBall(time, ball, play);
          expect(distance(before, now)).toBeLessThan(0.4);
          expect(now[1]).toBeGreaterThan(0.05);
          before = now;
        }
      }
    }
  });

  it("keeps everybody apart, upright and moving at a speed people run at", () => {
    for (const seed of seeds.slice(0, 15)) {
      const ball = on(place, seed);
      for (const to of [toHim(ball), away(ball)]) {
        const play = decideLayOff(to, ball, createRng(seed));
        const all = (time: number) => {
          const men = [
            layingOff(time, ball, play),
            layOffMan("mate", time, ball, play),
            layOffMan("marker", time, ball, play),
            ...(ball.holder ? [layOffMan("holder", time, ball, play)] : []),
          ];
          for (const { pose } of men) expect(pose.head[1]).toBeGreaterThan(pose.pelvis[1] + 0.3);
          return men.map(hips);
        };
        let before = all(-1);
        for (let time = -0.96; time < 1.4; time += 0.04) {
          const now = all(time);
          now.forEach((man, i) => expect(distance(man, before[i]!) / 0.04).toBeLessThan(9.5));
          now.forEach((man, i) => {
            for (const other of now.slice(i + 1))
              expect(distance(man, other)).toBeGreaterThan(0.55);
          });
          before = now;
        }
      }
    }
  });
});

function hips({ at, turn, pose }: ReturnType<typeof layingOff>): Vec {
  const [x, , z] = pose.pelvis;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [at[0] + x * cos + z * sin, 0, at[2] - x * sin + z * cos];
}

describe("shooting instead", () => {
  const seedsOf = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

  it.each(PLACES)("can go in, but is the worse idea: $by from $right, $out", (place) => {
    let best = 0;
    let assists = 0;
    for (const seed of seedsOf(120)) {
      const ball = on(place, seed);
      if (seed <= 12) {
        const odds = [-3, -2, -1, 0, 1, 2, 3].flatMap((x) =>
          [0.4, 1.2, 2].map((y) => chances({ x, y }, ball.shot).goal),
        );
        best += Math.max(...odds) / 12;
      }
      if (decideLayOff(toHim(ball), ball, createRng(seed)).result === "assist") assists++;
    }
    expect(best).toBeGreaterThan(0.08);
    expect(assists / 120).toBeGreaterThan(best * 1.1);
  });

  it("is a goal when it goes in, struck when the ball is met", () => {
    const seen = new Set<string>();
    for (const seed of seedsOf(120)) {
      const ball = on(PLACES[seed % PLACES.length]!, seed);
      const goal = { x: seed % 2 ? 2.8 : -2.8, y: 1.9 };
      const play = decideLayOff({ goal }, ball, createRng(seed));
      expect(isOwnShot(play)).toBe(true);
      expect(play.result === "goal").toBe(play.flight!.result === "goal");
      expect(play.arrives).toBe(0);
      expect(distance(layOffBall(0.001, ball, play), ball.shot.spot)).toBeLessThan(0.1);
      seen.add(play.result);
    }
    expect([...seen].sort()).toEqual(["goal", "missed"]);
  });

  it("is what a ball along the grass at goal is, unless it gets to the team-mate", () => {
    const ball = on(PLACES[4], 3);
    const inFront = { grass: { x: ball.shot.spot[0] * 0.2, z: 1.2 } };
    expect(shotIn(inFront, ball)!.chance.bounces).toBeGreaterThan(0.6);
    expect(shotIn(toHim(ball), ball)).toBeNull();
    expect(shotIn(away(ball), ball)).toBeNull();
  });

  it("has a defender between the ball and the goal, unless he is at the player's back", () => {
    for (const place of PLACES) {
      const { blocker, holder, shot } = on(place, 5);
      expect(Boolean(blocker)).toBe(!("held" in place));
      expect(Boolean(holder)).toBe("held" in place);
      if (blocker) expect(blocker[2]).toBeLessThan(shot.spot[2]);
    }
  });
});

it("meets the ball with the head, or with a foot", () => {
  for (const place of PLACES) {
    for (const seed of seeds.slice(0, 20)) {
      const ball = on(place, seed);
      const play = decideLayOff(toHim(ball), ball, createRng(seed));
      const { at, turn, pose } = layingOff(0, ball, play);
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const world = ([x, y, z]: Vec): Vec => [
        at[0] + x * cos + z * sin,
        y,
        at[2] - x * sin + z * cos,
      ];
      const parts = place.by === "head" ? [pose.head] : pose.ankles;
      const near = Math.min(...parts.map((part) => distance(world(part), ball.way.chance.spot)));
      expect(near).toBeLessThan(0.45);
    }
  }
});
