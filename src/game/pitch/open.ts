import type { Risk } from "../dice";
import type { Rng } from "../rng";
import { riskOf, shotAt, takeShot, type Aim, type Chance } from "./aim";
import { fly, GOAL, heightAfterBounce, type Flight } from "./ball";
import { buildSkeleton, lean, plantedFoot, type Skeleton } from "./body";
import { WIND_UP, type Kick } from "./kick";
import { mateShot, suited } from "./mate";
import { hipsOf, mixed } from "./posed";
import { follow, type Followed, type Tried, type Whereabouts } from "./rebound";
import {
  atFeet,
  carried,
  kickAt,
  placeOf,
  runnerPose,
  shifted,
  spotOf,
  type Line,
} from "./runners";
import { GOLDEN, strayed, type Spot } from "./spot";
import { widened, type Swing } from "./steady";
import { BALL_RADIUS } from "./strike";
import { clamp, distance, mix, smooth, type Vec } from "./vec";

/**
 * Open play with the ball at the player's feet: people run, and then it all stops for the
 * player to look up. They point at the goal, at a team-mate or at the grass, and it goes on
 * from there. Nothing is looked up in a table: a pass is cut out because a defender really is
 * in its way, and offside because the runner really is behind the last one. `generate.ts`
 * makes these plays up.
 */

export type Act =
  /** To a team-mate, who keeps the ball or, with `finish`, shoots. */
  | { kind: "pass"; to: string; finish: boolean }
  | { kind: "shoot" }
  /** Past the defender who closes the player down, and then a shot if the goal is near. */
  | { kind: "carry" };

export interface Runner {
  line: Line;
  ours: boolean;
}

export interface OpenPlay {
  /** Everybody but the keeper. `player` has the ball and `closer` is coming for it. */
  runners: Readonly<Record<string, Runner>>;
  /** What the play was made for. The player may do something else. */
  acts: Readonly<Record<Risk, Act>>;
  /** The side of the player on which the defender arrives: 1 is the right. */
  pressed: 1 | -1;
  /** When it stops for the player to choose. */
  holds: number;
  /** The defender gets to the ball. */
  tackled: number;
}

/** What the player points at. */
export type Target = { goal: Aim } | { grass: Spot };

export interface Decision {
  target: Target;
  /** The shot after going past a defender, which is aimed once past him. */
  then?: Aim;
}

/** What this player can do. */
export interface Skill {
  /** For the shot: 1 is average, less is better. */
  unsteady: number;
  /** How good the keeper is, from -1 to 1. */
  keeper?: number;
  /** How far off a pass of ten metres can end up, in metres. */
  stray: number;
  /** How near a defender has to be to a pass to get to it. A better pass is harder to reach. */
  reach: number;
  /** How likely it is to go past a defender. */
  past: number;
  /** How likely a team-mate is to score from each kind of pass. */
  finish: Readonly<Record<Risk, number>>;
}

export type Ending =
  | "goal"
  | "missed"
  | "kept"
  | "past"
  | "assist"
  | "mate saved"
  | "cut out"
  | "offside"
  | "astray"
  | "tackled";

interface Pass {
  /** Null when nobody of ours is anywhere near it. */
  to: string | null;
  lofted: boolean;
  from: Vec;
  /** Where it comes down, or is met. */
  at: Vec;
  leaves: number;
  arrives: number;
  /** A defender gets to it first. */
  cut: { by: string; time: number } | null;
}

