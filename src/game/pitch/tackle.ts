import { buildSkeleton, facing, lean, rightOf, type Body, type Foot, type Skeleton } from "./body";
import { curve } from "./curve";
import { blend, CYCLE, runningAlong, runningBody, SPEED } from "./jog";
import type { Timing } from "./steady";
import { BALL_RADIUS } from "./strike";
import type { Rng } from "../rng";
import { add, clamp, combine, join, normalise, scale, smooth, UP, type Vec } from "./vec";

/**
 * A tackle, sliding or standing, on a forward running at goal with the ball. Everything runs towards +z;
 * the forward runs along x = 0 and the defender beside him, on his left.
 *
 * The forward pushes the ball ahead of him and catches up with it. A tackle that arrives
 * while it is away from his feet wins it; one that arrives while it is close takes the man.
 */

/** Going down to win the ball, or staying on your feet and putting a foot in. */
export type TackleStyle = "slide" | "stand";

/** One forward to stop. No two run in quite the same way, or in the same place. */
export interface Duel {
  style: TackleStyle;
  /** How many seconds of an ordinary touch are good enough to win the ball. */
  window: number;
  /** How many strides he takes between one touch and the next. A long one is the best chance. */
  strides: readonly number[];
  /** Whether he comes the other way, with the defender on his other side. */
  mirrored: boolean;
  /** Where he starts from: across the pitch from the middle, and out from the goal line. */
  across: number;
  out: number;
}

/** In each of them there is at least one touch of an ordinary length, or longer. */
const RHYTHMS: readonly (readonly number[])[] = [
  [2, 2, 2],
  [1, 2, 2],
  [2, 1, 2],
  [1, 1, 3],
  [3, 2],
  [1, 3, 1],
  [2, 3],
  [2, 1, 1, 2],
];

export const duelOf = (window: number, rng: Rng, style: TackleStyle = "slide"): Duel => ({
  style,
  window,
  strides: rng.pick(RHYTHMS),
  mirrored: rng.chance(0.5),
  across: Math.round(rng.next() * 100 - 50) / 10,
  out: Math.round(320 + rng.next() * 90) / 10,
});

const FIRST_TOUCH = CYCLE * 0.5;
/** Before the first touch and after the last he runs in an ordinary way. */
const ORDINARY = 2;
const CLOSE = 0.45;
/** How far ahead of him he pushes it, and how forgiving that is, by strides. */
const REACH: Record<number, number> = { 1: 0.7, 2: 1.2, 3: 1.4 };
const FORGIVING: Record<number, number> = { 1: 0.7, 2: 1, 3: 1.15 };

/** The touch he is in the middle of: how many strides long, and how much of it has gone by. */
function touchAt(time: number, { strides }: Duel): { strides: number; gone: number } {
  let from = FIRST_TOUCH;
  if (time >= from) {
    for (const count of strides) {
      const length = count * CYCLE;
      if (time < from + length) return { strides: count, gone: (time - from) / length };
      from += length;
    }
  }
  const gone = (time - from) / (ORDINARY * CYCLE);
  return { strides: ORDINARY, gone: gone - Math.floor(gone) };
}

/** From deciding to go in to the boot reaching the ball. */
export const SLIDE_TIME = 0.42;
/** The forward is past, and through on goal, if nobody has gone in by now. */
export const lastCall = ({ strides }: Duel): number =>
  FIRST_TOUCH + strides.reduce((sum, count) => sum + count, 0) * CYCLE - SLIDE_TIME;

const BESIDE = 1.5;
const IN_FRONT = 0.5;

export type TackleResult = "won" | "loose" | "foul" | "beaten";

export interface Tackle {
  result: TackleResult;
  /** When it starts, and when the boot arrives. Never, if there was no tackle. */
  start: number;
  contact: number;
}

/** 0 as he touches the ball, 1 when it is furthest from him. */
export function away(time: number, duel: Duel): number {
  const { gone } = touchAt(time, duel);
  return 4 * gone * (1 - gone);
}

/** How many seconds outside the good part of a touch a time is. Below 0 is inside it. */
function outside(time: number, duel: Duel): number {
  const { strides, gone } = touchAt(time, duel);
  return Math.abs(gone - 0.5) * strides * CYCLE - (duel.window * FORGIVING[strides]!) / 2;
}

/** Outside the window by up to this much, the ball is touched but not won. */
const NEARLY = 0.14;

