import { BALL_RADIUS } from "./strike";
import { add, clamp, distance, mix, scale, sub, type Vec } from "./vec";

/**
 * The flight of a shot, worked out in full before it is shown, so slow motion and
 * replays always match. The goal line is z = 0 and the shot comes from +z.
 */

export const GOAL = { halfWidth: 3.66, height: 2.44, depth: 1.6, post: 0.06 } as const;

/** Nearer than this to the keeper the ball is held; further out it is pushed away. */
export const CATCH_WIDTH = 0.55;
/** How far in front of the line the keeper's hands are. */
export const CATCH_DEPTH = 0.32;

/** Any faster and the ball could pass through something between two steps. */
const STEP = 1 / 240;
const GRAVITY = -9.81;
const LENGTH_SECONDS = 4;

export interface Shot {
  from: Vec;
  /** The point on the goal line it is meant for: x and height. */
  target: { x: number; y: number };
  /** Average speed, in metres per second. */
  speed: number;
  /** Sideways bend: how hard it curls, in metres per second squared. */
  bend: number;
  /** Topspin: how much harder than its weight it is pulled down, in metres per second squared. */
  dip?: number;
  wall?: Wall;
  /** How far off the line the keeper is when it is struck. */
  stands?: number;
  /** Set when the keeper has just gone down: where, and how long it takes to get up again. */
  down?: { at: number; late: number };
  /** How good the keeper is, from -1 to 1. */
  keeper?: number;
  /** Set for a ball that hits the grass first: how much of the way it has gone by then, 0 to 1. */
  bounces?: number;
}

/** Opponents in the way of a free kick. */
export interface Wall {
  /** Where each of them stands. */
  men: readonly Vec[];
  /** How far from the middle the keeper stands, on the side the wall leaves open. */
  keeper: number;
}
/** Half a man's width, and how high the wall is at the top of its jump. */
const MAN = 0.25;
const WALL_TOP = 2.24;
/** The keeper sees a ball that comes over a wall this much later. */
const UNSIGHTED = 0.07;
/** How fast a keeper gets back to the line, in metres per second. */
const GETS_BACK = 5;

export type Result = "goal" | "saved" | "post" | "off target" | "blocked";

export interface Flight {
  result: Result;
  /** Seconds until the ball reaches the goal line, or the wall if that stops it. */
  arrival: number;
  /** Where it crosses the goal line. */
  crossing: Vec;
  /** How good the keeper is, from -1 to 1. */
  keeper?: number;
  positionAt: (time: number) => Vec;
}

/** How much further the best keeper gets than an ordinary one, in metres, and the worst less. */
const BETTER = 0.25;

/**
 * The furthest the keeper can get a hand, given how long the ball takes. However good he is, a
 * ball just inside the post is out of his reach.
 */
export function keeperReach(arrival: number, keeper = 0): number {
  const more = BETTER * keeper;
  return clamp(0.75 + more + (arrival - 0.32) * 5, 0.6, 2.7 + more);
}

export const canSave = (crossing: Vec, arrival: number, keeper = 0): boolean =>
  withinReach(crossing, keeperReach(arrival, keeper));

/** Whether hands that get `reach` metres to the side can get to a point on the goal line. */
export function withinReach(crossing: Vec, reach: number): boolean {
  const across = Math.abs(crossing[0]) / reach;
  // High balls out wide are the hardest to get to.
  const up = Math.max(0, crossing[1] - 1.2) / 1.3;
  return Math.hypot(across, up) < 1;
}

function outcome(crossing: Vec, arrival: number, stands: number, keeper?: number): Result {
  const [right, y] = crossing;
  const x = Math.abs(right);
  const clear = BALL_RADIUS + GOAL.post;
  const width = GOAL.halfWidth + GOAL.post;
  const height = GOAL.height + GOAL.post;
  if (x > width + clear || y > height + clear) return "off target";
  if (Math.abs(x - width) < clear || Math.abs(y - height) < clear) return "post";
  return canSave([right - stands, y, 0], arrival, keeper) ? "saved" : "goal";
}

const crossingOf = (shot: Shot): Vec => [shot.target.x, Math.max(BALL_RADIUS, shot.target.y), 0];
const arrivalOf = (shot: Shot): number => distance(shot.from, crossingOf(shot)) / shot.speed;

/** The path to the goal line, before anything stops the ball. */
function pathOf(shot: Shot): Path {
  const arrival = arrivalOf(shot);
  const pull: Vec = [shot.bend, GRAVITY - (shot.dip ?? 0), 0];
  const crossing = crossingOf(shot);
  if (shot.bounces === undefined) return thrown(shot.from, crossing, arrival, pull);
  const lands = shot.bounces * arrival;
  const [x, , z] = mix(shot.from, crossing, shot.bounces);
  const ground: Vec = [x, BALL_RADIUS, z];
  const before = thrown(shot.from, ground, lands, pull);
  const after = thrown(ground, crossing, arrival - lands, pull);
  return {
    at: (time) => (time < lands ? before.at(time) : after.at(time - lands)),
    velocity: (time) => (time < lands ? before.velocity(time) : after.velocity(time - lands)),
  };
}

interface Path {
  at: (time: number) => Vec;
  velocity: (time: number) => Vec;
}

/** From one place to another in this long, pulled all the way. */
function thrown(from: Vec, to: Vec, takes: number, pull: Vec): Path {
  const start = sub(scale(sub(to, from), 1 / takes), scale(pull, takes / 2));
  return {
    at: (time) => add(from, add(scale(start, time), scale(pull, (time * time) / 2))),
    velocity: (time) => add(start, scale(pull, time)),
  };
}

