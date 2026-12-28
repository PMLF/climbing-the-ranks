import type { Rng } from "../rng";
import { knocked } from "./aerial";
import { fly, type Flight } from "./ball";
import { buildSkeleton, lean, mirrored, plantedFoot, type Body, type Skeleton } from "./body";
import { finisherPose, serve, type Service } from "./finish";
import { blend, runningAlong, SPEED } from "./jog";
import { mixed, moved } from "./posed";
import { placeOf, spotOf } from "./runners";
import type { Timing } from "./steady";
import { BALL_RADIUS } from "./strike";
import { easing, OUT_OF_STEP, pokeBody, SLIDE_TIME, slideBody } from "./tackle";
import { add, clamp, join, mix, smooth, sub, type Vec } from "./vec";

/**
 * A defender stopping a forward near goal: getting in the way of a shot, or going round a
 * striker who has his back to him. Time 0 is when the forward meets the ball: he hits it, or
 * it gets to his feet.
 *
 * The defender's own coordinates start where that is, with +z away from the goal, and he
 * comes from the +x side, unless it is all the other way round (`side` is -1).
 */

/** In the way of a shot: standing up, sliding, or getting to the ball first. */
export type BlockStyle = "stand" | "throw" | "nick";
/** Behind a striker: waiting for him to turn, going round him, or stepping in front. */
export type BehindStyle = "stay" | "round" | "front";
export type StopStyle = BlockStyle | BehindStyle;

interface Way {
  /** The best moment to be there. */
  there: number;
  /** From choosing to being there. */
  takes: number;
}

const WAYS: Record<StopStyle, Way> = {
  stand: { there: 0.02, takes: 0.55 },
  throw: { there: 0.03, takes: SLIDE_TIME },
  nick: { there: -0.24, takes: SLIDE_TIME },
  stay: { there: 0.95, takes: 0.45 },
  round: { there: 0.3, takes: 0.55 },
  front: { there: -0.22, takes: 0.75 },
};

export const isBehind = (style: StopStyle): style is BehindStyle =>
  style === "stay" || style === "round" || style === "front";

export interface Stop {
  style: StopStyle;
  /** Where the forward meets the ball. */
  spot: Vec;
  side: 1 | -1;
  /** How many seconds are good enough. */
  window: number;
  /** He shapes to shoot, and takes another touch instead. */
  feints: boolean;
  /** How a forward who shoots runs onto the ball. */
  service: Service;
}

export interface Stopped {
  at: number | null;
  result: "won" | "loose" | "lost";
  /** The shot, if it gets past. It never goes in. */
  against: Flight | null;
}

/** Outside the window by up to this much, he gets something on it. */
const NEARLY = 0.1;
/** Nothing can be done any more this long after the best moment to choose. */
const TOO_LATE = 0.34;

/** How often somebody who can feint does. */
const FEINTS = 0.4;
/** How long before the real shot he pretends. */
const PRETENDS = 0.8;

export const stopOf = (
  style: StopStyle,
  { right, out }: { right: number; out: number },
  side: 1 | -1,
  window: number,
  rng: Rng,
): Stop => ({
  style,
  spot: [right, BALL_RADIUS, out],
  side,
  window,
  service: serve({ right, out }, 1, {
    side,
    drops: false,
    heading: rng.next() * 16 - 8,
    phase: rng.next(),
  }),
  feints: (style === "stand" || style === "throw") && rng.chance(FEINTS),
});

export const bestStop = ({ style }: Pick<Stop, "style">): number =>
  WAYS[style].there - WAYS[style].takes;
export const lastStop = (stop: Pick<Stop, "style">): number => bestStop(stop) + TOO_LATE;

