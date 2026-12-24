import type { Rng } from "../rng";
import { takeShot, type Aim, type Chance } from "./aim";
import { fly, type Flight } from "./ball";
import { buildSkeleton, type Skeleton } from "./body";
import { runningBody, SPEED } from "./jog";
import { ballAtFeet, dribbled, kickerBody, struckAt, WIND_UP, type Kick } from "./kick";
import { BALL_RADIUS } from "./strike";
import { clamp, mix, radians, smooth, type Vec } from "./vec";

/**
 * Running at the defence with the ball and choosing on the way: a pass to the player who is
 * free, a shot, or a ball in behind for one who is breaking through. World coordinates, like
 * a shot: the goal line is z = 0 and the attack comes from +z. Time 0 is early in the run.
 */

export const CHOICES = ["pass", "shoot", "through"] as const;
export type Choice = (typeof CHOICES)[number];

/** The defender gets to the ball. */
export const TACKLED = 2.9;
/** After this there is no time to get the pass or the shot away. */
export const LAST_CHOICE = TACKLED - WIND_UP - 0.33;
/** The runner gets past the last defender: a pass struck later is offside. */
export const LEVEL = 2.1;

export interface Decision {
  choice: Choice;
  /** For a shot. */
  aim: Aim;
  at: number;
}

/** What this player can do. */
export interface Skill {
  /** For the shot: 1 is average, less is better. */
  unsteady: number;
  /** How many seconds are good enough for the ball in behind. */
  window: number;
  /** How likely the runner is to score from it. */
  finish: number;
  /** How likely the free player is to score, once the defender has been drawn in. */
  support: number;
}

export type Ending =
  "goal" | "missed" | "kept" | "assist" | "mate saved" | "cut out" | "offside" | "tackled";

export interface Attack {
  choice: Choice | null;
  ending: Ending;
  /** The player's kick, or null if the defender got there first. */
  kick: Kick | null;
  /** The pass: who ends up with it, from when and where. */
  pass: { to: Name; arrives: number; from: Vec; at: Vec } | null;
  /** The shot, whoever takes it, and when it is struck. */
  shot: { flight: Flight; struck: number; by: Name; kick: Kick } | null;
  /** When there is nothing left to find out. */
  settled: number;
}

/* Everyone runs in a straight line. */

export type Name = "player" | "mate" | "runner" | "closer" | "last";

interface Line {
  /** Where they are at time 0. */
  x: number;
  z: number;
  /** Which way they run, in degrees to the right of straight at the goal. */
  heading: number;
  rate: number;
  /** So that nobody runs in step. */
  phase: number;
  /** The length of their strides, against a full run. */
  stretch: number;
}

const RUNNER = { rate: 1.25, z: 27.4 };
const LAST_SPEED = SPEED * 0.8;
const PLAYER_Z = 29;
/** Where the defender's run crosses the player's. */
const MEETS = PLAYER_Z - SPEED * TACKLED - 1.4;

const LINES: Readonly<Record<Name, Line>> = {
  player: { x: 0, z: PLAYER_Z, heading: 0, rate: 1, phase: 0, stretch: 1 },
  mate: { x: -4.7, z: 25.6, heading: 0, rate: 1, phase: 0.2, stretch: 1 },
  runner: { x: 7.5, z: RUNNER.z, heading: -7, rate: RUNNER.rate, phase: 0.43, stretch: 1 },
  closer: {
    x: -4.4,
    z: MEETS - SPEED * 0.8 * TACKLED * Math.cos(radians(21)),
    heading: 159,
    rate: 1,
    phase: 0.1,
    stretch: 0.8,
  },
  last: {
    x: 1.9,
    z: RUNNER.z - (SPEED * RUNNER.rate * Math.cos(radians(7)) - LAST_SPEED) * LEVEL,
    heading: 0,
    rate: 1,
    phase: 0.55,
    stretch: 0.8,
  },
};
export const NAMES = Object.keys(LINES) as Name[];

