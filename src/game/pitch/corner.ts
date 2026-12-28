import type { Rng } from "../rng";
import type { Risk } from "../dice";
import { knocked } from "./aerial";
import { CATCH_DEPTH, type Flight } from "./ball";
import type { Skeleton } from "./body";
import { headerPose, MEET_HEIGHT, type Header } from "./header";
import { SPEED } from "./jog";
import type { Save } from "./keeper";
import { carried, placeOf, runnerPose, shifted, spotOf, wayOf, type Line } from "./runners";
import { GOLDEN, strayed, type Spot } from "./spot";
import { widened } from "./steady";
import { BALL_RADIUS, strikePose } from "./strike";
import { mateShot, suited } from "./mate";
import { hipsOf, type Place } from "./posed";
import { follow, RUNS, type Chaser, type Followed, type Tried } from "./rebound";
import { add, clamp, distance, mix, smooth, type Vec } from "./vec";

/**
 * Taking a corner. The ball is struck at time 0. During the run-up two team-mates run in,
 * one to each post, each with a marker; somebody comes short, and may be followed. The
 * player sees who is losing his marker and points at where it should come down. As in open play nothing is
 * looked up: a cross is headed away because a defender really is there.
 */

export type Delivery = "short" | "near" | "far" | "direct";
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
  /** How far from where it was meant a cross can come down, in metres. */
  stray: number;
  /** How likely a free header is to go in, and a corner straight at goal. */
  finish: number;
  direct: number;
  /** How unsteady a shot is, if the ball comes back to the player. */
  unsteady: number;
  /** How good the keeper is, from -1 to 1. */
  keeper?: number;
}

export interface CornerPlay {
  /** Null when nobody of ours is anywhere near it. */
  to: Delivery | null;
  /** Where it comes down. */
  lands: Spot;
  ending: "kept" | "assist" | "mate saved" | "cleared" | "lost" | "goal" | "saved" | "wide";
  /** The header, on its way to goal. */
  flight: Flight | null;
  /** The way it goes when it is headed away. */
  away: Flight | null;
  /** When there is nothing left to find out. */
  settled: number;
}

/** When it stops for the player to choose where it goes. */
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

/** Where each of them meets the ball if he just keeps running. */
export function meetsCorner({ near, far, short }: Corner, to: "short" | "near" | "far"): Spot {
  const [x, , z] =
    to === "short" ? carried(short.mate, short.arrives) : (to === "near" ? near : far).meets;
  return { x, z };
}

/** How far a team-mate goes out of his way for it. */
const BENDS = { short: 3, near: 2.4, far: 2.4 };

/** Who a corner that comes down here is for. */
export function readCorner(corner: Corner, spot: Spot): Delivery | null {
  if (spot.z < 1.8 && Math.abs(spot.x) < 4.2) return "direct";
  let best = { to: null as Delivery | null, part: 1 };
  for (const to of ["short", "near", "far"] as const) {
    const at = meetsCorner(corner, to);
    const part = Math.hypot(at.x - spot.x, at.z - spot.z) / BENDS[to];
    if (part <= best.part) best = { to, part };
  }
  return best.to;
}

/** One along the grass to somebody near does not go far wrong. */
const strayOf = (to: Delivery | null, { stray }: CornerSkill) => (to === "short" ? 0.5 : stray);
/** Whether he will have room to head it when it gets there. */
export const isFree = (corner: Corner, to: "short" | "near" | "far", { room }: CornerSkill) =>
  roomOf(corner, to, arrivalOf(corner, to)) >= room;

const SAMPLES = 40;
/** Who it is for, how far off it can come down, and how risky that is. */
export function cornerProspect(
  corner: Corner,
  spot: Spot,
  skill: CornerSkill,
): { to: Delivery | null; stray: number; risk: Risk } {
  const to = readCorner(corner, spot);
  const stray = strayOf(to, skill);
  if (to === null || to === "direct" || !isFree(corner, to, skill)) {
    return { to, stray, risk: "risky" };
  }
  let good = 0;
  for (let i = 0; i < SAMPLES; i++) {
    if (readCorner(corner, strayed(spot, stray, (i * GOLDEN) % 1, (i + 0.5) / SAMPLES)) === to)
      good++;
  }
  const works = good / SAMPLES;
  return {
    to,
    stray,
    risk: works < 0.55 ? "risky" : to === "short" && works > 0.85 ? "safe" : "balanced",
  };
}