export function decideTackle(start: number | null, duel: Duel): Tackle {
  if (start === null || start > lastCall(duel)) {
    return { result: "beaten", start: Infinity, contact: Infinity };
  }
  const contact = start + SLIDE_TIME;
  const late = outside(contact, duel);
  const result = late <= 0 ? "won" : late <= NEARLY ? "loose" : "foul";
  return { result, start, contact };
}

/** How good a slide started now would be: 1 or more wins the ball. */
export function timing(time: number, duel: Duel): number {
  const off = outside(time + SLIDE_TIME, duel);
  return off <= 0 ? 1 : clamp(1 - off / CYCLE, 0, 0.99);
}

/** How well it was timed, by the touch it was meant for. */
export function tackleTiming(start: number, duel: Duel): Timing {
  const contact = start + SLIDE_TIME;
  const { strides, gone } = touchAt(contact, duel);
  return { off: (gone - 0.5) * strides * CYCLE, good: outside(contact, duel) <= 0 };
}

/* The ball. */

const ballWhileDribbled = (time: number, duel: Duel): Vec => [
  -0.08,
  BALL_RADIUS,
  time * SPEED + CLOSE + REACH[touchAt(time, duel).strides]! * away(time, duel),
];

/** How fast the ball goes, across and along. On his feet, the defender keeps it for himself. */
const KNOCKED: Record<TackleStyle, Record<TackleResult, readonly [number, number]>> = {
  slide: { won: [-8, 4.2], loose: [-2.6, 5.4], foul: [0.2, 3.6], beaten: [0, 0] },
  stand: { won: [1.5, 4.6], loose: [-2.6, 5.4], foul: [0.2, 3.6], beaten: [0, 0] },
};

export function tackledBall(time: number, tackle: Tackle | null, duel: Duel): Vec {
  if (!tackle || time <= tackle.contact) return ballWhileDribbled(time, duel);
  const from = ballWhileDribbled(tackle.contact, duel);
  const since = time - tackle.contact;
  const [across, along] = KNOCKED[duel.style][tackle.result];
  // Grass slows it down.
  const rolled = (1 - Math.exp(-since * 0.9)) / 0.9;
  const hop =
    tackle.result === "won" && duel.style === "slide"
      ? Math.max(0, 2.2 * since - 4.9 * since * since)
      : 0;
  return [from[0] + across * rolled, from[1] + hop, from[2] + along * rolled];
}

/* The defender. */

const SLIDE_HEIGHT = curve([
  [0, 0.93],
  [0.1, 0.8],
  [0.22, 0.44],
  [0.32, 0.21],
  [0.42, 0.17],
  [2, 0.17],
]);
/** Leaning back as the leg goes out, then sitting up to see what happened. */
const SLIDE_BACK = curve([
  [0, -12],
  [0.14, 12],
  [0.36, 44],
  [0.6, 48],
  [1.3, 22],
]);
const LEG = 0.8;

export const OUT_OF_STEP = CYCLE * 0.3;
/** Running on, but slower and slower, down to half the speed: the time it is worth. */
export const easing = (since: number): number => since - (0.5 * since * since) / (since + 0.6);

/** Where the hips are from the ball as the foot gets to it. */
const POKE: Vec = [0.44, 0, -0.5];

/** Somebody going for the ball with a foot, on his feet. */
export interface Poke {
  start: number;
  /** When the foot gets there. */
  contact: number;
  /** Where he is until he goes. */
  before: (time: number) => Vec;
  /** How fast he is going at the start, and as he gets there. */
  speed: number;
  leaves: number;
  /** The ball as the foot reaches it. */
  ball: Vec;
}

/** Steps across, puts the near foot in and runs on. */
export function pokeBody(time: number, poke: Poke, lookAt: Vec): Body {
  const { start, contact, before, speed, leaves, ball } = poke;
  const takes = contact - start;
  const begin = before(start);
  const meets: Vec = [ball[0] + POKE[0], 0, ball[2] + POKE[2]];
  const where = (step: number): Vec => {
    const when = step - OUT_OF_STEP;
    if (when <= start) return before(when);
    if (when >= contact) return add(meets, [0, 0, easing(when - contact) * leaves]);
    const across = join(when - start, takes, begin[0], 0, meets[0], 0);
    return [across, 0, join(when - start, takes, begin[2], speed, meets[2], leaves)];
  };
  const own = time + OUT_OF_STEP;
  const running = { ...runningAlong(own, where), lookAt };
  const since = time - contact;
  const reached = smooth(since, 0.06 - SLIDE_TIME, 0) * (1 - smooth(since, 0.08, 0.44));
  const at = where(own);
  const poking: Body = {
    ...running,
    pelvis: add(running.pelvis, scale(UP, -0.09 * reached)),
    trunk: lean(4, 12, 0),
    feet: [
      running.feet[0],
      { ankle: add(at, [-POKE[0] + 0.04, 0.13, -POKE[2] - 0.08]), toe: normalise([-0.5, 0.1, 1]) },
    ],
    knees: [running.knees[0], [-0.5, 0.4, 1]],
    // Arms out, to stay up.
    reach: [add(running.pelvis, [0.6, 0.32, 0.1]), add(running.pelvis, [-0.42, 0.3, -0.2])],
  };
  return blend(running, poking, { body: reached, feet: [0, reached] });
}

