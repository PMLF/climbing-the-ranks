import type { Rng } from "../rng";
import { takeShot, type Aim, type Chance } from "./aim";
import { fly, type Flight } from "./ball";
import { buildSkeleton, type Skeleton } from "./body";
import { runningBody, SPEED } from "./jog";
import type { Break, Name } from "./break";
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

/** Where a player's own coordinates start, and how far they are turned about the vertical. */
export function placeOf(on: Break, name: Name): { at: Vec; turn: number } {
  const { x, z, heading, phase, stretch } = on.lines[name];
  const done = phase * SPEED * stretch;
  const way = radians(heading);
  return {
    at: [x - Math.sin(way) * done, 0, z + Math.cos(way) * done],
    turn: Math.PI - way,
  };
}

function toWorld(on: Break, name: Name, [x, y, z]: Vec): Vec {
  const { at, turn } = placeOf(on, name);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [at[0] + x * cos + z * sin, y, at[2] - x * sin + z * cos];
}

/** How far through their run someone is. They ease off once it is settled. */
function clockOf(on: Break, name: Name, settled = Infinity): (time: number) => number {
  const { rate, phase } = on.lines[name];
  return (time) => {
    const over = Math.max(0, time - settled);
    return phase + rate * (time - over + (1 - Math.exp(-over)));
  };
}

/** Where someone's hips are, on the grass. */
export function spotOf(on: Break, name: Name, time: number, attack: Attack | null = null): Vec {
  const far = clockOf(on, name, attack?.settled)(time) * SPEED * on.lines[name].stretch;
  return toWorld(on, name, [0, 0, far]);
}

/** The ball in front of someone running with it. */
function carried(on: Break, name: Name, time: number, settled = Infinity): Vec {
  const clock = clockOf(on, name, settled)(time);
  const [x, y, ahead] = dribbled(clock);
  return toWorld(on, name, [x, y, ahead - clock * SPEED * (1 - on.lines[name].stretch)]);
}

/** The body only turns so far: a squarer pass comes off an open foot. */
const OPEN = 42;

/** Kicking the ball at `time` towards a point, and where it is struck. */
function kickAt(
  on: Break,
  name: Name,
  time: number,
  inside: boolean,
  target: Vec,
): { kick: Kick; from: Vec } {
  const { heading } = on.lines[name];
  let kick: Kick = { time, yaw: 0, inside };
  let from = toWorld(on, name, struckAt(clockOf(on, name), kick));
  // Turning moves the ball a little, so it takes more than one go.
  for (let go = 0; go < 3; go++) {
    const way = Math.atan2(target[0] - from[0], from[2] - target[2]) * (180 / Math.PI);
    kick = { time, yaw: clamp(way - heading, -OPEN, OPEN), inside };
    from = toWorld(on, name, struckAt(clockOf(on, name), kick));
  }
  return { kick, from };
}

const TRAVEL = { mate: 0.65, runner: 0.9, last: 0.7 } as const;
/** From getting the ball to shooting. */
const SETTLES = 0.85;

/** Where the runner would get a ball in behind that is asked for now. */
export const inBehind = (on: Break, time: number): Vec =>
  carried(on, "runner", time + WIND_UP + TRAVEL.runner);

/** Too late for a ball in behind that is asked for now. */
export const isOffside = (on: Break, time: number): boolean => time + WIND_UP > on.level;

/** How good a ball in behind now would be: 1 gets there. */
export function throughTiming(on: Break, time: number, window: number): number {
  if (isOffside(on, time)) return 0;
  const early = on.level - window - (time + WIND_UP);
  return early <= 0 ? 1 : clamp(1 - early / 1.6, 0, 0.99);
}

/** How far the defender has been drawn away from the free player, from 0 to 1. */
export const drawn = (on: Break, time: number): number =>
  smooth(time + WIND_UP, 0.8, on.lastChoice + WIND_UP);