/** Where a player's own coordinates start, and how far they are turned about the vertical. */
export function placeOf(name: Name): { at: Vec; turn: number } {
  const { x, z, heading, phase, stretch } = LINES[name];
  const done = phase * SPEED * stretch;
  const way = radians(heading);
  return {
    at: [x - Math.sin(way) * done, 0, z + Math.cos(way) * done],
    turn: Math.PI - way,
  };
}

function toWorld(name: Name, [x, y, z]: Vec): Vec {
  const { at, turn } = placeOf(name);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [at[0] + x * cos + z * sin, y, at[2] - x * sin + z * cos];
}

/** How far through their run someone is. They ease off once it is settled. */
function clockOf(name: Name, settled = Infinity): (time: number) => number {
  const { rate, phase } = LINES[name];
  return (time) => {
    const over = Math.max(0, time - settled);
    return phase + rate * (time - over + (1 - Math.exp(-over)));
  };
}

/** Where someone's hips are, on the grass. */
export function spotOf(name: Name, time: number, attack: Attack | null = null): Vec {
  const far = clockOf(name, attack?.settled)(time) * SPEED * LINES[name].stretch;
  return toWorld(name, [0, 0, far]);
}

/** The ball in front of someone running with it. */
function carried(name: Name, time: number, settled = Infinity): Vec {
  const clock = clockOf(name, settled)(time);
  const [x, y, ahead] = dribbled(clock);
  return toWorld(name, [x, y, ahead - clock * SPEED * (1 - LINES[name].stretch)]);
}

/** The body only turns so far: a squarer pass comes off an open foot. */
const OPEN = 42;

/** Kicking the ball at `time` towards a point, and where it is struck. */
function kickAt(name: Name, time: number, inside: boolean, target: Vec): { kick: Kick; from: Vec } {
  const { heading } = LINES[name];
  let kick: Kick = { time, yaw: 0, inside };
  let from = toWorld(name, struckAt(clockOf(name), kick));
  // Turning moves the ball a little, so it takes more than one go.
  for (let go = 0; go < 3; go++) {
    const way = Math.atan2(target[0] - from[0], from[2] - target[2]) * (180 / Math.PI);
    kick = { time, yaw: clamp(way - heading, -OPEN, OPEN), inside };
    from = toWorld(name, struckAt(clockOf(name), kick));
  }
  return { kick, from };
}

const TRAVEL = { mate: 0.65, runner: 0.9, last: 0.7 } as const;
/** From getting the ball to shooting. */
const SETTLES = 0.85;

/** Where the runner would get a ball in behind that is asked for now. */
export const inBehind = (time: number): Vec => carried("runner", time + WIND_UP + TRAVEL.runner);

/** Too late for a ball in behind that is asked for now. */
export const isOffside = (time: number): boolean => time + WIND_UP > LEVEL;

/** How good a ball in behind now would be: 1 gets there. */
export function throughTiming(time: number, window: number): number {
  if (isOffside(time)) return 0;
  const early = LEVEL - window - (time + WIND_UP);
  return early <= 0 ? 1 : clamp(1 - early / 1.6, 0, 0.99);
}

/** How far the defender has been drawn away from the free player, from 0 to 1. */
export const drawn = (time: number): number => smooth(time + WIND_UP, 0.8, LAST_CHOICE + WIND_UP);

/** The shot from wherever the ball will be: easier from near, harder with a defender close. */
export function shotFrom(time: number, unsteady: number): Chance {
  const { from } = kickAt("player", time + WIND_UP, false, [0, 0, 0]);
  const pressed = smooth(time, LAST_CHOICE - 0.7, LAST_CHOICE + 0.3);
  return { spot: from, unsteady: unsteady * (from[2] / 18) ** 2 * (1 + 0.2 * pressed) };
}

function finishing(by: Name, struck: number, scores: boolean, rng: Rng) {
  const side = by === "runner" ? -1 : 1;
  const target = scores
    ? { x: side * (2.95 + 0.25 * rng.next()), y: 0.3 + 0.3 * rng.next() }
    : { x: side * (0.3 + 0.6 * rng.next()), y: 0.6 };
  const { kick, from } = kickAt(by, struck, false, [target.x, 0, 0]);
  const flight = fly({ from, target, speed: 21, bend: 0 }, !scores);
  return { flight, struck, by, kick };
}

