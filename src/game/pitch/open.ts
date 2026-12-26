import type { Risk } from "../dice";
import type { Rng } from "../rng";
import { takeShot, type Aim, type Chance } from "./aim";
import { fly, type Flight } from "./ball";
import type { Skeleton } from "./body";
import { WIND_UP, type Kick } from "./kick";
import { atFeet, carried, kickAt, runnerPose, shifted, spotOf, type Line } from "./runners";
import { BALL_RADIUS } from "./strike";
import { clamp, mix, smooth, type Vec } from "./vec";

/**
 * Open play with the ball at the player's feet: people run, lanes open and close, and the
 * player picks what to do and when. Nothing is looked up in a table: a pass is cut out
 * because a defender really is in its way, and offside because the runner really is behind
 * the last one. `generate.ts` makes these plays up.
 */

export type Act =
  /** To a team-mate, who keeps the ball or, with `finish`, shoots. */
  | { kind: "pass"; to: string; lofted: boolean; finish: boolean }
  | { kind: "shoot" }
  /** Past the defender who closes the player down, and then a shot if the goal is near. */
  | { kind: "carry"; shoot: boolean };

export interface Runner {
  line: Line;
  ours: boolean;
}

export interface OpenPlay {
  /** Everybody but the keeper. `player` has the ball and `closer` is coming for it. */
  runners: Readonly<Record<string, Runner>>;
  acts: Readonly<Record<Risk, Act>>;
  /** The side of the player on which the defender arrives: 1 is the right. */
  pressed: 1 | -1;
  /** The defender gets to the ball. */
  tackled: number;
  /** After this there is no time to get the ball away. */
  lastChoice: number;
}

export interface Decision {
  choice: Risk;
  /** For a shot. */
  aim: Aim;
  at: number;
}

/** What this player can do. */
export interface Skill {
  /** For the shot: 1 is average, less is better. */
  unsteady: number;
  /** How near a defender has to be to a pass to get to it. A better pass is harder to reach. */
  reach: number;
  /** How many seconds are good enough to go past a defender. */
  window: number;
  /** How likely a team-mate is to score from each kind of pass. */
  finish: Readonly<Record<Risk, number>>;
}

export type Ending =
  "goal" | "missed" | "kept" | "past" | "assist" | "mate saved" | "cut out" | "offside" | "tackled";

interface Pass {
  to: string;
  lofted: boolean;
  from: Vec;
  /** Where it would be met. */
  at: Vec;
  leaves: number;
  arrives: number;
  /** A defender gets to it first. */
  cut: { by: string; time: number } | null;
}

export interface Attack {
  choice: Risk | null;
  ending: Ending;
  /** The player's kick, or null if there was none. */
  kick: Kick | null;
  pass: Pass | null;
  /** Going past the defender: when it begins, and how far to the side. */
  carry: { from: number; aside: number } | null;
  /** The shot, whoever takes it, and when it is struck. */
  shot: { flight: Flight; struck: number; by: string; kick: Kick } | null;
  /** When there is nothing left to find out. */
  settled: number;
}

const lineOf = (play: OpenPlay, name: string): Line => play.runners[name]!.line;

/* Passing. */

const GROUND = { speed: 12.5, least: 0.5 };
const LOFTED = { speed: 13, least: 0.85 };

/** A rolling ball slows down a little on the way. */
const rolled = (part: number) => part * (1.25 - 0.25 * part);

/** Where a pass is at some time. */
function passed({ from, at, leaves, arrives, lofted }: Omit<Pass, "cut">, time: number): Vec {
  const part = clamp((time - leaves) / (arrives - leaves), 0, 1);
  const [x, , z] = mix(from, at, lofted ? part : rolled(part));
  const rise = lofted ? (0.8 + 0.13 * Math.hypot(at[0] - from[0], at[2] - from[2])) * 4 : 0;
  return [x, BALL_RADIUS + rise * part * (1 - part), z];
}