export function defenderPose(time: number, tackle: Tackle | null, duel: Duel): Skeleton {
  const beside: Vec = [BESIDE, 0, IN_FRONT];
  if (duel.style === "stand" && tackle && Number.isFinite(tackle.contact)) {
    const poke: Poke = {
      start: tackle.start,
      contact: tackle.contact,
      before: (when) => [BESIDE, 0, when * SPEED + IN_FRONT],
      speed: SPEED,
      leaves: SPEED,
      ball: ballWhileDribbled(tackle.contact, duel),
    };
    return buildSkeleton(pokeBody(time, poke, tackledBall(time, tackle, duel)));
  }
  // Out of step with the forward. Once beaten he runs slower and slower.
  const lost = tackle?.result === "beaten" ? Math.max(0, time - lastCall(duel)) : 0;
  const own = time + OUT_OF_STEP - (lost - easing(lost));
  const running = runningBody(own, add(beside, [0, 0, -OUT_OF_STEP * SPEED]));
  running.lookAt = ballWhileDribbled(time, duel);
  if (!tackle || time <= tackle.start) return buildSkeleton(running);

  const slide: Slide = {
    start: tackle.start,
    begin: [BESIDE, 0, tackle.start * SPEED + IN_FRONT],
    boot: ballWhileDribbled(tackle.contact, duel),
    drag: tackle.result === "foul" ? 8 : 5,
  };
  return buildSkeleton(slideBody(time, slide, running, tackledBall(time, tackle, duel)));
}

/** Going down, with a boot on its way somewhere. */
export interface Slide {
  start: number;
  /** Where he is as he goes down, running along +z. */
  begin: Vec;
  /** Where the boot is `SLIDE_TIME` later. */
  boot: Vec;
  /** How quickly the grass stops him. */
  drag: number;
}

/** `running` is what he would be doing if he had stayed up. */
export function slideBody(
  time: number,
  { start, begin, boot, drag }: Slide,
  running: Body,
  lookAt: Vec,
): Body {
  const since = time - start;
  const line = normalise([boot[0] - begin[0], 0, boot[2] - begin[2]]);
  const yaw = (Math.atan2(-line[0], line[2]) * 180) / Math.PI;
  const meets: Vec = [boot[0] - line[0] * LEG, 0, boot[2] - line[2] * LEG];
  const gone = slidingTo(begin, meets, line, since, drag);
  const [ahead, right] = [facing(yaw), rightOf(yaw)];
  const height = SLIDE_HEIGHT(since);
  const pelvis = add(gone, scale(UP, height));
  const settled = smooth(since, 0.6, 1.3);
  const sliding: Body = {
    pelvis,
    pelvisYaw: yaw + 8,
    chestYaw: yaw - 12,
    trunk: lean(-SLIDE_BACK(since), 26 - 14 * settled, yaw),
    // Down on the right hip, with that leg folded under the other one.
    hipTilt: -20,
    feet: [
      {
        ankle: combine([gone, 1], [ahead, LEG], [right, -0.06], [UP, 0.15 - 0.03 * settled]),
        toe: normalise(combine([UP, 0.85], [ahead, 0.5])),
      },
      {
        ankle: combine([gone, 1], [ahead, 0.3], [right, -0.04], [UP, 0.09]),
        toe: normalise(combine([right, -0.7], [ahead, 0.6])),
      },
    ],
    knees: [combine([UP, 1], [ahead, 0.1]), combine([right, 1], [ahead, 0.5], [UP, 0.15])],
    reach: [
      combine(
        [pelvis, 1],
        [right, -0.55],
        [ahead, 0.12 - 0.05 * settled],
        [UP, 0.6 - 0.2 * settled],
      ),
      combine([gone, 1], [right, 0.42], [ahead, -0.42], [UP, 0.07]),
    ],
    lookAt,
  };
  return blend(running, sliding, {
    body: smooth(since, 0, 0.3),
    feet: [smooth(since, 0.02, 0.32), smooth(since, 0.06, 0.34)],
  });
}