/** What comes of it. The decision is null if the player held on for too long. */
export function decideAttack(decision: Decision | null, skill: Skill, rng: Rng): Attack {
  const [luck, choice] = [rng.next(), decision?.choice ?? null];
  if (!decision || decision.at > LAST_CHOICE) {
    const none = { choice: null, kick: null, pass: null, shot: null };
    return { ...none, ending: "tackled", settled: TACKLED + 0.25 };
  }
  const struck = decision.at + WIND_UP;
  if (choice === "shoot") {
    const { x } = decision.aim;
    const chance = shotFrom(decision.at, skill.unsteady);
    const { kick, from } = kickAt("player", struck, false, [x, 0, 0]);
    const flight = takeShot(decision.aim, rng, { ...chance, spot: from });
    return {
      choice,
      ending: flight.result === "goal" ? "goal" : "missed",
      kick,
      pass: null,
      shot: { flight, struck, by: "player", kick },
      settled: struck + flight.arrival,
    };
  }

  const offside = choice === "through" && isOffside(decision.at);
  const cut = choice === "through" && !offside && throughTiming(decision.at, skill.window) < 1;
  const to = choice === "pass" ? "mate" : cut ? "last" : "runner";
  const arrives = struck + TRAVEL[to];
  const at = carried(to, arrives);
  const { kick, from } = kickAt("player", struck, true, at);
  const pass = { to, arrives, from, at } as const;
  const base = { choice, kick, pass, shot: null };
  if (cut) return { ...base, ending: "cut out", settled: arrives };
  if (offside) return { ...base, ending: "offside", settled: arrives };
  const scores = luck < (choice === "pass" ? skill.support * drawn(decision.at) : skill.finish);
  if (choice === "pass" && !scores) return { ...base, ending: "kept", settled: arrives + 0.2 };
  const shot = finishing(to, arrives + SETTLES, scores, rng);
  return {
    ...base,
    shot,
    ending: scores ? "assist" : "mate saved",
    settled: shot.struck + shot.flight.arrival,
  };
}

/* What it looks like. */

/** The kick someone makes, if any. */
function kickOf(name: Name, attack: Attack | null): Kick | null {
  if (name === "player") return attack?.kick ?? null;
  return attack?.shot?.by === name ? attack.shot.kick : null;
}

/** In a player's own coordinates: see `placeOf`. */
export function poseOf(name: Name, time: number, attack: Attack | null): Skeleton {
  const clock = clockOf(name, attack?.settled);
  const kick = kickOf(name, attack);
  if (kick) return buildSkeleton(kickerBody(time, clock, kick));
  return buildSkeleton(runningBody(clock(time), [0, 0, 0], LINES[name].stretch));
}

/** A rolling ball slows down a little on the way. */
const rolled = (part: number) => part * (1.25 - 0.25 * part);
const POKED = 0.14;

export function attackBall(time: number, attack: Attack | null): Vec {
  const player = (kick: Kick | null) =>
    toWorld("player", ballAtFeet(time, clockOf("player"), kick));
  if (!attack) return player(null);
  const { kick, pass, shot, settled } = attack;
  if (!kick) {
    if (time <= TACKLED - POKED) return player(null);
    const won = smooth(time, TACKLED - POKED, TACKLED);
    return mix(player(null), carried("closer", time, settled), won);
  }
  if (time <= kick.time) return player(kick);
  if (shot && time > shot.struck) return shot.flight.positionAt(time - shot.struck);
  if (!pass) return player(kick);
  if (time < pass.arrives) {
    const part = rolled((time - kick.time) / (pass.arrives - kick.time));
    return mix(pass.from, [pass.at[0], BALL_RADIUS, pass.at[2]], part);
  }
  if (!shot) return carried(pass.to, time, settled);
  return toWorld(pass.to, ballAtFeet(time, clockOf(pass.to), shot.kick));
}