/** Over anybody's boot, and low enough for a head or a chest to stop. */
const HEAD_HEIGHT = 2;
/** Nobody reacts to a pass sooner than this. */
const REACT = 0.12;

/** The nearest an opponent gets to a pass played at `time`, and who and when it is. */
function nearest(
  play: OpenPlay,
  pass: Omit<Pass, "cut">,
): { by: string; time: number; off: number } {
  let best = { by: "", time: Infinity, off: Infinity };
  const steps = 14;
  for (const [name, { line, ours }] of Object.entries(play.runners)) {
    if (ours) continue;
    for (let i = 0; i <= steps; i++) {
      const time = pass.leaves + REACT + ((pass.arrives - pass.leaves - REACT) * i) / steps;
      const ball = passed(pass, time);
      if (ball[1] > HEAD_HEIGHT) continue;
      const [x, , z] = spotOf(line, time);
      const off = Math.hypot(ball[0] - x, ball[2] - z);
      if (off < best.off) best = { by: name, time, off };
    }
  }
  return best;
}

function passTo(play: OpenPlay, act: Act & { kind: "pass" }, leaves: number) {
  const line = lineOf(play, act.to);
  const { speed, least } = act.lofted ? LOFTED : GROUND;
  let arrives = leaves + least;
  let at = carried(line, arrives);
  let struck = kickAt(lineOf(play, "player"), leaves, !act.lofted, at);
  // They run on while the ball is on its way, so it takes more than one go.
  for (let go = 0; go < 3; go++) {
    const far = Math.hypot(at[0] - struck.from[0], at[2] - struck.from[2]);
    arrives = leaves + Math.max(least, far / speed);
    at = carried(line, arrives);
    struck = kickAt(lineOf(play, "player"), leaves, !act.lofted, at);
  }
  const { to, lofted } = act;
  return { kick: struck.kick, pass: { to, lofted, from: struck.from, at, leaves, arrives } };
}

/** A foot or a shoulder ahead is given the benefit of the doubt. */
const LEVEL = 0.35;

/** Whether a team-mate would be offside for a ball struck at `time`, as in the laws. */
export function isOffside(play: OpenPlay, to: string, time: number): boolean {
  const z = spotOf(lineOf(play, to), time)[2];
  const last = Math.min(
    ...Object.values(play.runners)
      .filter(({ ours }) => !ours)
      .map(({ line }) => spotOf(line, time)[2]),
  );
  const ball = carried(lineOf(play, "player"), time)[2];
  // The keeper is one of the two opponents there have to be.
  return z < Math.min(last, ball) - LEVEL;
}

/* Going past someone. */

/** The best moment to go is this long before the defender arrives. */
const BEST = 0.62;
const SWERVE = 0.5;
const ASIDE = 1.9;

/** How good going past the defender now would be: 1 gets by. */
function carryTiming(play: OpenPlay, time: number, window: number): number {
  const off = Math.abs(time - (play.tackled - BEST));
  return off <= window / 2 ? 1 : clamp(1 - (off - window / 2) / 1.4, 0, 0.99);
}

/** The first moment that is too late to go past him. */
const lastFor = (play: OpenPlay, act: Act, skill: Skill): number =>
  act.kind === "carry" ? play.tackled - BEST + skill.window / 2 : play.lastChoice;

/** How good each choice would be now: 1 comes off. A shot is always up to the aim. */
export function timing(play: OpenPlay, choice: Risk, time: number, skill: Skill): number {
  const act = play.acts[choice];
  if (act.kind === "carry") return carryTiming(play, time, skill.window);
  if (time > play.lastChoice) return 0;
  if (act.kind === "shoot") return 1;
  const leaves = time + WIND_UP;
  if (isOffside(play, act.to, leaves)) return 0;
  const { off } = nearest(play, passTo(play, act, leaves).pass);
  return off >= skill.reach ? 1 : clamp(off / skill.reach, 0, 0.99);
}

