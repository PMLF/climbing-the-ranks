import type { Rng } from "../rng";
import type { Risk } from "../dice";
import { knocked } from "./aerial";
import { CATCH_DEPTH, fly, type Flight } from "./ball";
import type { Skeleton } from "./body";
import { headerPose, MEET_HEIGHT, type Header } from "./header";
import { SPEED } from "./jog";
import type { Save } from "./keeper";
import { carried, placeOf, runnerPose, spotOf, wayOf, type Line } from "./runners";
import { BALL_RADIUS } from "./strike";
import { add, clamp, distance, mix, smooth, type Vec } from "./vec";

/**
 * Taking a corner. The ball is struck at time 0. During the run-up two team-mates run in,
 * one to each post, each with a marker; somebody comes short, and may be followed. The
 * player sees who is losing his marker and picks where it goes. As in open play nothing is
 * looked up: a cross is headed away because a defender really is there.
 */

export type Delivery = "short" | "near" | "far" | "direct";
export const DELIVERIES: readonly Delivery[] = ["short", "near", "far", "direct"];
export const DELIVERY_RISK: Record<Delivery, Risk> = {
  short: "safe",
  near: "balanced",
  far: "balanced",
  direct: "risky",
};

/** Somebody running to head it, and the one who is supposed to stop him. */
export interface Runner {
  /** Where he meets the ball, on the grass, and when. */
  meets: Vec;
  arrives: number;
  /** Which way he runs, in degrees to the right of straight at the goal. */
  heading: number;
  marker: Marker;
}
/** A marker who keeps up jumps with him. One who does not is left behind. */
type Marker = { tight: true; beside: Vec } | { tight: false; line: Line };

export interface Corner {
  /** Which side it is taken from: 1 is the right. */
  side: 1 | -1;
  near: Runner;
  far: Runner;
  short: { mate: Line; arrives: number; closer: Line };
}

/** What this player can do. */
export interface CornerSkill {
  /** How much room a team-mate needs to head it: less for a better cross. */
  room: number;
  /** How likely a free header is to go in, and a corner straight at goal. */
  finish: number;
  direct: number;
}

export interface CornerPlay {
  to: Delivery | null;
  ending: "kept" | "assist" | "mate saved" | "cleared" | "lost" | "goal" | "saved" | "wide";
  /** The header, or the corner itself, on its way to goal. */
  flight: Flight | null;
  /** When there is nothing left to find out. */
  settled: number;
}

/** The last moment to change where it goes. */
export const LAST_WORD = -0.32;

export const flagOf = ({ side }: Pick<Corner, "side">): Vec => [side * 33.7, BALL_RADIUS, 0.35];

/** Room that is enough for anybody, and too little for anybody. */
export const FREE = 1.9;
export const TIGHT = 1;
/** When a marker who is left behind starts to be. */
const LOST_FROM = -2.1;

const turned = (heading: number): Vec => {
  const way = (heading * Math.PI) / 180;
  return [Math.sin(way), 0, -Math.cos(way)];
};

function runnerTo(meets: Vec, arrives: number, free: boolean, side: 1 | -1, rng: Rng): Runner {
  // At goal, give or take.
  const heading = (Math.atan2(-meets[0], meets[2]) * 180) / Math.PI + rng.next() * 16 - 8;
  const [x, , z] = turned(heading);
  // On the goal's side of him, and not in the way of the ball.
  const across = (meets[0] * side > 0 ? -1 : 1) * side;
  const beside: Vec = [across * Math.abs(z) * 0.75, 0, across * x * 0.75 - 0.1];
  if (!free) return { meets, arrives, heading, marker: { tight: true, beside } };
  // Level with him at first, and slower from there on.
  const rate = 0.72 + 0.05 * rng.next();
  const behind = (1 - rate) * SPEED * (arrives - LOST_FROM);
  const at = add(meets, add(beside, [-x * behind, 0, -z * behind]));
  const line: Line = { x: 0, z: 0, heading, rate, phase: rng.next(), stretch: 1 };
  const [wx, , wz] = wayOf(line);
  return {
    meets,
    arrives,
    heading,
    marker: { tight: false, line: { ...line, x: at[0] - wx * arrives, z: at[2] - wz * arrives } },
  };
}

