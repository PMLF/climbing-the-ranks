import type { Rng } from "../rng";
import { fly, GOAL, resultOf, type Flight, type Result, type Shot } from "./ball";
import type { Vec } from "./vec";

/**
 * A team-mate's shot. Whether he scores is decided by how good the chance was; where he puts it
 * is not always the same: he goes for a corner, and it can be saved, hit the frame or miss.
 */

type Missed = Exclude<Result, "goal" | "blocked">;
const missed = (rng: Rng): Missed => {
  const luck = rng.next();
  return luck < 0.52 ? "saved" : luck < 0.84 ? "off target" : "post";
};

const between = (rng: Rng, least: number, most: number) => least + (most - least) * rng.next();

/** Somewhere that could end like this. */
function placed(ending: Exclude<Result, "blocked">, rng: Rng): Shot["target"] {
  const side = rng.chance(0.5) ? 1 : -1;
  const { halfWidth, height, post } = GOAL;
  switch (ending) {
    case "goal":
      return { x: side * between(rng, 0.6, 3.45), y: between(rng, 0.12, 2.2) };
    case "saved":
      return { x: side * between(rng, 0.1, 2.7), y: between(rng, 0.15, 2) };
    case "post":
      return rng.chance(0.7)
        ? { x: side * (halfWidth + post), y: between(rng, 0.12, 2.1) }
        : { x: side * between(rng, 0, 3), y: height + post };
    case "off target":
      return rng.chance(0.6)
        ? { x: side * between(rng, 4.1, 5.4), y: between(rng, 0.12, 2) }
        : { x: side * between(rng, 0, 3.4), y: between(rng, 2.85, 4) };
  }
}

const TRIES = 40;

/** `from` is where he strikes it, for a ball that is to cross the line this far to the right. */
export function mateShot(
  scores: boolean,
  from: (x: number) => Vec,
  speed: number,
  rng: Rng,
  down?: Shot["down"],
): Flight {
  const ending = scores ? "goal" : missed(rng);
  const shotTo = (target: Shot["target"]): Shot => ({
    from: from(target.x),
    target,
    speed,
    bend: 0,
    down,
  });
  for (let i = 0; i < TRIES; i++) {
    const shot = shotTo(placed(ending, rng));
    if (resultOf(shot) === ending) return fly(shot);
  }
  return fly(shotTo({ x: scores ? 3.3 : 0.3, y: 0.5 }), !scores);
}

/**
 * How likely he is to score next to usual, from how far he has to go for the ball: 0 is right
 * where he wants it, and 1 as far as he can get.
 */
export const suited = (off: number): number => 1.15 - 0.65 * off;

const WIDE = GOAL.halfWidth + GOAL.post;

/** What became of a team-mate's shot that did not go in, in words. */
export function describeMate({ result, crossing }: Flight): string {
  if (result === "saved") return "The keeper saves it";
  if (result === "post") return crossing[1] > GOAL.height ? "He hits the bar" : "He hits the post";
  return Math.abs(crossing[0]) > WIDE ? "He puts it wide" : "He puts it over";
}