/** The shot from wherever the ball will be: easier from near, harder with a defender close. */
export function shotFrom(on: Break, time: number, unsteady: number): Chance {
  const { from } = kickAt(on, "player", time + WIND_UP, false, [0, 0, 0]);
  const pressed = smooth(time, on.lastChoice - 0.7, on.lastChoice + 0.3);
  return { spot: from, unsteady: unsteady * (from[2] / 18) ** 2 * (1 + 0.2 * pressed) };
}

function finishing(on: Break, by: Name, struck: number, scores: boolean, rng: Rng) {
  const side = by === "runner" ? -on.side : on.side;
  const target = scores
    ? { x: side * (2.95 + 0.25 * rng.next()), y: 0.3 + 0.3 * rng.next() }
    : { x: side * (0.3 + 0.6 * rng.next()), y: 0.6 };
  const { kick, from } = kickAt(on, by, struck, false, [target.x, 0, 0]);
  const flight = fly({ from, target, speed: 21, bend: 0 }, !scores);
  return { flight, struck, by, kick };
}

/** What comes of it. The decision is null if the player held on for too long. */
export function decideAttack(on: Break, decision: Decision | null, skill: Skill, rng: Rng): Attack {
  const [luck, choice] = [rng.next(), decision?.choice ?? null];
  if (!decision || decision.at > on.lastChoice) {
    const none = { choice: null, kick: null, pass: null, shot: null };
    return { ...none, ending: "tackled", settled: on.tackled + 0.25 };
  }
  const struck = decision.at + WIND_UP;
  if (choice === "shoot") {
    const { x } = decision.aim;
    const chance = shotFrom(on, decision.at, skill.unsteady);
    const { kick, from } = kickAt(on, "player", struck, false, [x, 0, 0]);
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

  const offside = choice === "through" && isOffside(on, decision.at);
  const cut = choice === "through" && !offside && throughTiming(on, decision.at, skill.window) < 1;
  const to = choice === "pass" ? "mate" : cut ? "last" : "runner";
  const arrives = struck + TRAVEL[to];
  const at = carried(on, to, arrives);
  const { kick, from } = kickAt(on, "player", struck, true, at);
  const pass = { to, arrives, from, at } as const;
  const base = { choice, kick, pass, shot: null };
  if (cut) return { ...base, ending: "cut out", settled: arrives };
  if (offside) return { ...base, ending: "offside", settled: arrives };
  const scores = luck < (choice === "pass" ? skill.support * drawn(on, decision.at) : skill.finish);
  if (choice === "pass" && !scores) return { ...base, ending: "kept", settled: arrives + 0.2 };
  const shot = finishing(on, to, arrives + SETTLES, scores, rng);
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
export function poseOf(on: Break, name: Name, time: number, attack: Attack | null): Skeleton {
  const clock = clockOf(on, name, attack?.settled);
  const kick = kickOf(name, attack);
  if (kick) return buildSkeleton(kickerBody(time, clock, kick));
  return buildSkeleton(runningBody(clock(time), [0, 0, 0], on.lines[name].stretch));
}

/** A rolling ball slows down a little on the way. */
const rolled = (part: number) => part * (1.25 - 0.25 * part);
const POKED = 0.14;

export function attackBall(on: Break, time: number, attack: Attack | null): Vec {
  const player = (kick: Kick | null) =>
    toWorld(on, "player", ballAtFeet(time, clockOf(on, "player"), kick));
  if (!attack) return player(null);
  const { kick, pass, shot, settled } = attack;
  if (!kick) {
    if (time <= on.tackled - POKED) return player(null);
    const won = smooth(time, on.tackled - POKED, on.tackled);
    return mix(player(null), carried(on, "closer", time, settled), won);
  }
  if (time <= kick.time) return player(kick);
  if (shot && time > shot.struck) return shot.flight.positionAt(time - shot.struck);
  if (!pass) return player(kick);
  if (time < pass.arrives) {
    const part = rolled((time - kick.time) / (pass.arrives - kick.time));
    return mix(pass.from, [pass.at[0], BALL_RADIUS, pass.at[2]], part);
  }
  if (!shot) return carried(on, pass.to, time, settled);
  return toWorld(on, pass.to, ballAtFeet(time, clockOf(on, pass.to), shot.kick));
}