/** The longest spell in which a choice comes off, from the first moment one can choose. */
export function spell(play: OpenPlay, choice: Risk, skill: Skill): { from: number; to: number } {
  const step = 0.05;
  let best = { from: 0, to: 0 };
  let from: number | null = null;
  const end = lastFor(play, play.acts[choice], skill) + step;
  for (let time = 0.2; time <= end + step; time += step) {
    const good = time <= end && timing(play, choice, time, skill) === 1;
    if (good) from ??= time;
    else {
      if (from !== null && time - step - from > best.to - best.from)
        best = { from, to: time - step };
      from = null;
    }
  }
  return best;
}

/** Where to look for a choice: the free player, the space behind, or the ground to run into. */
export function targetOf(play: OpenPlay, choice: Risk, time: number): Vec | null {
  const act = play.acts[choice];
  if (act.kind === "shoot") return null;
  if (act.kind === "pass") return passTo(play, act, time + WIND_UP).pass.at;
  const [x, , z] = spotOf(lineOf(play, "player"), time + 0.7);
  return [x - play.pressed * ASIDE, 0, z];
}

/** The last moment to choose anything. */
export const lastCall = (play: OpenPlay, skill: Skill): number =>
  Math.max(...Object.values(play.acts).map((act) => lastFor(play, act, skill)));

/* What comes of it. */

/** A shot from here: easier from near, harder with a defender close. */
function chanceFrom(from: Vec, unsteady: number, pressed: number): Chance {
  return {
    spot: from,
    unsteady: unsteady * clamp(from[2] / 18, 0.5, 1.5) ** 2 * (1 + 0.2 * pressed),
  };
}

/** The shot from wherever the ball will be. */
export function shotFrom(play: OpenPlay, time: number, unsteady: number): Chance {
  const { from } = kickAt(lineOf(play, "player"), time + WIND_UP, false, [0, 0, 0]);
  return chanceFrom(from, unsteady, smooth(time, play.lastChoice - 0.7, play.lastChoice + 0.3));
}

/** Straight after going past someone there is no time to set oneself. */
const OFF_BALANCE = 4;
const STRETCHED = 18;

/** From getting the ball to shooting. */
export const SETTLES = 0.85;

function finishing(line: Line, by: string, struck: number, scores: boolean, rng: Rng) {
  const side = spotOf(line, struck)[0] > 0 ? -1 : 1;
  const target = scores
    ? { x: side * (2.95 + 0.25 * rng.next()), y: 0.3 + 0.3 * rng.next() }
    : { x: side * (0.3 + 0.6 * rng.next()), y: 0.6 };
  const { kick, from } = kickAt(line, struck, false, [target.x, 0, 0]);
  return { flight: fly({ from, target, speed: 21, bend: 0 }, !scores), struck, by, kick };
}

