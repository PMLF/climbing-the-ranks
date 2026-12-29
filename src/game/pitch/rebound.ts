import type { Rng } from "../rng";
import { takeShot, type Aim, type Chance } from "./aim";
import type { Flight } from "./ball";
import { buildSkeleton, lean, plantedFoot, type Skeleton } from "./body";
import { runningAlong } from "./jog";
import { mateShot } from "./mate";
import { fromWorldTo, hipsOf, mixed, moved, type Place } from "./posed";
import { BALL_RADIUS, strikePose } from "./strike";
import { easing, OUT_OF_STEP, pokeBody, type Poke } from "./tackle";
import { clamp, smooth, type Vec } from "./vec";

/**
 * A ball that comes back off the keeper, the frame or the wall and is still in play. Everybody
 * near it goes for it, and whoever can be there first is there first: nobody is chosen. If it is
 * the player, there is another shot to take, with the keeper still on the ground.
 */

export type Chaser = "player" | "mate" | "marker";
/** Where each of them is at some time, or null if there is no such man. Times are since the shot. */
export type Whereabouts = (who: Chaser, time: number) => Vec | null;
/** The two who wait for it in front of goal, for a shot with nobody else in it. */
export type Others = Readonly<Record<"mate" | "marker", Vec>>;

export interface Rebound {
  who: Chaser;
  /** Where it is reached, and when. */
  at: Vec;
  time: number;
  /** When they set off, and from where. */
  from: number;
  homes: Readonly<Record<Chaser, Vec | null>>;
  /** Where the keeper has got to by then, still getting up. */
  keeper: number;
  /** How long after that each of them sets off, and how fast. */
  runs: Runs;
}

export type Runs = Readonly<Record<Chaser, { late: number; speed: number }>>;

const SPEED = 5.2;
/** How long it takes to get going. Whoever has just shot has to find his feet first. */
const SLOW_START = 0.22;
export const RUNS: Runs = {
  player: { late: 0.35, speed: SPEED },
  mate: { late: 0, speed: SPEED },
  marker: { late: 0.35, speed: SPEED },
};
/** A ball any higher than this cannot be reached with a foot. */
const KNEE_HIGH = 0.5;
/** How far a leg gets. */
const LEG = 0.7;
/** A ball nobody has reached after this long is somebody else's. */
const PATIENCE = 2.6;

const ran = (since: number, speed: number): number =>
  since <= 0 ? 0 : speed * (since - SLOW_START * (1 - Math.exp(-since / SLOW_START)));

/** Where a keeper is who went for a ball that crossed here, this long after it did. */
function keeperBy({ result, crossing }: Flight, stood: number, since: number, ball: Vec): number {
  if (result === "blocked") return stood;
  const went = stood + clamp((crossing[0] - stood) * 0.8, -2.2, 2.2);
  // On his way back to where he covers most of the goal.
  return went + (clamp(ball[0] * 0.25, -1.6, 1.6) - went) * clamp((since - 0.5) * 0.6, 0, 0.8);
}

/** Any further out than this it is no longer near goal. */
const AT_THE_SIDE = 21;
/** The line of the penalty area. */
const BOX = 16.5;

/** Who gets to it, or null if it is held, goes out, or is too far from everybody. */
export function reboundOf(
  flight: Flight,
  whereabouts: Whereabouts,
  stood = 0,
  runs = RUNS,
): Rebound | null {
  const { result, arrival } = flight;
  if (result === "goal" || result === "off target") return null;
  // They follow a shot in; from outside the box at a penalty they are off as it is struck.
  const outside = (whereabouts("mate", 0)?.[2] ?? 0) > BOX;
  const from = outside ? -0.2 : Math.max(0.1, arrival - 0.3);
  const homeOf = (who: Chaser) => whereabouts(who, from + runs[who].late);
  const homes = { player: homeOf("player"), mate: homeOf("mate"), marker: homeOf("marker") };
  for (let time = arrival + 0.35; time < arrival + PATIENCE; time += 0.02) {
    const at = flight.positionAt(time);
    // Behind the line, or up against the post, there is nothing to play.
    if (at[2] < 1.2 || at[1] > KNEE_HIGH) continue;
    if (Math.hypot(at[0], at[2]) < 1.2 || Math.abs(at[0]) > AT_THE_SIDE) return null;
    const spare = (who: Chaser) => {
      const home = homes[who];
      if (!home) return -Infinity;
      const [x, , z] = home;
      return (
        ran(time - from - runs[who].late, runs[who].speed) + LEG - Math.hypot(at[0] - x, at[2] - z)
      );
    };
    const who = (["player", "mate", "marker"] as const).reduce((best, one) =>
      spare(one) > spare(best) ? one : best,
    );
    if (spare(who) >= 0) {
      const keeper = keeperBy(flight, stood, time - arrival, at);
      return { who, at, time, from, homes, keeper, runs };
    }
  }
  return null;
}