/** How good going now looks: 1 wins it. A feint looks like the real thing, but never quite. */
export function stopTiming(time: number, stop: Stop): number {
  const best = bestStop(stop);
  const off = Math.abs(time - best) - stop.window / 2;
  if (off <= 0) return 1;
  if (!stop.feints) return clamp(1 - off / 0.8, 0, 0.99);
  const early = Math.abs(time - best + PRETENDS);
  return Math.max(clamp(1 - off / 0.45, 0, 0.99), clamp(0.82 - early / 0.8, 0, 0.82));
}

/** How well it was timed. */
export const timingOfStop = (at: number, stop: Stop): Timing => ({
  off: at - bestStop(stop),
  good: Math.abs(at - bestStop(stop)) <= stop.window / 2,
});

/** `at` is when the defender went, or null for never. */
export function decideStop(at: number | null, stop: Stop, rng: Rng): Stopped {
  const went = at !== null && at <= lastStop(stop) ? at : null;
  const off = went === null ? Infinity : Math.abs(went - bestStop(stop)) - stop.window / 2;
  if (off <= 0) return { at: went, result: "won", against: null };
  if (off <= NEARLY) return { at: went, result: "loose", against: null };
  if (isBehind(stop.style)) return { at: went, result: "lost", against: null };
  // Past the side the defender does not come from: at the keeper, or wide.
  const { spot, side } = stop;
  const saved = rng.chance(0.5);
  const target = saved
    ? { x: side * (0.5 + rng.next()), y: 0.4 + rng.next() }
    : { x: side * (4.6 + 1.4 * rng.next()), y: 0.4 + 1.6 * rng.next() };
  const shot = { from: spot, target, speed: SHOT, bend: 0 };
  return { at: went, result: "lost", against: fly(shot, saved ? true : undefined) };
}

/** When there is nothing left to find out. */
export function settledStop(play: Stopped, stop: Stop): number {
  if (play.against) return play.against.arrival;
  if (play.result === "lost") return 1.9;
  return contactOf(play, stop) + 0.25;
}

const contactOf = ({ at }: Stopped, { style }: Stop): number =>
  at === null ? Infinity : at + WAYS[style].takes;

/* Between his own coordinates and the pitch. */

export const placeOfStop = ({ spot }: Stop): { at: Vec; turn: number } => ({
  at: [spot[0], 0, spot[2]],
  turn: Math.atan2(spot[0], spot[2]),
});

export function stopToPitch(stop: Stop, [x, y, z]: Vec): Vec {
  const { at, turn } = placeOfStop(stop);
  const [cos, sin, across] = [Math.cos(turn), Math.sin(turn), x * stop.side];
  return [at[0] + across * cos + z * sin, y, at[2] - across * sin + z * cos];
}

const sided = (body: Body, { side }: Stop): Skeleton => {
  const skeleton = buildSkeleton(body);
  return side === 1 ? skeleton : mirrored(skeleton);
};

/* The ball, in his own coordinates. */

const SHOT = 21;
/** How it comes loose to somebody about to shoot, in metres per second. */
const LOOSE: Vec = [-2.7, 0, 0.7];
/** Somebody who feints has the ball this many seconds of running ahead of him. */
const STEPS_ON = 0.12;
/** How far into a real shot the leg is furthest back. */
const DRAWN_BACK = -0.12;
/** How it is played to a striker's feet. */
const PLAYED: Vec = [-0.6, 0, -4.2];
/** How far in front of the ball a shot is blocked. */
const IN_THE_WAY: Record<"stand" | "throw", number> = { stand: 1.75, throw: 1.5 };

/** The striker starts to turn, and is running at goal. */
const TURNS = 0.6;
const TURNED = 1.25;
/** He goes round the side the defender is not on. */
const ASIDE = -0.85;
const DROPS_OFF = 1.3;
/** From the ball to the striker's hips. */
const HIPS = 0.5;

/** How far round he has turned, from 0 to 1. */
const roundAt = (time: number) => smooth(time, TURNS, TURNED);

