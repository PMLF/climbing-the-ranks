import type { Timing } from "./steady";
import type { Rng } from "../rng";
import {
  CATCH_DEPTH,
  CATCH_WIDTH,
  fly,
  keeperReach,
  withinReach,
  type Flight,
  type Shot,
} from "./ball";
import { curve } from "./curve";
import { QUICKEST, type Save } from "./keeper";
import { BALL_RADIUS } from "./strike";
import { clamp, mix, smooth, type Vec } from "./vec";

/**
 * Facing a shot as the goalkeeper. Where it is going is read little by little: a ring on
 * the goal always holds the spot, and closes in on it during the run-up and the flight. The
 * player picks the moment, which way and how far. A long dive takes longer, so it has to begin
 * earlier; one that begins too early is over before the ball comes.
 *
 * As everywhere on the pitch, x is to the right as seen by the shooter.
 */

export interface Faced {
  shot: Shot;
  /** How far off the line the keeper is. The nearer to the ball, the less there is to cover. */
  stands: number;
  /** Where and when the ball gets as far as the keeper: across and up, seconds from the strike. */
  meets: { x: number; y: number };
  arrival: number;
  /** The ball as it comes, before anything is done about it. */
  flight: Flight;
  /** Where the middle of the ring starts, away from the truth, as a share of its size. */
  doubt: { x: number; y: number };
}

/** Where to put the hands, and when it was decided. Seconds from the strike. */
export interface Dive {
  at: number;
  x: number;
  y: number;
}

export interface KeeperPlay {
  saved: boolean;
  flight: Flight;
  save: Save;
}

/** How hard a shot is hit, in metres per second, unless it is said otherwise. */
const SPEED = 24;

/** A shot on target, more often towards the corners than at the keeper. */
export function faceShot(
  rng: Rng,
  spot: { right: number; out: number; speed?: number; stands?: number },
  /** How good the forward is, from -1 to 1: the better, the nearer the post and the harder. */
  rival = 0,
): Faced {
  const side = rng.chance(0.5) ? -1 : 1;
  const target = {
    x: side * (0.3 + 2.8 * rng.next() ** (0.5 - 0.15 * rival)),
    y: 0.2 + 1.8 * rng.next(),
  };
  const shot: Shot = {
    from: [spot.right, BALL_RADIUS, spot.out],
    target,
    speed: (spot.speed ?? SPEED) + rival,
    bend: -3,
  };
  const turn = rng.next() * Math.PI * 2;
  const out = 0.85 * Math.sqrt(rng.next());
  const flight = fly(shot, false);
  const stands = spot.stands ?? 0;
  const arrival = flight.arrival * (1 - stands / spot.out);
  const [x, y] = stands ? flight.positionAt(arrival) : [target.x, target.y];
  return {
    shot,
    flight,
    stands,
    meets: { x, y },
    arrival,
    doubt: { x: Math.cos(turn) * out, y: Math.sin(turn) * out },
  };
}

const SHARPEN = curve([
  [-1.4, 2.6],
  [-0.5, 1.7],
  [0, 1.1],
  [0.3, 0.62],
  [0.75, 0.2],
]);
/** The run-up is only read from here on. */
export const FIRST_READ = -1.1;

/** What the keeper can tell at a moment. `blur` is 1 for an average one; less is better. */
export function reading(
  faced: Faced,
  time: number,
  blur: number,
): { x: number; y: number; r: number } {
  const r = Math.max(0.2, SHARPEN(time) * blur);
  const target = faced.meets;
  return { x: target.x + faced.doubt.x * r, y: target.y + faced.doubt.y * r, r };
}

/** How near the hands have to be to the ball. */
const GLOVES = 0.6;
type DiveSeen = NonNullable<Save["dive"]>;
/** How far from the chest a ball can be stopped without a dive. */
const BLOCK = 0.55;
/** Somebody who stays on his feet does not start to move any earlier than this. */
const UNHURRIED = 0.56;
/** A decision takes this long to reach the legs. */
const SET_OFF = 0.04;
/** Where the hands are before anything happens. */
export const HOME: Vec = [0, 1.1, 0];

/** The keeper of the shots the player takes sets off this long after the strike. */
const HEAD_START = 0.16;

/** From setting off to being at full stretch, this far to the side. */
export const stretchTime = (across: number): number =>
  clamp((Math.abs(across) - 0.75) / 5 + 0.32 - HEAD_START, QUICKEST, 0.56);

/** How long the hands stay there before the fall takes them down: longer for a short step. */
export const hangTime = (across: number): number =>
  0.6 - 0.4 * smooth(Math.abs(across), CATCH_WIDTH, 1.6);