export interface Attack {
  /** How risky it was. Null if the player did nothing. */
  choice: Risk | null;
  ending: Ending;
  /** The player's kick, or null if there was none. */
  kick: Kick | null;
  pass: Pass | null;
  /** Going past the defender: when it begins, and how far to the side. */
  carry: { from: number; aside: number } | null;
  /** The shot, whoever takes it, and when it is struck. */
  shot: { flight: Flight; struck: number; by: string; kick: Kick } | null;
  /** Past the defender with the goal ahead: when it stops again for the player to aim. */
  onward: number | null;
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

/** A ball played further than this goes through the air. */
const LONG = 14;
/** How far a team-mate goes out of his way for a pass. */
const BENDS = 2.4;

/** The player's kick towards a spot on the grass, and how the ball gets there. */
function kickTo(play: OpenPlay, { x, z }: Spot, leaves: number) {
  const at: Vec = [x, BALL_RADIUS, z];
  const player = lineOf(play, "player");
  const far = distance(kickAt(player, leaves, true, at).from, at);
  const lofted = far > LONG;
  const { speed, least } = lofted ? LOFTED : GROUND;
  const { kick, from } = kickAt(player, leaves, !lofted, at);
  return {
    kick,
    pass: { lofted, from, at, leaves, arrives: leaves + Math.max(least, far / speed) },
  };
}

/** The team-mate nearest to a pass when it comes down, and how far he has to go for it. */
function receiver(play: OpenPlay, { at, arrives }: Pick<Pass, "at" | "arrives">) {
  let best: { to: string | null; off: number } = { to: null, off: Infinity };
  for (const [to, { line, ours }] of Object.entries(play.runners)) {
    if (!ours || to === "player") continue;
    const off = distance(carried(line, arrives), at);
    if (off < best.off) best = { to, off };
  }
  return best.off <= BENDS ? best : { to: null, off: best.off };
}

/** Where a team-mate meets a pass if he just keeps running. */
export function meets(play: OpenPlay, to: string): Spot {
  const leaves = play.holds + WIND_UP;
  let [x, , z] = carried(lineOf(play, to), leaves + 0.8);
  // He runs on while the ball is on its way, so it takes more than one go.
  for (let go = 0; go < 5; go++) {
    const { arrives } = kickTo(play, { x, z }, leaves).pass;
    [x, , z] = carried(lineOf(play, to), arrives);
  }
  return { x, z };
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

/** It begins this long before the defender arrives. */
const BEFORE = 0.62;
const SWERVE = 0.5;
const ASIDE = 1.9;
/** Pointing at the grass this close is running there with the ball. */
const CLOSE = 3.4;
/** How far from goal it still makes sense to aim at it. */
const IN_RANGE = 38;

/** Whether there is a goal to shoot at from where the player is. */
export const inRange = (play: OpenPlay): boolean =>
  spotOf(lineOf(play, "player"), play.holds)[2] < IN_RANGE;

/** Whether a player who gets past the defender is near enough to shoot. */
function leadsToGoal(play: OpenPlay): boolean {
  const [x, , z] = spotOf(lineOf(play, "player"), play.tackled + 1);
  return z > 8 && z < 24 && Math.abs(x) < z * 0.7;
}

/* What comes of it. */

/** What a shot depends on besides where it is from. */
type Shooter = Pick<Skill, "unsteady" | "keeper">;

/** A shot from here: easier from near, harder with a defender close. */
function chanceFrom(from: Vec, { unsteady, keeper }: Shooter, pressed: number): Chance {
  return {
    spot: from,
    keeper,
    unsteady: unsteady * clamp(from[2] / 18, 0.5, 1.5) ** 2 * (1 + 0.2 * pressed),
  };
}

/** The shot from where it stops: harder the nearer the defender. */
export function shotFrom(play: OpenPlay, shooter: Shooter): Chance {
  const { holds, tackled } = play;
  const { from } = kickAt(lineOf(play, "player"), holds + WIND_UP, false, [0, 0, 0]);
  return chanceFrom(from, shooter, clamp((1.6 - tackled + holds) / 0.6, 0, 1));
}

/** A ball that comes down at least this much of the way there is meant for the goal. */
const TOWARDS_GOAL = 0.6;
/** One that nobody gets to rolls on for this much more of the way it has come. */
const ROLLS_ON = 0.35;
/** Any wider than this at the goal line and it was not meant for it. */
const NEAR_POST = GOAL.halfWidth + 0.9;
const STRUCK = 25;

/** A ball that comes down in front of goal and goes on towards it, at this speed. */
function bouncing([fromX, , fromZ]: Vec, { x, z, loose }: Spot, speed: number) {
  // One that comes down behind the line has crossed it just before.
  const bounces = Math.min(0.97, (fromZ - z) / fromZ);
  if (bounces <= 0) return null;
  const across = fromX + (x - fromX) / bounces;
  if (Math.abs(across) > NEAR_POST) return null;
  const whole = Math.hypot(across - fromX, fromZ);
  const y = heightAfterBounce(whole * bounces, whole * (1 - bounces), speed);
  const aim: Aim = { x: across, y, loose };
  return { aim, bounces, speed };
}

/** The shot of somebody who points at the grass in front of goal, where there is nobody. */
export function shotOffGrass(
  play: OpenPlay,
  spot: Spot,
  shooter: Shooter,
): { aim: Aim; chance: Chance } | null {
  const intent = meant(play, spot);
  if (!inRange(play) || intent.kind !== "pass" || intent.to !== null) return null;
  const chance = shotFrom(play, shooter);
  const low = bouncing(chance.spot, spot, STRUCK);
  if (!low || low.bounces < TOWARDS_GOAL) return null;
  return { aim: low.aim, chance: { ...chance, bounces: low.bounces, bend: 0 } };
}

/** Straight after going past someone there is no time to set oneself. */
const OFF_BALANCE = 4;
const STRETCHED = 18;

/** From getting the ball to shooting. */
export const SETTLES = 0.85;

function finishing(line: Line, by: string, struck: number, scores: boolean, rng: Rng) {
  const kickTowards = (x: number) => kickAt(line, struck, false, [x, 0, 0]);
  const flight = mateShot(scores, (x) => kickTowards(x).from, 21, rng);
  return { flight, struck, by, kick: kickTowards(flight.crossing[0]).kick };
}

/** Once past him: when the shot is struck, and what kind of shot it is. */
const struckAfter = ({ tackled }: OpenPlay) => tackled + 0.95;
export function shotAfter(play: OpenPlay, carry: { aside: number }, shooter: Shooter): Chance {
  const { from } = kickAt(besides(play, carry), struckAfter(play), false, [0, 0, 0]);
  const hurried = { ...shooter, unsteady: shooter.unsteady * OFF_BALANCE };
  return { ...chanceFrom(from, hurried, 0), speed: STRETCHED };
}

/** How far from where it was meant a pass can come down: the further, the more. */
export function drift(play: OpenPlay, spot: Spot, skill: Skill): number {
  const { lofted, from, at } = kickTo(play, spot, play.holds + WIND_UP).pass;
  return widened(skill.stray * (distance(from, at) / 10) * (lofted ? 1.15 : 1), spot.loose);
}

/** What pointing at a spot on the grass means. */
type Meant =
  { kind: "carry"; aside: 1 | -1 } | { kind: "pass"; to: string | null; lofted: boolean };

function meant(play: OpenPlay, spot: Spot): Meant {
  const [x, , z] = spotOf(lineOf(play, "player"), play.holds);
  const { pass } = kickTo(play, spot, play.holds + WIND_UP);
  const { to, off } = receiver(play, pass);
  const near = Math.hypot(spot.x - x, spot.z - z) < CLOSE;
  if (near && off > CLOSE / 2) return { kind: "carry", aside: spot.x < x ? -1 : 1 };
  return { kind: "pass", to, lofted: pass.lofted };
}

/** He is nearer to the side he comes from, so there is less room to get past him there. */
const roomPast = (play: OpenPlay, aside: 1 | -1, { past }: Skill): number =>
  past * (aside === play.pressed ? 0.7 : 1);

/** The defender leans one way and then the other, and is back where he was after this long. */
const LEANS = 2.2;
/** How many seconds around the best moment are good enough, for somebody who is never stopped. */
const CAUGHT = 0.2;

/** Going past him: the circle is small while he leans the other way. */
export const pastSwing = (play: OpenPlay, aside: 1 | -1, skill: Skill): Swing => ({
  period: LEANS,
  ripe: Math.sin((Math.PI * CAUGHT * roomPast(play, aside, skill)) / LEANS),
  shift: aside === 1 ? 0 : 0.5,
});

/** Which way he leans, `time` seconds after it stopped: 1 is all the way to the player's right. */
export const leanAt = (time: number): number => Math.cos((2 * Math.PI * time) / LEANS);

/** Whether the player gets past, going that way when he did. */
const getsPast = (
  play: OpenPlay,
  aside: 1 | -1,
  skill: Skill,
  { loose }: Spot,
  luck: number,
): boolean =>
  loose === undefined
    ? luck < roomPast(play, aside, skill)
    : loose <= pastSwing(play, aside, skill).ripe;

/** A pass that comes down here: who gets it, and who gets in the way. */
function passTo(play: OpenPlay, spot: Spot, skill: Skill) {
  const leaves = play.holds + WIND_UP;
  const { kick, pass } = kickTo(play, spot, leaves);
  const { to, off } = receiver(play, pass);
  const cutter = nearest(play, { ...pass, to });
  const cut = cutter.off < skill.reach ? { by: cutter.by, time: cutter.time } : null;
  const flagged = to !== null && isOffside(play, to, leaves);
  // The flag only goes up if he gets to touch it.
  const ending = cut ? "cut out" : flagged ? "offside" : to === null ? "astray" : "kept";
  return { kick, pass: { ...pass, to, cut }, ending, off } as const;
}

const SAMPLES = 40;
/** What would come of pointing here: what it is, how risky, and whether he is offside. */
export interface Prospect {
  what: "shot" | "carry" | "pass" | "long" | "nobody" | "offside";
  risk: Risk;
  /** For going past somebody: when to go. */
  swing?: Swing;
}

export const riskFor = (works: number): Risk =>
  works >= 0.85 ? "safe" : works >= 0.55 ? "balanced" : "risky";

export function prospect(play: OpenPlay, target: Target, skill: Skill): Prospect {
  if ("goal" in target) {
    return { what: "shot", risk: riskOf(target.goal, shotFrom(play, skill)) };
  }
  // It is about the place, so when the ball was let go does not matter.
  const { x, z } = target.grass;
  const spot = { x, z };
  const low = shotOffGrass(play, spot, skill);
  if (low) return { what: "shot", risk: riskOf(low.aim, low.chance) };
  const intent = meant(play, spot);
  if (intent.kind === "carry") {
    return {
      what: "carry",
      swing: pastSwing(play, intent.aside, skill),
      risk: riskFor(roomPast(play, intent.aside, skill)),
    };
  }
  if (intent.to === null) return { what: "nobody", risk: "risky" };
  if (isOffside(play, intent.to, play.holds + WIND_UP)) return { what: "offside", risk: "risky" };
  return { what: intent.lofted ? "long" : "pass", risk: riskFor(comesOff(play, spot, skill)) };
}

/** The share of passes meant for a spot that get to somebody. */
export function comesOff(play: OpenPlay, spot: Spot, skill: Skill): number {
  const far = drift(play, spot, skill);
  let good = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const at = strayed(spot, far, (i * GOLDEN) % 1, (i + 0.5) / SAMPLES);
    if (passTo(play, at, skill).ending === "kept") good++;
  }
  return good / SAMPLES;
}

/** What comes of it. The decision is null if the player let the defender come. */
export function decideOpen(
  play: OpenPlay,
  decision: Decision | null,
  skill: Skill,
  rng: Rng,
): Attack {
  const luck = rng.next();
  const none = { choice: null, kick: null, pass: null, carry: null, shot: null, onward: null };
  const tackled = { ...none, ending: "tackled", settled: play.tackled + 0.25 } as const;
  if (!decision) return tackled;
  const { target, then } = decision;
  const { risk } = prospect(play, target, skill);
  const base = { ...none, choice: risk };

  /** The player's own shot. */
  const shoot = (line: Line, aim: Aim, struck: number, chance: Chance) => {
    const { kick, from } = kickAt(line, struck, false, [aim.x, 0, 0]);
    const flight = takeShot(aim, rng, { ...chance, spot: from });
    const ending: Ending = flight.result === "goal" ? "goal" : "missed";
    const shot = { flight, struck, by: "player", kick };
    return { ending, kick, shot, settled: struck + flight.arrival };
  };

  if ("goal" in target) {
    const struck = play.holds + WIND_UP;
    const chance = shotFrom(play, skill);
    return { ...base, ...shoot(lineOf(play, "player"), target.goal, struck, chance) };
  }

  const low = shotOffGrass(play, target.grass, skill);
  if (low) {
    const struck = play.holds + WIND_UP;
    return { ...base, ...shoot(lineOf(play, "player"), low.aim, struck, low.chance) };
  }

  const intent = meant(play, target.grass);
  if (intent.kind === "carry") {
    if (!getsPast(play, intent.aside, skill, target.grass, luck)) {
      return { ...tackled, choice: risk };
    }
    const carry = { from: play.tackled - BEFORE, aside: intent.aside * ASIDE };
    const past = { ...base, carry };
    if (!leadsToGoal(play)) return { ...past, ending: "past", settled: play.tackled + 0.7 };
    const struck = struckAfter(play);
    if (!then) return { ...past, ending: "past", onward: struck - WIND_UP, settled: Infinity };
    const chance = shotAfter(play, carry, skill);
    return { ...past, ...shoot(besides(play, carry), then, struck, chance) };
  }

  const far = drift(play, target.grass, skill);
  const spot = strayed(target.grass, far, rng.next(), rng.next());
  const { kick, pass, ending, off } = passTo(play, spot, skill);
  const made = { ...base, kick, pass };
  if (pass.cut) return { ...made, ending, settled: pass.cut.time + 0.2 };
  if (pass.to === null) {
    const { from, leaves: struck } = pass;
    const on = bouncing(from, spot, distance(from, pass.at) / (pass.arrives - struck));
    if (!on || on.bounces * (1 + ROLLS_ON) < 1) {
      return { ...made, ending, settled: pass.arrives + 0.6 };
    }
    // Nobody is there, and it goes on to goal, where the keeper has to deal with it.
    const { keeper } = skill;
    const flight = fly(shotAt(on.aim, { ...on, spot: from, unsteady: 0, bend: 0, keeper }));
    const shot = { flight, struck, by: "player", kick };
    const scored: Ending = flight.result === "goal" ? "goal" : "missed";
    return { ...base, kick, shot, ending: scored, settled: struck + flight.arrival };
  }
  if (ending === "offside") return { ...made, ending, settled: pass.arrives };
  const { to } = pass;
  const wanted = RISKS.find((one) => {
    const act = play.acts[one];
    return act.kind === "pass" && act.to === to && act.finish;
  });
  if (!wanted) return { ...made, ending: "kept", settled: pass.arrives + 0.3 };
  // A ball he has to go out of his way for is harder to finish.
  const scores = luck < skill.finish[wanted] * suited(off / BENDS);
  const line = towards(play, to, pass, 1);
  const shot = finishing(line, to, pass.arrives + SETTLES, scores, rng);
  const settled = shot.struck + shot.flight.arrival;
  return { ...made, shot, ending: scores ? "assist" : "mate saved", settled };
}

const RISKS: readonly Risk[] = ["safe", "balanced", "risky"];

/** Whoever is nearest to where the ball goes, on one side or the other. */
export function nearestTo(play: OpenPlay, { shot }: Attack, ours: boolean): string | null {
  if (!shot) return null;
  const [x, , z] = shot.flight.positionAt(shot.flight.arrival + 0.9);
  const far = (name: string) => {
    const [px, , pz] = spotOf(lineOf(play, name), shot.struck);
    return Math.hypot(px - x, pz - z);
  };
  return Object.keys(play.runners)
    .filter((name) => name !== "player" && play.runners[name]!.ours === ours)
    .reduce<string | null>((best, name) => (best && far(best) <= far(name) ? best : name), null);
}

/** The whole of it: what the player does, and what comes back of a shot. */
export function playOpenOut(
  play: OpenPlay,
  tried: Tried<Decision> | null,
  skill: Skill,
  rng: Rng,
): Followed<Attack> {
  const attack = decideOpen(play, tried?.first ?? null, skill, rng);
  const { shot } = attack;
  if (!shot) return { play: attack, loose: null };
  const names = {
    player: "player",
    mate: nearestTo(play, attack, true),
    marker: nearestTo(play, attack, false),
  };
  const whereabouts: Whereabouts = (who, time) => {
    const name = names[who];
    if (!name) return null;
    const { line, pose } = runnerAt(play, name, shot.struck + time, attack);
    return hipsOf(placeOf(line), pose);
  };
  const chance = shotFrom(play, skill);
  return { play: attack, loose: follow(shot.flight, whereabouts, chance, tried?.again, rng) };
}

/* What it looks like. */

/**
 * The defender while the player makes up his mind: low, on his toes, and leaning one way or the
 * other, -1 to 1 from left to right. Before and after it he runs as he would.
 */
export function facingUp(play: OpenPlay, time: number, leans: number, running: Skeleton): Skeleton {
  const { holds } = play;
  const part = smooth(time, holds - 0.25, holds) * (1 - smooth(time, holds + 0.05, holds + 0.4));
  if (part === 0) return running;
  // He may be coming from anywhere, and left and right are the player's.
  const turn = placeOf(lineOf(play, "closer")).turn;
  const over = leans * Math.cos(turn);
  const [x, , z] = running.pelvis;
  const low = buildSkeleton({
    pelvis: [x + 0.42 * over, 0.84 - 0.08 * Math.abs(over), z],
    pelvisYaw: 0,
    chestYaw: 0,
    trunk: lean(18, 24 * over, 0),
    feet: [plantedFoot([x + 0.3, 0, z + 0.05], -12, 0), plantedFoot([x - 0.3, 0, z - 0.05], 12, 0)],
    knees: [
      [0.25, 0, 1],
      [-0.25, 0, 1],
    ],
    hands: [
      [-0.38, -0.3, 0.16],
      [0.38, -0.3, 0.16],
    ],
    elbowsOut: 0.5,
    lookAt: [x, 0.4, z + 3],
  });
  return mixed(running, low, part);
}

/** The player's line once past the defender. */
const besides = (play: OpenPlay, { aside }: { aside: number }): Line =>
  shifted(lineOf(play, "player"), [aside, 0, 0]);

/** A team-mate's run, bent towards where the pass comes down: 0 is not yet, 1 is all the way. */
function towards(play: OpenPlay, name: string, { at, arrives }: Pass, part: number): Line {
  const line = lineOf(play, name);
  const [x, , z] = carried(line, arrives);
  return shifted(line, [(at[0] - x) * part, 0, (at[2] - z) * part]);
}

/** How far the wrong way the defender goes. */
const FOOLED = 0.9;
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
    const pass = attack?.pass;
    const line =
      pass?.to === name && !pass.cut
        ? towards(play, name, pass, smooth(time, play.holds, pass.arrives - 0.1))
        : name === "closer" && carry
          ? shifted(straight, [-Math.sign(carry.aside) * FOOLED * swerved(carry, time), 0, 0])
          : straight;
    return { line, pose: runnerPose(line, time, kick, settled) };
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
  if (pass.to === null) {
    // Nobody gets to it, so it rolls on.
    const on = (1 - Math.exp(-1.2 * (time - pass.arrives))) * ROLLS_ON;
    const [x, , z] = mix(pass.from, pass.at, 1 + on);
    return [x, BALL_RADIUS, z];
  }
  const to = towards(play, pass.to, pass, 1);
  return shot ? atFeet(to, time, shot.kick) : carried(to, time, settled);
}