function strikerAt(time: number): Vec {
  if (time <= 0) return [0, 0, -HIPS + DROPS_OFF * time * (time > -0.3 ? -time / 0.3 : 1)];
  const gone = Math.max(0, time - TURNS - 0.2);
  const speeding = gone - (0.4 * gone) / (gone + 0.4);
  return [ASIDE * smooth(time, TURNS, TURNED), 0, -HIPS - speeding * SPEED];
}

/** Where the ball is when he pretends to shoot: at his feet, on his way. */
function feintAt(stop: Stop): Vec {
  const { line } = stop.service;
  const [x, , z] = own(stop, spotOf(line, -PRETENDS + STEPS_ON));
  return [x, BALL_RADIUS, z];
}

function ballBefore(time: number, stop: Stop): Vec {
  const on = isBehind(stop.style);
  if (stop.feints && time < 0) {
    // At his feet when he pretends, and pushed on from there to where he hits it.
    const from = feintAt(stop);
    if (time > -PRETENDS) return mix([0, BALL_RADIUS, 0], from, (-time / PRETENDS) ** 0.8);
    const [x, , z] = LOOSE;
    const since = time + PRETENDS;
    return [from[0] + x * since, BALL_RADIUS, from[2] + z * since];
  }
  if (time <= 0) {
    const [x, , z] = on ? PLAYED : LOOSE;
    return [x * time, BALL_RADIUS, z * time];
  }
  if (!on) return [0, BALL_RADIUS, 0];
  const [x, , z] = strikerAt(time);
  const angle = Math.PI * roundAt(time);
  return [
    x - Math.sin(angle) * HIPS,
    BALL_RADIUS,
    z + Math.cos(angle) * (HIPS + 0.25 * roundAt(time)),
  ];
}

/** Which way it goes once he has got something on it: won, or only just. */
const KNOCKED: Record<StopStyle, readonly [Vec, Vec]> = {
  stand: [
    [2.2, 2.6, 6.5],
    [-5, 5.6, -5],
  ],
  throw: [
    [3, 3, 6],
    [-5, 5.6, -5],
  ],
  nick: [
    [2.2, 0, 4.4],
    [6, 0, 1.5],
  ],
  stay: [
    [1.5, 0, 3.8],
    [-5, 0, 2],
  ],
  round: [
    [2.4, 0, 3.8],
    [5, 0, 2.5],
  ],
  front: [
    [0.6, 0, 4.4],
    [5, 0, 1.5],
  ],
};

/** In the pitch's coordinates. */
export function stopBall(time: number, stop: Stop, play: Stopped | null): Vec {
  if (play?.against && time > 0) return play.against.positionAt(time);
  if (!play || play.result === "lost") return stopToPitch(stop, ballBefore(time, stop));
  const [won, loose] = KNOCKED[stop.style];
  const go = play.result === "won" ? won : loose;
  const { style } = stop;
  if (style === "stand" || style === "throw") {
    if (time <= 0) return stopToPitch(stop, ballBefore(time, stop));
    const hits: Vec = [0, 0.4, -IN_THE_WAY[style]];
    const reached = IN_THE_WAY[style] / SHOT;
    const on = time < reached;
    const from: Vec = [0, BALL_RADIUS, 0];
    return stopToPitch(
      stop,
      on ? mix(from, hits, time / reached) : knocked(hits, go, time - reached),
    );
  }
  const contact = contactOf(play, stop);
  if (time <= contact) return stopToPitch(stop, ballBefore(time, stop));
  const from = ballBefore(contact, stop);
  const rolled = (1 - Math.exp(-(time - contact) * 0.9)) / 0.9;
  return stopToPitch(stop, add(from, [go[0] * rolled, 0, go[2] * rolled]));
}

/* The defender. */