/** A corner nobody has seen before. Somebody in the box always gets free. */
export function cornerOf(rng: Rng): Corner {
  const side = rng.chance(0.5) ? 1 : -1;
  const both = rng.chance(0.2);
  const nearer = rng.chance(0.5);
  const near: Vec = [side * (2.4 + 1.6 * rng.next()), 0, 4.6 + 1.6 * rng.next()];
  const far: Vec = [-side * (2 + 2 * rng.next()), 0, 5.4 + 2 * rng.next()];
  const arrives = 0.95 + 0.1 * rng.next();
  const followed = rng.chance(0.35);
  const mate: Line = {
    x: side * (25 + rng.next()),
    z: 4.5 + 2 * rng.next(),
    heading: side * 95,
    rate: 0.8,
    phase: rng.next(),
    stretch: 0.4,
  };
  const meets = spotOf(mate, arrives);
  // Level with him in time, or far too late.
  const gap = followed ? 0.7 : 3.4 + rng.next();
  const closer: Line = { ...mate, rate: 1, stretch: 0.95, phase: rng.next() };
  const [wx, , wz] = wayOf(closer);
  return {
    side,
    near: runnerTo(near, 1.2 + 0.1 * rng.next(), both || nearer, side, rng),
    far: runnerTo(far, 1.5 + 0.12 * rng.next(), both || !nearer, side, rng),
    short: {
      mate,
      arrives,
      closer: {
        ...closer,
        x: meets[0] - side * gap - wx * arrives,
        z: meets[2] + 0.3 - wz * arrives,
      },
    },
  };
}

const running = ({ meets, arrives, heading }: Runner, time: number): Vec => {
  const [x, , z] = turned(heading);
  const left = (arrives - time) * SPEED;
  return [meets[0] - x * left, 0, meets[2] - z * left];
};

/** How much room somebody has at a moment, in metres. */
export function roomOf(corner: Corner, to: "short" | "near" | "far", time: number): number {
  if (to === "short") {
    const { mate, closer } = corner.short;
    return distance(spotOf(mate, time), spotOf(closer, time));
  }
  const runner = corner[to];
  const { marker } = runner;
  if (marker.tight) return Math.hypot(...marker.beside);
  return distance(running(runner, time), spotOf(marker.line, time));
}

const arrivalOf = (corner: Corner, to: Delivery): number =>
  to === "direct" ? 1.55 : corner[to].arrives;

export function decideCorner(
  to: Delivery | null,
  corner: Corner,
  skill: CornerSkill,
  rng: Rng,
): CornerPlay {
  // Nobody was chosen, so it goes to where the first defender is.
  if (to === null) return { to, ending: "cleared", flight: null, settled: 1.2 };
  const arrives = arrivalOf(corner, to);
  const settled = arrives + 0.3;
  if (to === "direct") {
    const saved = rng.chance(0.6);
    const goal = rng.chance(skill.direct);
    const ending = goal ? "goal" : saved ? "saved" : "wide";
    return { to, ending, flight: null, settled };
  }
  const free = roomOf(corner, to, arrives) >= skill.room;
  if (to === "short") return { to, ending: free ? "kept" : "lost", flight: null, settled };
  if (!free) return { to, ending: "cleared", flight: null, settled };
  const scores = rng.chance(skill.finish);
  const corners = { x: rng.chance(0.5) ? 1 : -1, y: 0.4 + rng.next() };
  const target = scores
    ? { x: corners.x * (2.4 + 0.8 * rng.next()), y: corners.y }
    : { x: corners.x * (0.4 + 1.2 * rng.next()), y: corners.y };
  const [x, , z] = corner[to].meets;
  const flight = fly({ from: [x, MEET_HEIGHT, z], target, speed: 13, bend: 0 }, !scores);
  return {
    to,
    ending: scores ? "assist" : "mate saved",
    flight,
    settled: arrives + flight.arrival,
  };
}

/* The ball. */

/** Where it comes down, and how much it bends on the way: out from goal and in again. */
function deliveredTo(corner: Corner, { to, ending }: CornerPlay): { at: Vec; bend: number } {
  const { side } = corner;
  if (to === "direct") {
    const height = ending === "wide" ? 3.1 : ending === "goal" ? 1.9 : 2;
    const deep = ending === "saved" ? CATCH_DEPTH : 0;
    return { at: [-side * (ending === "saved" ? 0.9 : 2.7), height, deep], bend: 4.6 };
  }
  if (to === "short") {
    const { mate, arrives } = corner.short;
    return { at: carried(mate, arrives), bend: 0 };
  }
  // Not beyond the first man.
  if (to === null) return { at: [side * 5.2, MEET_HEIGHT, 3.6], bend: 1.2 };
  const { meets, marker } = corner[to];
  const own = ending === "cleared" && marker.tight ? add(meets, marker.beside) : meets;
  return { at: [own[0], MEET_HEIGHT, own[2]], bend: 1.6 };
}

