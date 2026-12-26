import type { Rng } from "../rng";
import { fly, type Flight } from "./ball";
import { knocked } from "./aerial";
import { headed, type Placed } from "./corner";
import type { Header } from "./header";
import { WIND_UP } from "./kick";
import { wayOfMeeting, type Meeting, type Way } from "./meeting";
import { kickAt, placeOf, runnerPose, shifted, speedOf, wayOf, type Line } from "./runners";
import { BALL_RADIUS } from "./strike";
import { clamp, mix, scale, sub, type Vec } from "./vec";

/**
 * A ball that comes in from the side and is sent on to a team-mate, who shoots without
 * stopping it. Time 0 is when the player can meet it, as in `meeting.ts`.
 */
export interface LayOff {
  by: Meeting["by"];
  /** The ball on its way in, and when to act. */
  way: Way;
  /** Which way the player runs onto it. */
  run: Line;
  mate: Line;
  /** Where the team-mate strikes it, and when. */
  at: Vec;
  arrives: number;
  /** He runs with the team-mate and is never quite there. */
  marker: Line;
  /** The defender against the player's back, when the ball is played in from midfield. */
  holder: Line | null;
  /** How often the team-mate scores. */
  finish: number;
}

export interface LaidOff {
  /** When the player acted, or null for never. */
  at: number | null;
  result: "assist" | "mate saved" | "loose" | "missed";
  /** The team-mate's shot. Null when it never gets to him. */
  flight: Flight | null;
}

/** Metres a second, from a head and along the grass. */
const PACE = { head: 8.5, foot: 11 };
/** A team-mate needs this long to see it coming and swing. */
const LEAST = WIND_UP + 0.04;

/** Which way something is from somewhere, in degrees to the right of straight at the goal. */
const bearing = (from: Vec, to: Vec): number =>
  Math.atan2(to[0] - from[0], from[2] - to[2]) * (180 / Math.PI);

/** How far to the side of the player the team-mate is, and how far behind: least, and up to how much more. */
const HEADED = [4.8, 1.4, 0.2, 1.3] as const;
const ROLLED = [5, 2, 1, 2] as const;
const HELD = [2.6, 1.6, 4.8, 1.4] as const;

/** Played in to the player's feet from further out, along the grass. */
function fromMidfield(served: Meeting): Meeting {
  if (served.by === "head") return served;
  const { chance, line } = served.service;
  const [x, y, z] = chance.spot;
  const side = x > 0 ? 1 : -1;
  return {
    ...served,
    service: { chance, line, drops: false, side, from: [x + side * 8, y, z + 11] },
  };
}

/** A run that has its foot at a place at some time, to kick from there towards somewhere. */
function onto(line: Line, place: Vec, time: number, inside: boolean, target: Vec): Line {
  let run = line;
  for (let go = 0; go < 4; go++) {
    run = shifted(run, sub(place, kickAt(run, time, inside, target).from));
  }
  return run;
}

/** Half behind the player and half beside, on one side, as somebody who wants the ball would be. */
function atHisBack(run: Line, side: number): Line {
  const [x, , z] = scale(wayOf(run), 1 / speedOf(run));
  const way = Math.sign(-z * side) || 1;
  return {
    ...shifted(run, [-0.9 * x - 0.9 * way * z, 0, -0.9 * z + 0.9 * way * x]),
    phase: run.phase + 0.3,
  };
}

export function layOffOf(served: Meeting, finish: number, rng: Rng, held = false): LayOff {
  const meeting = held ? fromMidfield(served) : served;
  const way = wayOfMeeting(meeting);
  const { spot } = way.chance;
  const { by } = meeting;
  // To the side with more of the goal in front of it.
  const across = spot[0] > 0 ? -1 : 1;
  const [near, more, least, extra] = held ? HELD : by === "head" ? HEADED : ROLLED;
  const far = near + more * rng.next();
  const back = least + extra * rng.next();
  const at: Vec = [spot[0] + across * far, BALL_RADIUS, spot[2] + back];
  const arrives = Math.max(LEAST, Math.hypot(far, back) / PACE[by]);
  const steps = () => ({ rate: 1, phase: rng.next(), stretch: 1 });
  const goal: Vec = [0, 0, 0];
  const mate = onto(
    { x: at[0], z: at[2], heading: bearing(at, goal) * 0.8, ...steps() },
    at,
    arrives,
    false,
    goal,
  );
  // Half turned towards where it goes, which is as far as anybody can without looking.
  // With somebody at his back he comes towards the ball instead.
  const heading = bearing(spot, at) * (held ? 0.88 : 0.55);
  const facing: Line = { x: spot[0], z: spot[2], heading, ...steps() };
  const run = by === "head" ? facing : onto(facing, spot, 0, true, at);
  return {
    by,
    way,
    run,
    mate,
    at,
    arrives,
    marker: { ...shifted(mate, [across * 1.5, 0, 0.9]), phase: rng.next() },
    holder: held ? atHisBack(run, -across) : null,
    finish,
  };
}