/** Where he is until he goes, running at the shot or following the striker. */
function comes(style: StopStyle, time: number): Vec {
  if (isBehind(style)) {
    const [, , z] = strikerAt(Math.min(time, 0));
    return [0.55, 0, z - 0.8];
  }
  const behind = { stand: 2.9, throw: 4.1, nick: 2.5 }[style];
  const best = bestStop({ style });
  // He slows down rather than run into it, if he never goes.
  const over = Math.max(0, time - lastStop({ style }));
  const run = time - over + easing(over) * Math.exp(-over);
  const across = style === "nick" ? -LOOSE[0] * -WAYS.nick.there + 1.5 : 1.5;
  return [across, 0, (run - best) * SPEED - behind];
}

/** How fast he goes on once he has been for the ball: not through the man. */
const LEAVES = { nick: SPEED, stay: 0.3, round: 2.2, front: 2.6 };

/** Square to the ball, arms behind him, so that it can only hit something allowed. */
function standingTall(at: Vec, height: number, hit: number, lookAt: Vec): Body {
  return {
    pelvis: add(at, [0, height - 0.05 * hit, -0.05 * hit]),
    pelvisYaw: 0,
    chestYaw: 0,
    trunk: lean(10 + 12 * hit, 0, 0),
    feet: [plantedFoot(add(at, [0.25, 0, 0]), -10, 0), plantedFoot(add(at, [-0.25, 0, 0]), 10, 0)],
    knees: [
      [0.2, 0, 1],
      [-0.2, 0, 1],
    ],
    hands: [
      [-0.1, -0.42, -0.2],
      [0.1, -0.44, -0.22],
    ],
    lookAt,
  };
}

const own = (stop: Stop, [x, y, z]: Vec): Vec => {
  const { at, turn } = placeOfStop(stop);
  const [cos, sin, dx, dz] = [Math.cos(turn), Math.sin(turn), x - at[0], z - at[2]];
  return [(dx * cos - dz * sin) * stop.side, y, dx * sin + dz * cos];
};

export function stopperPose(time: number, stop: Stop, play: Stopped | null): Skeleton {
  const { style } = stop;
  const lookAt = own(stop, stopBall(time, stop, play));
  const before = (when: number) => comes(style, when);
  const running = { ...runningAlong(time + OUT_OF_STEP, (t) => before(t - OUT_OF_STEP)), lookAt };
  if (!play || play.at === null || time <= play.at) return sided(running, stop);

  const { at } = play;
  const contact = contactOf(play, stop);
  const begin = before(at);
  if (style === "throw") {
    // Never into the man himself.
    const boot: Vec = [begin[0] - 1.6, BALL_RADIUS, Math.min(begin[2] + 2.45, -0.95)];
    return sided(slideBody(time, { start: at, begin, boot, drag: 6 }, running, lookAt), stop);
  }
  if (style === "stand") {
    const to: Vec = [0, 0, Math.min(begin[2] + 1.05, -1.5)];
    const { takes } = WAYS.stand;
    const slowing = (when: number): Vec => {
      const since = when - at;
      if (since <= 0) return before(when);
      if (since >= takes) return to;
      return [
        join(since, takes, begin[0], 0, to[0], 0),
        0,
        join(since, takes, begin[2], SPEED, to[2], 0),
      ];
    };
    const moving = runningAlong(time + OUT_OF_STEP, (t) => slowing(t - OUT_OF_STEP));
    const since = time - at;
    const hit =
      play.result === "lost" ? 0 : smooth(time, 0.08, 0.16) * (1 - smooth(time, 0.2, 0.6));
    const height = mix([0, moving.pelvis[1], 0], [0, 0.84, 0], smooth(since, 0, takes))[1];
    const body = blend(moving, standingTall(slowing(time), height, hit, lookAt), {
      body: smooth(since, 0.1, takes),
      feet: [smooth(since, 0.12, takes - 0.1), smooth(since, 0.25, takes)],
    });
    return sided({ ...body, lookAt }, stop);
  }
  const jogging = isBehind(style);
  // A foot goes where the ball is, as far as a leg and a few steps can get.
  const wanted = ballBefore(contact, stop);
  const ball: Vec = [
    clamp(wanted[0], style === "nick" ? 0.45 : begin[0] - 2, begin[0]),
    BALL_RADIUS,
    clamp(
      wanted[2] - (style === "stay" ? 0.3 : 0),
      begin[2] + 0.4,
      begin[2] + (style === "nick" ? 2.8 : 4),
    ),
  ];
  const speed = jogging ? (before(at)[2] - before(at - 0.02)[2]) / 0.02 : SPEED;
  const poke = { start: at, contact, before, speed, leaves: LEAVES[style], ball };
  return sided(pokeBody(time, poke, lookAt), stop);
}

