import type { Rng } from "../rng";
import type { Flight } from "./ball";
import { headed, type Placed } from "./corner";
import type { Header } from "./header";
import { WIND_UP } from "./kick";
import { mateShot, suited } from "./mate";
import { wayOfMeeting, type Meeting, type Way } from "./meeting";
import { hipsOf } from "./posed";
import { follow, type Followed, type Tried, type Whereabouts } from "./rebound";
import { kickAt, placeOf, runnerPose, shifted, speedOf, spotOf, wayOf, type Line } from "./runners";
import { GOLDEN, strayed, type Spot } from "./spot";
import { widened } from "./steady";
import { BALL_RADIUS } from "./strike";
import { clamp, distance, mix, scale, smooth, sub, type Vec } from "./vec";

/**
 * A ball that comes in from the side and is sent on to a team-mate, who shoots without
 * stopping it. Time 0 is when the player can meet it, as in `meeting.ts`.
 */
export interface LayOff {
  by: Meeting["by"];
  /** The ball on its way in, and when to choose. */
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
  /** How far from where it was meant the ball can come down, in metres. */
  stray: number;
}

export interface LaidOff {
  /** When the player acted. */
  at: number;
  result: "assist" | "mate saved" | "loose";
  /** Where the ball comes down, and when. */
  lands: Vec;
  arrives: number;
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

export function layOffOf(
  served: Meeting,
  { finish, stray }: Pick<LayOff, "finish" | "stray">,
  rng: Rng,
  held = false,
): LayOff {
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
    stray,
  };
}

/** How far the team-mate goes out of his way for it, and how near his marker has to be. */
const BENDS = 2;
const MARKED = 0.85;

/** Whether he gets to a ball that comes down here, and how far he has to go for it. */
function reached({ marker, at, arrives }: LayOff, { x, z }: Spot) {
  const [mx, , mz] = spotOf(marker, arrives);
  const off = Math.hypot(x - at[0], z - at[2]);
  return { off, gets: off <= BENDS && Math.hypot(x - mx, z - mz) > MARKED };
}

const SAMPLES = 40;
/** The share of balls meant for a spot that get to him. */
export function getsThere(on: LayOff, spot: Spot): number {
  let good = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const at = strayed(spot, on.stray, (i * GOLDEN) % 1, (i + 0.5) / SAMPLES);
    if (reached(on, at).gets) good++;
  }
  return good / SAMPLES;
}

/** What comes of sending it to a spot on the grass. */
export function decideLayOff(target: Spot, on: LayOff, rng: Rng): LaidOff {
  const { by, way, mate, arrives } = on;
  const { x, z } = strayed(target, widened(on.stray, target.loose), rng.next(), rng.next());
  const lands: Vec = [x, BALL_RADIUS, z];
  const { off, gets } = reached(on, { x, z });
  const at = way.holds;
  if (!gets) {
    const far = distance(way.chance.spot, lands);
    return { at, result: "loose", lands, arrives: Math.max(0.3, far / PACE[by]), flight: null };
  }
  // A ball he has to go out of his way for is harder to finish.
  const scores = rng.chance(on.finish * suited(off / BENDS));
  const line = shifted(mate, sub(lands, on.at));
  const from = (right: number) => kickAt(line, arrives, false, [right, 0, 0]).from;
  const flight = mateShot(scores, from, 21, rng);
  return { at, result: scores ? "assist" : "mate saved", lands, arrives, flight };
}

/** The whole of it: sent on to him, and what comes back of his shot. */
export function layItOff({ first, again }: Tried<Spot>, on: LayOff, rng: Rng): Followed<LaidOff> {
  const play = decideLayOff(first, on, rng);
  const { flight, arrives } = play;
  if (!flight) return { play, loose: null };
  const whereabouts: Whereabouts = (who, time) => {
    const when = arrives + time;
    const { at, turn, pose } =
      who === "player" ? layingOff(when, on, play) : layOffMan(who, when, on, play);
    return hipsOf({ at, turn }, pose);
  };
  return { play, loose: follow(flight, whereabouts, on.way.chance, again, rng) };
}

/** When there is nothing left to find out. */
export const settledLayOff = ({ flight, arrives }: LaidOff): number =>
  flight ? arrives + flight.arrival : arrives + 0.4;

const GRAVITY = -9.81;

export function layOffBall(time: number, on: LayOff, play: LaidOff | null): Vec {
  const { by, way } = on;
  if (!play || time <= 0) return way.ballAt(time);
  const { spot } = way.chance;
  const { lands, arrives, flight } = play;
  if (time >= arrives && flight) return flight.positionAt(time - arrives);
  const to = flight?.positionAt(0) ?? lands;
  if (time >= arrives) {
    // Nobody gets to it, so it rolls on.
    const [x, , z] = mix(spot, to, 1 + 0.35 * (1 - Math.exp(-1.2 * (time - arrives))));
    return [x, BALL_RADIUS, z];
  }
  const [x, , z] = mix(spot, to, time / arrives);
  if (by === "foot") return [x, BALL_RADIUS, z];
  const drop = spot[1] - BALL_RADIUS;
  const up = (-drop - (GRAVITY * arrives * arrives) / 2) / arrives;
  return [x, spot[1] + up * time + (GRAVITY * time * time) / 2, z];
}

/** The player, and where their own coordinates start. */
export function layingOff(time: number, on: LayOff, play: LaidOff | null): Placed {
  const { by, way, run } = on;
  if (by === "head") {
    const [x, , z] = way.chance.spot;
    const how: Header | null = play && { at: play.at, met: "cleanly", flight: null };
    return headed([x, 0, z], run.heading, time, how, layOffBall(time, on, play));
  }
  const kick = play && kickAt(run, 0, true, play.lands).kick;
  return { ...placeOf(run), pose: runnerPose(run, time, kick, play ? 0.2 : undefined) };
}

export function layOffMan(
  who: "mate" | "marker" | "holder",
  time: number,
  on: LayOff,
  play: LaidOff | null,
): Placed {
  const { marker, arrives, way } = on;
  // He bends his run towards where the ball comes down.
  const bent = play?.flight ? smooth(time, way.holds, arrives - 0.1) : 0;
  const bends = (line: Line) => (bent ? shifted(line, scale(sub(play!.lands, on.at), bent)) : line);
  const mate = bends(on.mate);
  // Whoever marks him goes with him.
  const line = who === "mate" ? mate : who === "marker" ? bends(marker) : (on.holder ?? marker);
  const target = play?.flight?.crossing;
  const kick =
    who === "mate" && target ? kickAt(mate, arrives, false, [target[0], 0, 0]).kick : null;
  // Everybody stops once it has gone wrong, or been struck. The marker sees that he is too late
  // before that, or he would run into the back of him.
  const late = who === "marker" ? 0.3 : 0;
  const struck = who === "holder" ? -0.95 : play?.flight ? arrives - late : 0.4 - late;
  const settled = play ? struck : undefined;
  return { ...placeOf(line), pose: runnerPose(line, time, kick, settled) };
}

/** How often a team-mate scores from it, for a player's modifier. */
export const layOffFinish = (modifier: number, rival = 0): number =>
  clamp(0.36 + 0.02 * modifier - 0.08 * rival, 0.15, 0.6);