/** How far whoever is spare can get to clear it. */
const REACHED = 6;

/** Out to the side it came from, straight out of the box, or anywhere in between. */
function headedAway(
  corner: Corner,
  { to, lands }: Pick<CornerPlay, "to" | "lands">,
  rng: Rng,
): CornerPlay {
  const { side } = corner;
  // Whoever is there gets his head to it, and mostly sends it back the way it came.
  const back = rng.chance(0.6);
  const go: Vec = back
    ? [side * (7 + 2.5 * rng.next()), 4 + rng.next(), 2.5 + 3 * rng.next()]
    : [side * (5 * rng.next() - 3), 3.5 + 1.5 * rng.next(), 4 + 4 * rng.next()];
  const made: CornerPlay = {
    to,
    lands,
    ending: "cleared",
    flight: null,
    away: null,
    settled: clearedAt(corner, to) + 0.25,
  };
  const from = deliveredTo(corner, made).at;
  const away: Flight = {
    result: "blocked",
    arrival: 0,
    crossing: from,
    positionAt: (time) => knocked(from, go, time),
  };
  return { ...made, away };
}
const clearedAt = (corner: Corner, to: Delivery | null) =>
  to === null ? CLEARED_AT : arrivalOf(corner, to);

export function decideCorner(
  target: Spot,
  corner: Corner,
  skill: CornerSkill,
  rng: Rng,
): CornerPlay {
  const meant = readCorner(corner, target);
  const direct = meant === "direct";
  const { loose } = target;
  const stray = widened(strayOf(meant, skill), loose);
  const lands = direct ? target : strayed(target, stray, rng.next(), rng.next());
  const read = direct ? meant : readCorner(corner, lands);
  // It drifts under the bar now and then, but only a goal when it was meant as one.
  const to = read === "direct" && !direct ? null : read;
  if (to === null) {
    // It drops shorter when it is aimed further away than anybody could run to.
    const [px, , pz] = POST_AT(corner.side);
    const far = Math.min(1, REACHED / Math.hypot(lands.x - px, lands.z - pz));
    const there = { x: px + (lands.x - px) * far, z: pz + (lands.z - pz) * far };
    return headedAway(corner, { to, lands: there }, rng);
  }
  const arrives = arrivalOf(corner, to);
  const settled = arrives + 0.3;
  if (to === "direct") {
    const saved = rng.chance(0.6);
    const goal = rng.chance(skill.direct * (loose === undefined ? 1 : 2 * (1 - loose)));
    const ending = goal ? "goal" : saved ? "saved" : "wide";
    return { to, lands, ending, flight: null, away: null, settled };
  }
  const free = isFree(corner, to, skill);
  if (to === "short") {
    return { to, lands, ending: free ? "kept" : "lost", flight: null, away: null, settled };
  }
  if (!free) return headedAway(corner, { to, lands }, rng);
  // A ball he has to go out of his way for is harder to head.
  const { x, z } = meetsCorner(corner, to);
  const off = Math.hypot(x - lands.x, z - lands.z) / BENDS[to];
  const scores = rng.chance(skill.finish * suited(off));
  const flight = mateShot(scores, () => [lands.x, MEET_HEIGHT, lands.z], 13, rng);
  const ending = scores ? "assist" : "mate saved";
  return { to, lands, ending, flight, away: null, settled: arrives + flight.arrival };
}

/** The header at goal or the clearance, and when it was met, if it can come back to anybody. */
export function comesBack(
  corner: Corner,
  { to, flight, away }: CornerPlay,
): { flight: Flight; struck: number } | null {
  const met = flight ?? away;
  return met && { flight: met, struck: clearedAt(corner, to) };
}

/** Who goes for it: the man at the other post, whoever of theirs is free, and the player. */
export function cornerChaser(who: Chaser, { to }: CornerPlay): CornerMan | null {
  if (who === "player") return null;
  if (who === "mate") return to === "far" ? "near" : "far";
  return to === null ? "nearMarker" : "post";
}

/** How long after the kick the player is on his way into the box. */
const FOLLOWS_IN = 0.55;