/** How long before the ball is reached they stretch for it. */
export const LAST_LOOK = 0.34;
/** How long the keeper is still getting up. */
const GETTING_UP = 0.1;

/** Hit harder from further out, where a slow one would never beat anybody. */
const hit = ([x, , z]: Vec): number => clamp(1.3 * Math.hypot(x, z), 16, 24);

/** There is no time to place it. */
const HURRIED = 1.2;

/** The second shot, for a player this steady. */
export const secondChance = (
  { at, keeper }: Rebound,
  { unsteady, wall, keeper: level }: Chance,
): Chance => ({
  spot: [at[0], BALL_RADIUS, at[2]],
  unsteady: HURRIED + unsteady,
  speed: hit(at),
  bend: 0,
  keeper: level,
  ...(wall && at[2] > wall.men[0]![2] ? { wall } : { down: { at: keeper, late: GETTING_UP } }),
});

/** What comes of it. The flight is null if it is cleared. */
export interface Second {
  flight: Flight | null;
}

/** A ball that came loose. There is no second yet while it is the player's to take. */
export interface Loose {
  rebound: Rebound;
  second: Second | null;
  /** The player's second shot, if it is his. */
  chance: Chance;
}

/** What the player tried first, and where he aimed when it came back to him. */
export interface Tried<Input> {
  first: Input;
  again?: Aim;
}

/** How likely a team-mate is to put it in from here. */
const scoresFrom = ([, , z]: Vec): number => clamp(0.6 - 0.032 * z, 0.08, 0.5);

/** What a shot leads to when it does not go in and stays in play, or null if it does not. */
export function follow(
  flight: Flight,
  whereabouts: Whereabouts,
  taken: Chance,
  again: Aim | undefined,
  rng: Rng,
  runs?: Runs,
): Loose | null {
  const stood = taken.wall?.keeper ?? taken.down?.at;
  const rebound = reboundOf(flight, whereabouts, stood, runs);
  if (!rebound) return null;
  const { who, at, keeper } = rebound;
  const chance = secondChance(rebound, taken);
  const so = (second: Second | null): Loose => ({ rebound, second, chance });
  if (who === "marker") return so({ flight: null });
  if (who === "player") return so(again ? { flight: takeShot(again, rng, chance) } : null);
  const down = { at: keeper, late: GETTING_UP };
  return so({ flight: mateShot(rng.chance(scoresFrom(at)), () => chance.spot, 17, rng, down) });
}

/** Something the player did, and what comes back of it. */
export interface Followed<Play> {
  play: Play;
  loose: Loose | null;
}

/** Whether it came back to the player, who has yet to shoot. */
export const isPending = (loose: Loose | null): boolean => loose !== null && !loose.second;

/** A shot at a ball that waits. */
export function takeChance(
  { first, again }: Tried<Aim>,
  chance: Chance,
  rng: Rng,
): Followed<Flight> {
  const flight = takeShot(first, rng, chance);
  const striker = placeOfStriker(chance.spot);
  const loose = chance.others
    ? follow(
        flight,
        among(chance.others, (time) => hipsOf(striker, strikePose(time))),
        chance,
        again,
        rng,
      )
    : null;
  return { play: flight, loose };
}

/** The strike is worked out with the ball at the origin, shooting towards +z. */
export const placeOfStriker = ([x, , z]: Vec): Place => ({
  at: [x, 0, z],
  turn: Math.PI + Math.atan2(x, z),
});

/** The player, wherever he is, and the two who stand and wait. */
export const among =
  (others: Others, player: (time: number) => Vec): Whereabouts =>
  (who, time) =>
    who === "player" ? player(time) : others[who];

/** When it is all over, for a ball struck at 0. */
export const settledLoose = ({ rebound, second }: Loose): number =>
  rebound.time + (second?.flight?.arrival ?? 0.5);

/** The ball from when it is reached. */
export function reboundBall(time: number, { at, time: reached }: Rebound, second: Second): Vec {
  const since = time - reached;
  if (second.flight) return second.flight.positionAt(since);
  // Hacked away to the nearest side, and up.
  const side = Math.sign(at[0]) || 1;
  const high = at[1] + 6.5 * since - 4.9 * since * since;
  return [at[0] + side * 7 * since, Math.max(BALL_RADIUS, high), at[2] + 8 * since];
}

/* The people. */

