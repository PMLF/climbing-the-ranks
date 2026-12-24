import { rightOf, type Body, type Pair } from "./body";
import { blend, CYCLE, runningBody, SPEED } from "./jog";
import { BALL_RADIUS, strikeBody } from "./strike";
import { add, combine, join, mix, radians, smooth, type Vec } from "./vec";

/**
 * Running with the ball and then passing or shooting without stopping. Worked out running
 * towards +z. The run has its own clock, `run`, which says how far through the steady run
 * the player is at a moment: a faster clock is a faster run.
 */

export type Clock = (time: number) => number;

/** From choosing to strike the ball to the foot reaching it. */
export const WIND_UP = 0.58;
/** The standing foot lands this long before the ball is struck. */
const PLANTED = 0.19;
const GATHER = WIND_UP - PLANTED;
/** The other foot leaves the grass, and the swing begins. */
const RELEASE = -0.345;
const STEP = CYCLE / 2;
const HIDDEN = 0.75;

export interface Kick {
  /** When the foot reaches the ball. */
  time: number;
  /** Where it goes, in degrees to the right of the run. */
  yaw: number;
  /** Passed with the inside of the foot, or struck with the instep. */
  inside: boolean;
}

/** Fits the last steps to the kick. Whichever foot is free strikes the ball. */
function fit(run: Clock, kick: Kick) {
  const start = kick.time - WIND_UP;
  const from = run(start);
  const rate = (run(start) - run(start - 0.02)) / 0.02;
  const step = Math.round((from + GATHER * (0.5 + rate / 2)) / STEP);
  const lands = step * STEP;
  const clock: Clock = (time) =>
    time <= start ? run(time) : join(time - start, GATHER, from, rate, lands, 1);
  // Half of what the feet have to catch up is hidden by shifting the whole body, so that
  // the hips do not lurch.
  const shift = (time: number) => (time <= start ? 0 : HIDDEN * SPEED * (run(time) - clock(time)));
  /** 1 for a right-footed kick, −1 for a left-footed one. */
  const side = step % 2 === 0 ? 1 : -1;
  const ball = combine(
    [[0, 0, SPEED * lands + shift(kick.time - PLANTED)], 1],
    [rightOf(kick.yaw), 0.4 * side],
    [ahead(kick.yaw), 0.62],
  );
  return { start, clock, shift, side, ball: add(ball, [0, BALL_RADIUS, 0]) };
}

const ahead = (yaw: number): Vec => [-Math.sin(radians(yaw)), 0, Math.cos(radians(yaw))];

/** Small touches, one for every two steps. */
export function dribbled(clock: number): Vec {
  const t = (((clock - 0.1) / CYCLE) % 1) + (clock < 0.1 ? 1 : 0);
  return [-0.08, BALL_RADIUS, clock * SPEED + 0.55 + 0.4 * 4 * t * (1 - t)];
}

/** Where the ball is struck. */
export const struckAt = (run: Clock, kick: Kick): Vec => fit(run, kick).ball;

/** The ball at the player's feet, up to the moment it is struck. */
export function ballAtFeet(time: number, run: Clock, kick: Kick | null): Vec {
  if (!kick) return dribbled(run(time));
  const { start, ball } = fit(run, kick);
  // Pushed ahead a little, to stride onto.
  return mix(dribbled(run(time)), ball, smooth(time, start, kick.time - 0.04));
}

export function kickerBody(time: number, run: Clock, kick: Kick | null): Body {
  const running = (at: number, clock: Clock, shift = 0): Body => ({
    ...runningBody(clock(at), [0, 0, shift]),
    lookAt: [0, 0.9, clock(at) * SPEED + shift + 9],
  });
  if (!kick || time <= kick.time - WIND_UP) return running(time, run);
  const { clock, shift, side, ball } = fit(run, kick);
  const since = time - kick.time;
  const foot = strikeBody(since, kick.inside);
  const kicking = turned(side === 1 ? foot : mirrored(foot), kick.yaw, [ball[0], 0, ball[2]]);
  if (since >= -PLANTED) return kicking;
  const before = running(time, clock, shift(time));
  const own = smooth(since, RELEASE - 0.06, -PLANTED);
  const free = smooth(since, RELEASE, -PLANTED);
  const joined = blend(before, kicking, { body: own, feet: [free, free] });
  return {
    ...joined,
    pelvis: mix(before.pelvis, kicking.pelvis, smooth(since, -WIND_UP, -PLANTED)),
  };
}

/** Left for right. */
function mirrored(body: Body): Body {
  const flip = ([x, y, z]: Vec): Vec => [-x, y, z];
  const swap = ([left, right]: Pair<Vec>): Pair<Vec> => [flip(right), flip(left)];
  const [left, right] = body.feet;
  return {
    ...body,
    pelvis: flip(body.pelvis),
    pelvisYaw: -body.pelvisYaw,
    chestYaw: -body.chestYaw,
    trunk: flip(body.trunk),
    hipTilt: -(body.hipTilt ?? 0),
    feet: [
      { ankle: flip(right.ankle), toe: flip(right.toe) },
      { ankle: flip(left.ankle), toe: flip(left.toe) },
    ],
    knees: swap(body.knees),
    hands: body.hands && swap(body.hands),
    reach: body.reach && swap(body.reach),
    lookAt: flip(body.lookAt),
  };
}

/** Turned to the right by some degrees and moved. */
function turned(body: Body, yaw: number, to: Vec): Body {
  const [cos, sin] = [Math.cos(radians(yaw)), Math.sin(radians(yaw))];
  const turn = ([x, y, z]: Vec): Vec => [x * cos - z * sin, y, x * sin + z * cos];
  const move = (point: Vec): Vec => add(turn(point), to);
  const both = <T, R>([a, b]: Pair<T>, change: (value: T) => R): Pair<R> => [change(a), change(b)];
  return {
    ...body,
    pelvis: move(body.pelvis),
    pelvisYaw: body.pelvisYaw + yaw,
    chestYaw: body.chestYaw + yaw,
    trunk: turn(body.trunk),
    feet: both(body.feet, ({ ankle, toe }) => ({ ankle: move(ankle), toe: turn(toe) })),
    knees: both(body.knees, turn),
    reach: body.reach && both(body.reach, move),
    lookAt: move(body.lookAt),
  };
}