export function cornerBall(time: number, corner: Corner, play: CornerPlay | null): Vec {
  const from = flagOf(corner);
  if (!play || time <= 0) return from;
  const { to, ending } = play;
  const arrives = to === null ? CLEARED_AT : arrivalOf(corner, to);
  const { at, bend } = deliveredTo(corner, play);
  const { side } = corner;
  if (time <= arrives) {
    const part = time / arrives;
    const [x, y, z] = mix(from, at, part);
    const over = part * (1 - part);
    // It drops as anything thrown that far would.
    const up = to === "short" ? 0 : (9.81 / 2) * arrives * arrives * over;
    return [x, y + up, z + 4 * bend * over];
  }
  const since = time - arrives;
  switch (ending) {
    case "assist":
    case "mate saved":
      return play.flight!.positionAt(since);
    case "kept":
      return carried(corner.short.mate, time, arrives);
    case "lost":
      return knocked(at, [-side * 5, 0, 5], since);
    case "cleared":
      return knocked(at, [side * 3, 5, 11], since);
    case "saved":
      return at;
    case "wide":
      return knocked(at, [-side * 13, -3, -5], since);
    case "goal": {
      // Into the side of the net, and down.
      const down = Math.max(BALL_RADIUS, at[1] - 2 * since - 4.9 * since * since);
      const into = smooth(since, 0, 0.1);
      return [at[0] - side * 0.8 * into, down, -0.7 * into];
    }
  }
}
const CLEARED_AT = 1.05;

/* The people. */

export interface Placed {
  at: Vec;
  turn: number;
  pose: Skeleton;
}

export const CORNER_CAST = [
  "near",
  "far",
  "nearMarker",
  "farMarker",
  "mate",
  "closer",
  "post",
] as const;
export type CornerMan = (typeof CORNER_CAST)[number];
export const isOurs = (who: CornerMan): boolean =>
  who === "near" || who === "far" || who === "mate";

const CLEAN = { at: -0.58, met: "cleanly", flight: null } satisfies Header;
const LATE = { at: -0.5, met: "missed", flight: null } satisfies Header;
/** Not his ball, so he runs a little further and stops. */
const NOBODY = { at: null, met: "missed", flight: null } satisfies Header;

/** Somebody who runs to where a ball is headed, jumping or not. */
export function headed(
  spot: Vec,
  heading: number,
  time: number,
  how: Header | null,
  ball: Vec,
): Placed {
  const turn = Math.PI - (heading * Math.PI) / 180;
  const [cos, sin, dx, dz] = [Math.cos(turn), Math.sin(turn), ball[0] - spot[0], ball[2] - spot[2]];
  const seen: Vec = [dx * cos - dz * sin, ball[1], dx * sin + dz * cos];
  return { at: spot, turn, pose: headerPose(time, how, seen) };
}

export function cornerMan(
  who: CornerMan,
  time: number,
  corner: Corner,
  play: CornerPlay | null,
): Placed {
  const ball = cornerBall(time, corner, play);
  const { side, short } = corner;
  const runs = (line: Line, settled?: number): Placed => ({
    ...placeOf(line),
    pose: runnerPose(line, time, null, settled),
  });
  if (who === "mate") return runs(short.mate, short.arrives);
  if (who === "closer") return runs(short.closer, short.arrives - 0.1);
  if (who === "post") {
    const how = !play ? null : play.to === null ? CLEAN : NOBODY;
    return headed([side * 5.2, 0, 3.6], side * 90, time - CLEARED_AT, how, ball);
  }
  const to = who === "near" || who === "nearMarker" ? "near" : "far";
  const { meets, arrives, heading, marker } = corner[to];
  const own = time - arrives;
  const his = play?.to === to;
  const cleared = play?.ending === "cleared";
  if (who === to)
    return headed(meets, heading, own, !play ? null : !his ? NOBODY : cleared ? LATE : CLEAN, ball);
  if (!marker.tight) return runs(marker.line, arrives - 0.1);
  return headed(
    add(meets, marker.beside),
    heading,
    own,
    !play ? null : his && cleared ? CLEAN : NOBODY,
    ball,
  );
}

/** What the keeper does, and when the time for it starts. */
export function cornerKeeper(
  corner: Corner,
  play: CornerPlay | null,
): { save: Save; from: number } | null {
  if (!play) return null;
  if (play.flight) return { save: play.flight, from: arrivalOf(corner, play.to!) };
  if (play.to !== "direct" || play.ending === "wide") return null;
  const { at } = deliveredTo(corner, play);
  const arrival = 0.75;
  const hands: Vec = play.ending === "saved" ? at : [at[0] * 0.55, 1.7, 0];
  const start = clamp(arrival - 0.56, 0, arrival);
  return {
    save: { crossing: [at[0], at[1], 0], arrival, dive: { start, hands } },
    from: arrivalOf(corner, "direct") - arrival,
  };
}