/** Ready for it: knees bent, on his toes. */
const waiting = (lookAt: Vec): Skeleton =>
  buildSkeleton({
    pelvis: [0, 0.86, 0],
    pelvisYaw: 0,
    chestYaw: 0,
    trunk: lean(16, 0, 0),
    feet: [plantedFoot([0.17, 0, 0.05], -8, 0), plantedFoot([-0.17, 0, -0.05], 8, 0)],
    knees: [
      [0.1, 0, 1],
      [-0.1, 0, 1],
    ],
    hands: [
      [-0.32, -0.32, 0.18],
      [0.32, -0.32, 0.18],
    ],
    elbowsOut: 0.5,
    lookAt,
  });

/** Whoever is not first stops this far short, rather than running through the others. */
const SHORT: Record<Chaser, number> = { player: 2, mate: 1.4, marker: 2.4 };

/** One of them, from standing where he was to the ball. Before there is a rebound he waits. */
export function chaserAt(
  who: Chaser,
  time: number,
  home: Vec,
  rebound: Rebound | null,
  ball: Vec,
): { place: Place; pose: Skeleton } {
  const towards = (spot: Vec) => Math.atan2(spot[0] - home[0], spot[2] - home[2]);
  const to = rebound ? rebound.at : ball;
  const go = rebound ? rebound.from + rebound.runs[who].late : Infinity;
  // He watches the ball until he sees where it is going to be.
  const off = towards(to) - towards(ball);
  const sees = rebound ? smooth(time, go - 0.15, go + 0.2) : 0;
  const turn = towards(ball) + Math.atan2(Math.sin(off), Math.cos(off)) * sees;
  const place: Place = { at: [home[0], 0, home[2]], turn };
  const lookAt = fromWorldTo(place, ball);
  if (!rebound) return { place, pose: waiting(lookAt) };

  const far = Math.hypot(to[0] - home[0], to[2] - home[2]);
  const wins = who === rebound.who;
  // The one who gets there does so just as the ball does. The others give it up.
  const { speed: legs } = rebound.runs[who];
  const whole = ran(rebound.time - go, legs);
  const goal = Math.max(0, wins ? far - 0.5 : far - SHORT[who]);
  const pace = wins ? goal / Math.max(0.1, whole) : 1;
  const along = (when: number): Vec => {
    const done = ran(when - go, legs) * pace;
    // Slows down towards the end, however far that is.
    return [0, 0, wins ? done : goal * (1 - Math.exp(-done / Math.max(0.3, goal)))];
  };
  const running = { ...runningAlong(time + OUT_OF_STEP, (t) => along(t - OUT_OF_STEP)), lookAt };
  const standing = waiting(lookAt);
  const started = smooth(time, go - 0.05, go + 0.25);
  if (!wins || goal < 0.2) {
    const stops = wins ? 0 : smooth(time, rebound.time + 0.2, rebound.time + 0.9);
    const there = along(time)[2];
    return {
      place,
      pose: mixed(
        mixed(standing, buildSkeleton(running), started),
        moved(standing, [0, 0, there]),
        stops,
      ),
    };
  }
  const contact = rebound.time;
  const start = Math.max(go, contact - LAST_LOOK);
  const speed = (along(start)[2] - along(start - 0.02)[2]) / 0.02;
  const poke: Poke = {
    start,
    contact,
    before: along,
    speed,
    leaves: Math.min(speed, 2.2),
    ball: fromWorldTo(place, rebound.at),
  };
  // He pulls up once it is gone.
  const after = Math.max(0, time - contact - 0.3);
  const own = time - after + easing(after) * Math.exp(-after);
  return { place, pose: mixed(standing, buildSkeleton(pokeBody(own, poke, lookAt)), started) };
}

/* Where they wait. */

/** Outside the box for a penalty; otherwise in front of goal, the marker closer to it. */
export function othersFor(spot: Vec, penalty: boolean, rng: Rng): Others {
  const side = rng.chance(0.5) ? 1 : -1;
  if (penalty) {
    const z = 17 + rng.next();
    return {
      mate: [side * (3 + 3 * rng.next()), 0, z],
      marker: [-side * (3 + 3 * rng.next()), 0, 17 + rng.next()],
    };
  }
  const out = clamp(spot[2] - 5 - 3 * rng.next(), 5.5, 11);
  // To the side the shot is not taken from, so that nobody stands in the way.
  const away = (Math.abs(spot[0]) > 1.5 ? -Math.sign(spot[0]) : side) * (3.2 + 2.4 * rng.next());
  const goalside = 1.5 + rng.next();
  return {
    mate: [away, 0, out],
    marker: [away * (0.75 + 0.4 * rng.next()), 0, out - goalside],
  };
}
