import type { Others } from "./rebound";
import type { Risk } from "../dice";
import type { Rng } from "../rng";
import { fly, GOAL, resultOf, type Flight, type Shot, type Wall } from "./ball";
import { widened, type LetGo } from "./steady";
import { BALL_RADIUS } from "./strike";
import { clamp, type Vec } from "./vec";

/**
 * Aiming a shot. The player chooses a spot on the goal; how hard that spot is to hit
 * decides how far from it the ball can end up. Nothing here is hidden from the player:
 * the ring on the screen is exactly the area the ball can go to.
 */

/** A point on the goal line: metres right of the middle, seen by the shooter, and height. */
export interface Aim extends LetGo {
  x: number;
  y: number;
}

/** Where the ball is placed: just outside the arc, a little right of the middle. */
export const SPOT: Vec = [0.8, BALL_RADIUS, 18];
/** Where a shot is taken from, and how steady the player is: 1 is average, less is better. */
export interface Chance {
  spot: Vec;
  unsteady: number;
  /** Set for a header: how fast it goes, in metres per second. */
  speed?: number;
  /** Set for a free kick: spin, and who is in the way. */
  bend?: number;
  dip?: number;
  wall?: Wall;
  /** Set when the keeper is off the line: how far. */
  stands?: number;
  /** Who else goes for it if it comes back. Without them the shot is the end of it. */
  others?: Others;
  /** Set for a rebound: the keeper is still on the ground (see Shot). */
  down?: Shot["down"];
  /** How good the keeper is, from -1 to 1. */
  keeper?: number;
  /** Set for a ball hit into the ground (see Shot). */
  bounces?: number;
}
export const PRACTICE: Chance = { spot: SPOT, unsteady: 1 };

const SPEED = 25;
/** A right-footed shot with the instep curls a little to the left. */
const CURL = -3;

export const AIM_LIMITS = { x: 4, y: 2.7 } as const;
export const FIRST_AIM: Aim = { x: -1.6, y: 0.8 };
/** How far one press of an arrow key moves the aim, in metres. */
const NUDGE = 0.2;

const within = (x: number, y: number): Aim => ({
  x: clamp(x, -AIM_LIMITS.x, AIM_LIMITS.x),
  y: clamp(y, BALL_RADIUS, AIM_LIMITS.y),
});

/**
 * Pulling back from the ball, like a catapult: pull left to aim right, pull further down
 * to aim higher. `right` and `down` are 1 at a full pull.
 */
export const aimFromPull = (right: number, down: number): Aim =>
  within(-right * AIM_LIMITS.x, down * AIM_LIMITS.y);

export const aimAt = (point: Aim): Aim => within(point.x, point.y);

const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-NUDGE, 0],
  ArrowRight: [NUDGE, 0],
  ArrowUp: [0, NUDGE],
  ArrowDown: [0, -NUDGE],
};

/** The aim after a key press, or null for a key that does not aim. */
export function aimFromKey(aim: Aim, key: string): Aim | null {
  const move = Object.hasOwn(KEYS, key) ? KEYS[key]! : null;
  return move && within(aim.x + move[0], aim.y + move[1]);
}

/** How far from the aim the ball can end up: more for the corners, most for the top ones. */
export const spread = ({ x, y, loose }: Aim, { unsteady }: Chance): number =>
  widened(
    unsteady * (0.35 + 0.55 * (Math.abs(x) / GOAL.halfWidth) + 0.22 * (y / GOAL.height)),
    loose,
  );

/** A chip with little behind it takes longer to come down, and the keeper gets back to it. */
const weight = ({ y }: Aim): number => 0.86 + 0.14 * clamp(y / 1.3, 0, 1);

export const shotAt = (
  aim: Aim,
  { spot, speed, bend, dip, wall, stands, down, keeper, bounces }: Chance,
): Shot => ({
  from: spot,
  target: aim,
  speed: (speed ?? SPEED) * (stands ? weight(aim) : 1),
  bend: bend ?? (speed === undefined ? CURL : 0),
  dip,
  wall,
  stands,
  down,
  keeper,
  bounces,
});

/** How far off it can be in height, next to how far to the side. A chip is easier to judge. */
export const upright = ({ stands }: Chance): number => (stands ? 0.55 : 1);

/** `turn` and `out` run from 0 to 1 and cover the ring evenly. */
function landing(aim: Aim, chance: Chance, turn: number, out: number): Aim {
  const far = spread(aim, chance) * Math.sqrt(out);
  return {
    x: aim.x + Math.cos(turn * Math.PI * 2) * far,
    y: Math.max(BALL_RADIUS, aim.y + Math.sin(turn * Math.PI * 2) * far * upright(chance)),
  };
}

export const takeShot = (aim: Aim, rng: Rng, chance: Chance): Flight =>
  fly(shotAt(landing(aim, chance, rng.next(), rng.next()), chance));

const SAMPLES = 160;
const GOLDEN = (1 + Math.sqrt(5)) / 2;

/** The share of shots at this aim that go in, and that miss the target altogether. */
export function chances(aim: Aim, chance: Chance): { goal: number; miss: number } {
  let goal = 0;
  let miss = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const spot = landing(aim, chance, (i * GOLDEN) % 1, (i + 0.5) / SAMPLES);
    const result = resultOf(shotAt(spot, chance));
    if (result === "goal") goal++;
    else if (result !== "saved") miss++;
  }
  return { goal: goal / SAMPLES, miss: miss / SAMPLES };
}

/**
 * The game's usual three words, by how likely the ball is to miss the target. It is about the
 * place, so when the ball was let go does not matter.
 */
export function riskOf({ x, y }: Aim, chance: Chance): Risk {
  const { miss } = chances({ x, y }, chance);
  if (miss < 0.05) return "safe";
  return miss < 0.3 ? "balanced" : "risky";
}

const third = (value: number, edge: number) => (value < -edge ? -1 : value > edge ? 1 : 0);

/** The aim in words, for anyone who cannot see the ring. */
export function describeAim(aim: Aim): string {
  const height = aim.y < 0.8 ? "Low" : aim.y < 1.7 ? "Mid-height" : "High";
  const side = ["left", "centre", "right"][third(aim.x, 0.6) + 1]!;
  if (Math.abs(aim.x) > GOAL.halfWidth) return `${height}, outside the ${side} post`;
  const corner = Math.abs(aim.x) > 2.4 ? `${side} corner` : side;
  return `${height}, ${corner}`;
}

/** What happened, in words. */
export function describeResult({ result, crossing }: Flight): string {
  if (result === "goal") return "Goal!";
  if (result === "saved") return "Saved";
  if (result === "blocked") return "Into the wall";
  if (result === "post") return crossing[1] > GOAL.height ? "Off the bar" : "Off the post";
  return crossing[1] > GOAL.height ? "Over the bar" : "Wide";
}