/** What comes of it. The decision is null if the player held on for too long. */
export function decideOpen(
  play: OpenPlay,
  decision: Decision | null,
  skill: Skill,
  rng: Rng,
): Attack {
  const luck = rng.next();
  const none = { choice: null, kick: null, pass: null, carry: null, shot: null };
  const act = decision && play.acts[decision.choice];
  if (!act || decision.at > lastFor(play, act, skill)) {
    return { ...none, ending: "tackled", settled: play.tackled + 0.25 };
  }
  const { choice, aim, at } = decision;
  const base = { ...none, choice };

  if (act.kind === "shoot") {
    const struck = at + WIND_UP;
    const chance = shotFrom(play, at, skill.unsteady);
    const { kick, from } = kickAt(lineOf(play, "player"), struck, false, [aim.x, 0, 0]);
    const flight = takeShot(aim, rng, { ...chance, spot: from });
    const ending = flight.result === "goal" ? "goal" : "missed";
    const shot = { flight, struck, by: "player", kick };
    return { ...base, ending, kick, shot, settled: struck + flight.arrival };
  }

  if (act.kind === "carry") {
    if (carryTiming(play, at, skill.window) < 1) {
      return { ...base, ending: "tackled", settled: play.tackled + 0.25 };
    }
    const carry = { from: at, aside: -play.pressed * ASIDE };
    if (!act.shoot) return { ...base, carry, ending: "past", settled: play.tackled + 0.7 };
    const struck = play.tackled + 0.95;
    const line = besides(play, carry);
    const { kick, from } = kickAt(line, struck, false, [aim.x, 0, 0]);
    const flight = takeShot(aim, rng, {
      ...chanceFrom(from, skill.unsteady * OFF_BALANCE, 0),
      speed: STRETCHED,
    });
    const ending = flight.result === "goal" ? "goal" : "missed";
    const shot = { flight, struck, by: "player", kick };
    return { ...base, carry, ending, kick, shot, settled: struck + flight.arrival };
  }

  const leaves = at + WIND_UP;
  const { kick, pass } = passTo(play, act, leaves);
  const offside = isOffside(play, act.to, leaves);
  const { by, time, off } = nearest(play, pass);
  const cut = !offside && off < skill.reach ? { by, time } : null;
  const made = { ...base, kick, pass: { ...pass, cut } };
  if (cut) return { ...made, ending: "cut out", settled: cut.time + 0.2 };
  if (offside) return { ...made, ending: "offside", settled: pass.arrives };
  if (!act.finish) return { ...made, ending: "kept", settled: pass.arrives + 0.3 };
  const scores = luck < skill.finish[choice];
  const shot = finishing(lineOf(play, act.to), act.to, pass.arrives + SETTLES, scores, rng);
  const ending = scores ? "assist" : "mate saved";
  return { ...made, shot, ending, settled: shot.struck + shot.flight.arrival };
}

/* What it looks like. */

/** The player's line once past the defender. */
const besides = (play: OpenPlay, { aside }: { aside: number }): Line =>
  shifted(lineOf(play, "player"), [aside, 0, 0]);

const swerved = ({ from }: { from: number }, time: number) => smooth(time, from, from + SWERVE);

/** How someone runs now, and how they stand, in their own coordinates. */
export function runnerAt(
  play: OpenPlay,
  name: string,
  time: number,
  attack: Attack | null,
): { line: Line; pose: Skeleton } {
  const straight = lineOf(play, name);
  const carry = attack?.carry ?? null;
  if (name !== "player") {
    // The one who went for the ball and missed it is out of it for a while.
    const settled = name === "closer" && carry ? play.tackled : attack?.settled;
    const kick = attack?.shot?.by === name ? attack.shot.kick : null;
    return { line: straight, pose: runnerPose(straight, time, kick, settled) };
  }
  const line = carry ? shifted(straight, [carry.aside * swerved(carry, time), 0, 0]) : straight;
  return { line, pose: runnerPose(line, time, attack?.kick ?? null, attack?.settled) };
}

const POKED = 0.14;

export function openBall(play: OpenPlay, time: number, attack: Attack | null): Vec {
  const player = lineOf(play, "player");
  if (!attack) return atFeet(player, time, null);
  const { kick, pass, carry, shot, settled } = attack;
  if (attack.ending === "tackled") {
    const won = smooth(time, play.tackled - POKED, play.tackled);
    if (won === 0) return atFeet(player, time, null);
    return mix(atFeet(player, time, null), carried(lineOf(play, "closer"), time, settled), won);
  }
  if (shot && time > shot.struck) return shot.flight.positionAt(time - shot.struck);
  if (carry) {
    const line = runnerAt(play, "player", time, attack).line;
    return shot ? atFeet(line, time, kick) : carried(line, time, settled);
  }
  if (!pass || time <= pass.leaves) return atFeet(player, time, kick);
  if (pass.cut && time > pass.cut.time) {
    const taken = smooth(time, pass.cut.time, pass.cut.time + 0.25);
    const by = lineOf(play, pass.cut.by);
    const at = passed(pass, pass.cut.time);
    const own = carried(by, time, settled);
    return mix(at, own, taken);
  }
  if (time < pass.arrives) return passed(pass, time);
  const to = lineOf(play, pass.to);
  return shot ? atFeet(to, time, shot.kick) : carried(to, time, settled);
}