/** `at` is when the player acted, or null for never. */
export function decideLayOff(at: number | null, on: LayOff, rng: Rng): LaidOff {
  const { way, mate, arrives } = on;
  const made = way.decide(at === null ? null : { at, aim: { x: 0, y: 1 } }, rng);
  if (made.met === "missed") return { at: made.at, result: "missed", flight: null };
  if (made.met === "badly") return { at: made.at, result: "loose", flight: null };
  const scores = rng.chance(on.finish);
  // Where the keeper has come from, or straight at him.
  const side = on.at[0] > 0 ? -1 : 1;
  const target = scores
    ? { x: side * (2.5 + 0.6 * rng.next()), y: 0.3 + 0.5 * rng.next() }
    : { x: side * (0.3 + 0.9 * rng.next()), y: 0.5 + 0.4 * rng.next() };
  const { from } = kickAt(mate, arrives, false, [target.x, 0, 0]);
  const flight = fly({ from, target, speed: 21, bend: 0 }, !scores);
  return { at: made.at, result: scores ? "assist" : "mate saved", flight };
}

/** When there is nothing left to find out. */
export const settledLayOff = ({ flight }: LaidOff, { arrives }: LayOff): number =>
  flight ? arrives + flight.arrival : 0.5;

const GRAVITY = -9.81;

export function layOffBall(time: number, on: LayOff, play: LaidOff | null): Vec {
  const { by, way, at, arrives } = on;
  if (!play || play.result === "missed" || time <= 0) return way.ballAt(time);
  const { spot } = way.chance;
  if (!play.flight) {
    const across = Math.sign(at[0] - spot[0]);
    return knocked(spot, by === "head" ? [across * 2.5, 1.5, 2] : [across * 5, 0, 5], time);
  }
  if (time >= arrives) return play.flight.positionAt(time - arrives);
  const [x, , z] = mix(spot, play.flight.positionAt(0), time / arrives);
  if (by === "foot") return [x, BALL_RADIUS, z];
  const drop = spot[1] - BALL_RADIUS;
  const up = (-drop - (GRAVITY * arrives * arrives) / 2) / arrives;
  return [x, spot[1] + up * time + (GRAVITY * time * time) / 2, z];
}

/** The player, and where their own coordinates start. */
export function layingOff(time: number, on: LayOff, play: LaidOff | null): Placed {
  const { by, way, run, at } = on;
  if (by === "head") {
    const [x, , z] = way.chance.spot;
    const how: Header | null = play && { at: play.at, met: "cleanly", flight: null };
    return headed([x, 0, z], run.heading, time, how, layOffBall(time, on, play));
  }
  // Met at time 0 however early it was asked for; a swing at nothing comes when it comes.
  const when = play?.result === "missed" && play.at !== null ? play.at + WIND_UP : 0;
  const kick = play && play.at !== null ? kickAt(run, when, true, at).kick : null;
  return { ...placeOf(run), pose: runnerPose(run, time, kick, play ? 0.2 : undefined) };
}

export function layOffMan(
  who: "mate" | "marker" | "holder",
  time: number,
  on: LayOff,
  play: LaidOff | null,
): Placed {
  const { mate, marker, arrives } = on;
  const line = who === "mate" ? mate : who === "marker" ? marker : (on.holder ?? marker);
  const target = play?.flight?.crossing;
  const kick =
    who === "mate" && target ? kickAt(mate, arrives, false, [target[0], 0, 0]).kick : null;
  // Everybody stops once it has gone wrong, or been struck.
  const struck = who === "holder" ? -0.95 : play?.flight ? arrives : 0.2;
  const settled = play ? struck : undefined;
  return { ...placeOf(line), pose: runnerPose(line, time, kick, settled) };
}

/** How often a team-mate scores from it, for a player's modifier. */
export const layOffFinish = (modifier: number): number => clamp(0.3 + 0.02 * modifier, 0.15, 0.55);