/** How much of its speed downwards a ball keeps when it comes up off the grass. */
const SPRINGS = 0.5;

/** How high a ball is at the goal line that comes down `far` metres after it was hit. */
export function heightAfterBounce(far: number, left: number, speed: number): number {
  const since = left / speed;
  const up = (SPRINGS * -GRAVITY * far) / speed / 2;
  return BALL_RADIUS + Math.max(0, up * since + (GRAVITY * since * since) / 2);
}

/** When the ball hits the wall, or null if it goes past or over it. */
export function blockedAt(shot: Shot): number | null {
  if (!shot.wall) return null;
  const { velocity, at } = pathOf(shot);
  for (const [x, , z] of shot.wall.men) {
    // It is level with the man when it is as far from the goal as he is.
    const time = (z - shot.from[2]) / velocity(0)[2];
    const [ballX, height] = at(time);
    if (Math.abs(ballX - x) < MAN + BALL_RADIUS && height < WALL_TOP + BALL_RADIUS) return time;
  }
  return null;
}

/** How far from the middle of the goal the keeper is when it is struck. */
const keeperOf = ({ wall, down }: Shot): number => down?.at ?? wall?.keeper ?? 0;

/** What a shot will come to, without working out its flight. */
export const resultOf = (shot: Shot): Result =>
  blockedAt(shot) !== null
    ? "blocked"
    : outcome(
        crossingOf(shot),
        arrivalOf(shot) -
          (shot.wall ? UNSIGHTED : 0) -
          (shot.stands ?? 0) / GETS_BACK -
          (shot.down?.late ?? 0),
        keeperOf(shot),
        shot.keeper,
      );

/** `saved` says how it ends when the keeper is played by someone, and not worked out here. */
export function fly(shot: Shot, saved?: boolean): Flight {
  const target = crossingOf(shot);
  const arrival = blockedAt(shot) ?? arrivalOf(shot);
  const { at: along, velocity: speedAt } = pathOf(shot);
  const result = saved === undefined ? resultOf(shot) : saved ? "saved" : "goal";
  const keeper = keeperOf(shot);
  const held = result === "saved" && Math.abs(target[0] - keeper) < CATCH_WIDTH;

  const points: Vec[] = [shot.from];
  let at = shot.from;
  let velocity = speedAt(0);
  let crossed = false;
  for (let time = STEP; time <= LENGTH_SECONDS; time += STEP) {
    if (held && at[2] <= CATCH_DEPTH + BALL_RADIUS) {
      points.push(at);
      continue;
    }
    if (!crossed && time <= arrival) {
      at = along(time);
      velocity = speedAt(time);
      // A shot hit along the ground stays on it.
      if (at[1] < BALL_RADIUS) at = [at[0], BALL_RADIUS, at[2]];
    } else {
      if (!crossed) {
        crossed = true;
        velocity = afterLine(result, velocity, target[0] - keeper, target);
      }
      velocity = add(velocity, [0, GRAVITY * STEP, 0]);
      at = add(at, scale(velocity, STEP));
      [at, velocity] = collide(result, at, velocity);
    }
    points.push(at);
  }
  return {
    result,
    arrival,
    crossing: target,
    keeper: shot.keeper,
    positionAt: (time) => {
      const index = clamp(time / STEP, 0, points.length - 1);
      const whole = Math.min(points.length - 2, Math.floor(index));
      return mix(points[whole]!, points[whole + 1]!, index - whole);
    },
  };
}

/** What the keeper's hands or the woodwork do to the ball, `right` of the keeper. */
function afterLine(result: Result, velocity: Vec, right: number, [x, y]: Vec): Vec {
  const side = Math.sign(right) || 1;
  // No two come back alike.
  const odd = (Math.abs(x) * 37.3 + y * 91.7) % 1;
  if (result === "saved") {
    // Round the post for a corner, to the side, or back out in front of everybody.
    if (Math.abs(x) > 1.8 && odd < 0.45) return [side * 7.5, 1.4, -1.6];
    return [side * (4.9 - 3.9 * odd), 1.6, 2.4 + 3.4 * odd];
  }
  if (result === "blocked") {
    return [velocity[0] * 0.3 + 9 * odd - 4.5, 2.5, -velocity[2] * (0.1 + 0.14 * odd)];
  }
  if (result === "post") return [velocity[0] * 0.3 - side * 2, 1, -velocity[2] * 0.4];
  return velocity;
}

/** The net and the ground. */
function collide(result: Result, at: Vec, velocity: Vec): [Vec, Vec] {
  let [x, y, z] = at;
  let [vx, vy, vz] = velocity;
  if (result === "goal") {
    const back = -GOAL.depth + (y / GOAL.height) * 0.7;
    if (z < back) {
      z = back;
      vz = Math.abs(vz) * 0.025;
      vx *= 0.25;
      vy *= 0.4;
    }
    const side = GOAL.halfWidth - BALL_RADIUS;
    if (Math.abs(x) > side) {
      x = Math.sign(x) * side;
      vx *= -0.1;
    }
  }
  if (y < BALL_RADIUS) {
    y = BALL_RADIUS;
    vy = Math.abs(vy) > 0.6 ? Math.abs(vy) * 0.5 : 0;
    vx *= 0.8;
    vz *= 0.8;
  }
  if (y === BALL_RADIUS) {
    const roll = 1 - 0.7 * STEP;
    vx *= roll;
    vz *= roll;
  }
  return [
    [x, y, z],
    [vx, vy, vz],
  ];
}