/* The forward. */

/** Where his own coordinates start, how far he is turned, and what he does there. */
export function stoppedPose(
  time: number,
  stop: Stop,
  play: Stopped | null,
): { at: Vec; turn: number; pose: Skeleton } {
  if (!isBehind(stop.style)) {
    const x = play?.against?.crossing[0] ?? 0;
    // He hits it, or swings at where it was.
    const chance = { ...stop.service.chance, spot: stop.spot };
    const flight =
      play?.against ?? fly({ from: stop.spot, target: { x, y: 0.6 }, speed: SHOT, bend: 0 });
    const kick = { at: -1, met: "cleanly" as const, flight };
    const shooting = (when: number) => finisherPose(when, { ...stop.service, chance }, kick);
    const pose = shooting(time);
    const since = time + PRETENDS;
    const part = stop.feints ? smooth(since, -0.3, -0.06) * (1 - smooth(since, 0.02, 0.24)) : 0;
    if (part === 0) return { ...placeOf(stop.service.line), pose };
    // The leg goes back as for the real one, while he runs on.
    const drawn = shooting(DRAWN_BACK);
    const shaped = moved(drawn, sub(pose.pelvis, drawn.pelvis));
    return { ...placeOf(stop.service.line), pose: mixed(pose, shaped, part) };
  }
  const contact = play && play.result !== "lost" ? contactOf(play, stop) : Infinity;
  const over = Math.max(0, time - contact);
  // With the ball gone there is nothing to turn with.
  const until = contact + easing(over) * Math.exp(-over);
  const now = Math.min(time, until);
  const base = strikerAt(now);
  const turned = roundAt(now) * Math.PI;
  const { turn } = placeOfStop(stop);
  // His steps are worked out facing the way he goes, so where he is has to be turned with him.
  const facing = (when: number): Vec => {
    const [x, , z] = strikerAt(Math.min(when, until));
    const [dx, dz] = [x - base[0], z - base[2]];
    return [
      dx * Math.cos(turned) + dz * Math.sin(turned),
      0,
      -dx * Math.sin(turned) + dz * Math.cos(turned),
    ];
  };
  const running = runningAlong(time, facing);
  const [x, y, z] = own(stop, stopBall(time, stop, play));
  const [dx, dz] = [x - base[0], z - base[2]];
  const lookAt: Vec = [
    dx * Math.cos(turned) + dz * Math.sin(turned),
    y,
    -dx * Math.sin(turned) + dz * Math.cos(turned),
  ];
  // Low, leaning back into the defender with an arm out, until he turns.
  const holding = smooth(time, -1.2, -0.4) * (1 - roundAt(time));
  const { pelvis } = running;
  const shielding: Body = {
    ...running,
    pelvis: add(pelvis, [0, -0.09, 0]),
    trunk: lean(16, 0, 0),
    reach: [add(pelvis, [0.55, 0.22, -0.12]), add(pelvis, [-0.55, 0.22, -0.12])],
  };
  const body = blend(running, shielding, { body: holding, feet: [0, 0] });
  return {
    at: stopToPitch(stop, base),
    turn: turn - turned * stop.side,
    pose: sided({ ...body, lookAt }, stop),
  };
}