/** The whole corner, and what comes of it if the ball stays in play. */
export function takeCorner(
  { first, again }: Tried<Spot>,
  corner: Corner,
  skill: CornerSkill,
  rng: Rng,
): Followed<CornerPlay> {
  const play = decideCorner(first, corner, skill, rng);
  const back = comesBack(corner, play);
  if (!back) return { play, loose: null };
  const { flight, struck } = back;
  const whereabouts = (who: Chaser, since: number): Vec => {
    const man = cornerChaser(who, play);
    if (!man) return hipsOf(takerAt(corner), strikePose(FOLLOWS_IN));
    const { pose, ...at } = cornerMan(man, struck + since, corner, play);
    return hipsOf(at, pose);
  };
  const from = Math.max(0.1, flight.arrival - 0.3);
  const loose = follow(
    flight,
    whereabouts,
    { spot: flagOf(corner), unsteady: skill.unsteady, keeper: skill.keeper },
    again,
    rng,
    // The player does not wait at the flag to see what happens.
    { ...RUNS, player: { late: FOLLOWS_IN - struck - from, speed: 7.2 } },
  );
  return { play, loose };
}

/** Behind the flag, facing the middle of the box. */
export function takerAt(corner: Pick<Corner, "side">): Place {
  const [x, , z] = flagOf(corner);
  return { at: [x, 0, z], turn: Math.atan2(-x, 6 - z) };
}

/* The ball. */

/** Where it comes down, and how much it bends on the way: out from goal and in again. */
function deliveredTo(corner: Corner, { to, ending, lands }: CornerPlay): { at: Vec; bend: number } {
  const { side } = corner;
  if (to === "direct") {
    const height = ending === "wide" ? 3.1 : ending === "goal" ? 1.9 : 2;
    const deep = ending === "saved" ? CATCH_DEPTH : 0;
    return { at: [-side * (ending === "saved" ? 0.9 : 2.7), height, deep], bend: 4.6 };
  }
  if (to === "short") return { at: [lands.x, BALL_RADIUS, lands.z], bend: 0 };
  // Nobody of ours is there, but one of theirs is.
  if (to === null) return { at: [lands.x, MEET_HEIGHT, lands.z], bend: 1.2 };
  const { marker } = corner[to];
  const [bx, , bz] = ending === "cleared" && marker.tight ? marker.beside : [0, 0, 0];
  return { at: [lands.x + bx, MEET_HEIGHT, lands.z + bz], bend: 1.6 };
}

export function cornerBall(time: number, corner: Corner, play: CornerPlay | null): Vec {
  const from = flagOf(corner);
  if (!play || time <= 0) return from;
  const { to, ending } = play;
  const arrives = clearedAt(corner, to);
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
      return carried(bentTo(corner, play, 1), time, arrives);
    case "lost":
      return knocked(at, [-side * 5, 0, 5], since);
    case "cleared":
      return play.away!.positionAt(since);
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
const CLEARED_AT = 1.15;
const POST_AT = (side: 1 | -1): Vec => [side * 5.2, 0, 3.6];

/* The people. */

/** The run of whoever comes short, bent towards where the ball comes down. */
function bentTo(corner: Corner, { to, lands }: CornerPlay, part: number): Line {
  const { mate } = corner.short;
  if (to !== "short") return mate;
  const { x, z } = meetsCorner(corner, "short");
  return shifted(mate, [(lands.x - x) * part, 0, (lands.z - z) * part]);
}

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
  const bent = (arrives: number) => smooth(time, LAST_WORD, arrives - 0.1);
  if (who === "mate") {
    return runs(play ? bentTo(corner, play, bent(short.arrives)) : short.mate, short.arrives);
  }
  if (who === "closer") return runs(short.closer, short.arrives - 0.1);
  if (who === "post") {
    // Whoever is spare: he gets to the ball that is for nobody.
    const goes = play?.to === null ? bent(CLEARED_AT) : 0;
    const at = mix(POST_AT(side), [play?.lands.x ?? 0, 0, play?.lands.z ?? 0], goes);
    return headed(at, side * 90, time - CLEARED_AT, !play ? null : goes ? CLEAN : NOBODY, ball);
  }
  const to = who === "near" || who === "nearMarker" ? "near" : "far";
  const { arrives, heading, marker } = corner[to];
  const own = time - arrives;
  const his = play?.to === to;
  const was = corner[to].meets;
  const meets = his ? mix(was, [play.lands.x, 0, play.lands.z], bent(arrives)) : was;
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
    save: { crossing: [at[0], at[1], 0], arrival, dive: { start, full: arrival, hands } },
    from: arrivalOf(corner, "direct") - arrival,
  };
}