/** Lying on the grass, only what comes along it is stopped. */
const ON_THE_GRASS = { high: 0.5, near: 0.5 };
/** How far the hands slide on once he is down. */
const SLIDES = 0.42;

/** The furthest the hands get towards a point with this long to do it. */
function handsAt(dive: Dive, time: number): Vec {
  const reach = keeperReach(Math.max(0, time) + HEAD_START);
  const wanted: Vec = [clamp(dive.x, -3.4, 3.4), clamp(dive.y, 0.15, 2.4), 0];
  let part = 1;
  while (part > 0 && !withinReach(mix(HOME, wanted, part), reach)) part -= 0.02;
  return mix(HOME, wanted, Math.max(0, part));
}

/** Whether a dive gets to the ball, and how it looks. */
function goFor({ arrival, meets }: Faced, made: Dive): { saved: boolean; dive: DiveSeen } {
  const time = Math.max(0, arrival - made.at - SET_OFF);
  const hands = handsAt(made, time);
  const start = made.at + SET_OFF;
  const wide = Math.abs(hands[0]) > CATCH_WIDTH;
  const full = stretchTime(hands[0]);

  // Too early, and he is already down when it comes.
  if (wide && time > full + hangTime(hands[0])) {
    const side = Math.sign(hands[0]);
    const lies = hands[0] + side * SLIDES;
    const saved = meets.y < ON_THE_GRASS.high && Math.abs(meets.x - lies) < ON_THE_GRASS.near;
    const x = saved ? meets.x - side * SLIDES : hands[0];
    return { saved, dive: { start, full: start + full, hands: [x, hands[1], 0] } };
  }

  const off = Math.hypot(hands[0] - meets.x, hands[1] - meets.y);
  // Too late for a dive, only a ball close to the body can still be stopped.
  const late = time < QUICKEST;
  const near = Math.hypot(meets.x, meets.y - HOME[1]) < BLOCK;
  const saved = off <= GLOVES && (!late || near);
  return {
    saved,
    dive: {
      start: wide ? start : Math.max(start, arrival - UNHURRIED),
      full: arrival,
      // Close enough to save means the hands find the ball.
      hands: saved
        ? [meets.x, meets.y, 0]
        : late
          ? mix(HOME, hands, (0.6 * time) / QUICKEST)
          : hands,
    },
  };
}

/** Whether a dive for this ball would come off if it began now, for somebody who knew the spot. */
export function isTime(faced: Faced, time: number): boolean {
  const { meets, arrival } = faced;
  if (Math.abs(meets.x) <= CATCH_WIDTH && time < 0) return false;
  const early = arrival - time - SET_OFF > stretchTime(meets.x) + hangTime(meets.x);
  return !early && goFor(faced, { at: time, ...meets }).saved;
}

/** How well a dive was timed, whichever way it went. Null if no moment would have done. */
export function diveTiming(faced: Faced, at: number): Timing | null {
  if (isTime(faced, at)) return { off: 0, good: true };
  const STEP = 0.01;
  let nearest: number | null = null;
  for (let time = faced.arrival - 1.2; time < faced.arrival; time += STEP) {
    if (!isTime(faced, time)) continue;
    if (nearest === null || Math.abs(at - time) < Math.abs(at - nearest)) nearest = time;
  }
  return nearest === null ? null : { off: at - nearest, good: false };
}

/** Decides it. `dive` is null if the keeper never moved. */
export function decideDive(faced: Faced, dive: Dive | null): KeeperPlay {
  const { arrival, meets } = faced;
  const made = dive && dive.at < arrival ? dive : { at: arrival - 0.2, x: 0, y: HOME[1] };
  const { saved, dive: seen } = goFor(faced, made);
  return {
    saved,
    flight: stopped(faced, saved),
    save: { crossing: [meets.x, meets.y, 0], arrival, dive: seen },
  };
}

/** The ball once the keeper has had his say. In front of the goal it is stopped on the way. */
function stopped({ shot, flight, stands, meets, arrival }: Faced, saved: boolean): Flight {
  if (!stands || !saved) return fly(shot, saved);
  const from: Vec = [shot.from[0], shot.from[1], shot.from[2] - stands];
  const own = fly({ ...shot, from, target: meets }, true);
  // Held a little in front of him, or pushed away from where he is.
  const held = Math.abs(meets.x) < CATCH_WIDTH;
  const front = held ? arrival * (1 - CATCH_DEPTH / from[2]) : arrival;
  return {
    ...own,
    arrival,
    positionAt: (time) => {
      if (time <= front) return flight.positionAt(time);
      if (held) return flight.positionAt(front);
      const [x, y, z] = own.positionAt(own.arrival + time - arrival);
      return [x, y, z + stands];
    },
  };
}