/** Starts at running speed, meets the ball at `SLIDE_TIME` and is then slowed by the grass. */
function slidingTo(begin: Vec, meets: Vec, line: Vec, since: number, drag: number): Vec {
  const fast = 4.2;
  if (since >= SLIDE_TIME) {
    return add(meets, scale(line, (fast * (1 - Math.exp(-(since - SLIDE_TIME) * drag))) / drag));
  }
  const t = since / SLIDE_TIME;
  const [t2, t3] = [t * t, t * t * t];
  return combine(
    [begin, 2 * t3 - 3 * t2 + 1],
    [[0, 0, SPEED * SLIDE_TIME], t3 - 2 * t2 + t],
    [meets, 3 * t2 - 2 * t3],
    [line, (t3 - t2) * fast * SLIDE_TIME],
  );
}

/* The forward. */

const FALL_HEIGHT = curve([
  [0, 0.93],
  [0.15, 0.86],
  [0.34, 0.5],
  [0.5, 0.2],
  [0.62, 0.15],
  [2, 0.15],
]);
const FALL_LEAN = curve([
  [0, 12],
  [0.2, 34],
  [0.42, 66],
  [0.58, 82],
  [2, 84],
]);

/** How far to the side the forward goes to miss the defender's body. */
const ASIDE = 0.62;

export function forwardPose(time: number, tackle: Tackle | null, duel: Duel): Skeleton {
  const running = runningBody(time, [0, 0, 0]);
  if (!tackle || tackle.result === "beaten") return buildSkeleton(running);
  const since = time - tackle.contact;
  if (tackle.result !== "foul" && duel.style === "stand") {
    if (since <= 0) return buildSkeleton(running);
    // The ball is gone from under him, and he pulls up.
    const left: Vec = [-ASIDE * smooth(since, 0, 0.7), 0, 0];
    const slower = runningBody(tackle.contact + easing(since), left);
    return buildSkeleton({ ...slower, lookAt: tackledBall(time, tackle, duel) });
  }
  if (tackle.result !== "foul") {
    // He sees the slide coming, steps outside the body and jumps over the leg.
    const t = clamp((since - 0.02) / 0.6, 0, 1);
    const jump: Vec = [-ASIDE * smooth(since, -0.3, 0.35), 0.36 * 4 * t * (1 - t), 0];
    const lifted = (foot: Foot): Foot => ({ ankle: add(foot.ankle, jump), toe: foot.toe });
    return buildSkeleton({
      ...running,
      pelvis: add(running.pelvis, jump),
      feet: [lifted(running.feet[0]), lifted(running.feet[1])],
      lookAt: tackledBall(time, tackle, duel),
    });
  }
  if (since <= 0) return buildSkeleton(running);

  const along = tackle.contact * SPEED + (SPEED * (1 - Math.exp(-since * 1.7))) / 1.7;
  const gone: Vec = [-ASIDE * smooth(since, 0, 0.6), 0, along];
  const pelvis = add(gone, scale(UP, FALL_HEIGHT(since)));
  const trailing = (side: -1 | 1): Foot => ({
    ankle: add(gone, [
      -0.13 * side,
      0.16 + (side === 1 ? 0.12 * (1 - smooth(since, 0.5, 0.9)) : 0),
      -0.74,
    ]),
    toe: normalise([-0.1 * side, -0.5, -0.86]),
  });
  const falling: Body = {
    pelvis,
    pelvisYaw: 0,
    chestYaw: 4,
    trunk: lean(FALL_LEAN(since), 0, 0),
    feet: [trailing(-1), trailing(1)],
    knees: [
      [0.1, -1, 0.3],
      [-0.1, -1, 0.3],
    ],
    reach: [add(gone, [0.34, 0.07, 0.74]), add(gone, [-0.34, 0.07, 0.7])],
    lookAt: add(gone, [0.6, 0.4, 4]),
  };
  const own = smooth(since, 0, 0.42);
  return buildSkeleton(
    blend(running, falling, {
      body: own,
      feet: [smooth(since, 0.05, 0.5), smooth(since, 0, 0.36)],
    }),
  );
}

/** How far they have come, to follow with a camera: it stays with the one who went in. */
export const runSoFar = (time: number, tackle: Tackle | null, { style }: Duel): number => {
  const contact = tackle?.contact ?? Infinity;
  const since = Math.max(0, time - contact);
  if (style === "stand" && since > 0) return (contact + easing(since)) * SPEED;
  const drag = 3;
  return Math.min(time, contact) * SPEED + (SPEED * (1 - Math.exp(-since * drag))) / drag;
};
