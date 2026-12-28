import type { Rng } from "../rng";
import { fly, type Flight } from "./ball";
import { BEST, crossAt, MEET_HEIGHT } from "./header";
import type { Timing } from "./steady";
import { BALL_RADIUS } from "./strike";
import { add, combine, mix, radians, scale, smooth, type Vec } from "./vec";

/**
 * A cross into the player's own box, with a forward who wants it too: a defender heads it
 * away, a goalkeeper catches or punches it. It is met at time 0, as in `header.ts`.
 */

export type Duty = "head" | "catch" | "punch";

export interface HighBall {
  duty: Duty;
  /** Where it can be met. */
  spot: Vec;
  /** Which side it comes from: 1 is the right, seen from the pitch. */
  side: 1 | -1;
  /** How many seconds are good enough. */
  window: number;
}

export interface Aerial {
  at: number | null;
  result: "won" | "loose" | "lost";
  /** The forward's header, if he gets to it. */
  against: Flight | null;
}

/** Hands get higher than a head. */
const HANDS_HIGHER = 0.42;

export const highBall = (
  duty: Duty,
  { right, out }: { right: number; out: number },
  side: 1 | -1,
  window: number,
): HighBall => ({
  duty,
  spot: [right, MEET_HEIGHT + (duty === "head" ? 0 : HANDS_HIGHER), out],
  side,
  window,
});

/** After this it is too late to get off the ground. */
export const LAST_JUMP = -0.2;
/** Outside the window by up to this much, the ball is met but not cleanly. */
const NEARLY = 0.12;

/** `at` is when the player jumped, or null for never. */
export function decideAerial(at: number | null, ball: HighBall, rng: Rng): Aerial {
  const jumped = at === null || at > LAST_JUMP ? null : at;
  const late = jumped === null ? Infinity : Math.abs(jumped - BEST) - ball.window / 2;
  if (late <= 0) return { at: jumped, result: "won", against: null };
  if (late <= NEARLY) return { at: jumped, result: "loose", against: null };
  const side = rng.chance(0.5) ? 1 : -1;
  // Only a goalkeeper who comes and misses leaves the goal open.
  const conceded = ball.duty !== "head";
  const target = conceded
    ? { x: side * (1.6 + 1.2 * rng.next()), y: 0.5 + 0.8 * rng.next() }
    : { x: side * (4.6 + 1.5 * rng.next()), y: 0.8 + rng.next() };
  const shot = { from: ball.spot, target, speed: 13, bend: 0 };
  return { at: jumped, result: "lost", against: fly(shot, conceded ? false : undefined) };
}

/** How well a jump was timed. */
export const jumpTiming = (at: number, { window }: HighBall): Timing => ({
  off: at - BEST,
  good: Math.abs(at - BEST) <= window / 2,
});

/** When there is nothing left to find out. */
export const settledIn = ({ against }: Aerial): number => against?.arrival ?? 0.35;

const GRAVITY = -9.81;

/** The ball, given where the player's hands are. */
export function highBallAt(time: number, ball: HighBall, play: Aerial | null, hands: Vec): Vec {
  if (!play || time <= 0) return crossAt(time, { spot: ball.spot, unsteady: 1 }, ball.side);
  if (play.against) return play.against.positionAt(time);
  if (ball.duty === "catch" && play.result === "won") {
    return mix(ball.spot, hands, smooth(time, 0, 0.08));
  }
  const away: Record<Duty, Vec> = {
    head: [ball.side * 6, 5.5, 11],
    punch: [ball.side * 5, 6, 14],
    catch: [0, 1, 1],
  };
  const go = play.result === "won" ? away[ball.duty] : ([-ball.side * 2.5, 1.5, 2.5] satisfies Vec);
  return knocked(ball.spot, go, time);
}

/** A ball sent somewhere at a speed: it comes down, bounces once and rolls on. */
export function knocked(from: Vec, go: Vec, time: number): Vec {
  const height = from[1] - BALL_RADIUS;
  const lands = (-go[1] - Math.sqrt(go[1] ** 2 - 2 * GRAVITY * height)) / GRAVITY;
  const flying = Math.min(time, lands);
  const past = Math.max(0, time - lands);
  const rolled = flying + (0.6 * (1 - Math.exp(-past * 1.2))) / 1.2;
  const bounce = Math.max(0, 2.4 * Math.min(1, lands) * past + (GRAVITY * past * past) / 2);
  const up = height + go[1] * flying + (GRAVITY * flying * flying) / 2;
  const flat = add(from, scale([go[0], 0, go[2]], rolled));
  return [flat[0], BALL_RADIUS + (past > 0 ? bounce : Math.max(0, up)), flat[2]];
}

/** The player comes across the goal towards the ball, in degrees from straight out. */
const ACROSS = 68;

/** From the player's own coordinates, which start under the ball, to the pitch and back. */
export const turnOf = ({ side }: HighBall): number => radians(side * ACROSS);
export function toPitch(ball: HighBall, [x, y, z]: Vec): Vec {
  const [cos, sin] = [Math.cos(turnOf(ball)), Math.sin(turnOf(ball))];
  return [ball.spot[0] + x * cos + z * sin, y, ball.spot[2] - x * sin + z * cos];
}
export function toOwn(ball: HighBall, at: Vec): Vec {
  const [cos, sin] = [Math.cos(turnOf(ball)), Math.sin(turnOf(ball))];
  const [x, z] = [at[0] - ball.spot[0], at[2] - ball.spot[2]];
  return [x * cos - z * sin, at[1], x * sin + z * cos];
}

/** The forward gets up a moment later than he should, beside the player. */
export const rivalJump = (play: Aerial | null) => ({
  at: play?.result === "lost" ? BEST : BEST + 0.1,
  met: "missed" as const,
  flight: null,
});

/** Where a keeper's hands go while jumping: to the ball, and then down, with it or without it. */
export function keeperHands(
  time: number,
  chest: Vec,
  ball: Vec,
  duty: Duty,
  held: boolean,
): readonly [Vec, Vec] {
  const apart = duty === "catch" ? 0.13 : 0.07;
  const up: Vec = [ball[0], ball[1] - 0.04, ball[2] - 0.12];
  const hugged = combine([chest, 1], [[0, -0.16, 0.3], 1]);
  const at = mix(up, hugged, smooth(time, held ? 0.1 : 0.2, held ? 0.5 : 0.7));
  return [add(at, [apart, 0, 0]), add(at, [-apart, 0, 0])];
}
