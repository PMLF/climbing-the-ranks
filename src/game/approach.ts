import type { Rival } from "./opponent";
import type { MatchState } from "./state";

/**
 * How the player goes about a match: how far forward, and how hard. Both can be changed while
 * it runs. They change how much happens at either end, how often the player is in it, and how
 * long the legs last. In the middle on both, the match is the one that was simulated.
 */

export const STANCES = ["attack", "balanced", "defend"] as const;
export type Stance = (typeof STANCES)[number];
export const EFFORTS = ["push", "balanced", "rest"] as const;
export type Effort = (typeof EFFORTS)[number];

export interface Approach {
  stance: Stance;
  effort: Effort;
}

export const EVEN: Approach = { stance: "balanced", effort: "balanced" };

type Timed = Pick<MatchState, "ways" | "drinks" | "involvement" | "enterMinute" | "exitMinute">;
type Entry = MatchState["timeline"][number];

/** How the player is playing at this minute. */
export function approachAt({ ways }: Pick<MatchState, "ways">, minute: number): Approach {
  return ways.findLast(({ from }) => from < minute) ?? EVEN;
}

/** The energy a minute takes, out of a hundred. */
const DRAIN: Record<Effort, number> = { push: 0.95, balanced: 0.55, rest: 0.2 };
/** Below this, trying harder does not help any more. */
export const WORN = 30;

function drained(match: Timed, minute: number): number {
  const from = match.involvement === "substitute" ? match.enterMinute : 0;
  const to = Math.min(minute, match.exitMinute ?? minute);
  let sum = 0;
  for (let at = from + 1; at <= to; at++) sum += DRAIN[approachAt(match, at).effort];
  return sum;
}

/** What is left in the legs at this minute, out of a hundred. A tired week starts lower. */
export function legsAt(match: Timed, energy: number, minute: number): number {
  const from = match.involvement === "substitute" ? match.enterMinute : 0;
  const to = Math.min(minute, match.exitMinute ?? minute);
  let legs = 55 + 0.45 * energy;
  const drink = (at: number) => {
    const had = match.drinks.filter((when) => (at === from ? when <= from : when === at)).length;
    legs = Math.min(100, legs + had * DRINK_GIVES);
  };
  drink(from);
  for (let at = from + 1; at <= to; at++) {
    legs = Math.max(0, legs - DRAIN[approachAt(match, at).effort]);
    drink(at);
  }
  return Math.round(legs);
}

/** What an energy drink puts back, and how many a stomach can take in one match. */
export const DRINK_GIVES = 20;
export const MOST_DRINKS = 2;

/** Tired legs count against every decision. */
export const legsModifier = (legs: number): number => (legs < 15 ? -2 : legs < WORN ? -1 : 0);

/** What the match took out of the player, next to the same minutes at an even pace. */
export function effortSpent(match: Timed, until: number): number {
  const even = drained({ ...match, ways: [] }, until);
  return even === 0 ? 1 : drained(match, until) / even;
}

/** Who gets forward, for whom attacking more means being in more attacks. */
export type Zone = "front" | "back" | "goal";

interface Change {
  /** Goals of ours that would not have come, and that would have been missed. */
  more: { ours: number; theirs: number; moments: number };
  fewer: { ours: number; theirs: number; moments: number };
}

/** How the way of playing changes what is to come: chances from 0 to 1 for each thing. */
function changeFor({ stance, effort }: Approach, legs: number, zone: Zone): Change {
  const more = { ours: 0, theirs: 0, moments: 0 };
  const fewer = { ours: 0, theirs: 0, moments: 0 };
  const forward = zone === "front";
  if (stance === "attack") {
    more.ours += 0.14;
    more.theirs += 0.17;
    if (forward) more.moments += 0.5;
    else more.moments += 0.2;
  }
  if (stance === "defend") {
    fewer.ours += 0.2;
    fewer.theirs += 0.2;
    if (forward) fewer.moments += 0.3;
    else more.moments += 0.35;
  }
  // Nobody pushes on when there is nothing left.
  if (effort === "push" && legs >= WORN) {
    more.ours += 0.05;
    fewer.theirs += 0.1;
    more.moments += 0.4;
  }
  if (effort === "rest" || legs < WORN) {
    fewer.ours += 0.08;
    more.theirs += 0.07;
    fewer.moments += 0.3;
  }
  return { more, fewer };
}

/** The most that can be taken away: there is always something left to play for. */
const MOST_FEWER = 0.6;

/**
 * The stronger side has more of the ball. A forward sees less of it against a better team and more
 * against a poor one, and at the back it is the other way round.
 */
function withRival({ more, fewer }: Change, rival: Rival, zone: Zone): Change {
  const busier = zone === "front" ? -rival : rival;
  return {
    more: { ...more, moments: more.moments + Math.max(0, busier) * 0.35 },
    fewer: {
      ...fewer,
      moments: Math.min(MOST_FEWER, fewer.moments + Math.max(0, -busier) * 0.3),
    },
  };
}

/** Whether something that was on the cards for this minute happens, the way it is being played. */
export function happens(
  entry: Entry,
  approach: Approach,
  legs: number,
  zone: Zone,
  own: "home" | "away",
  rival: Rival = 0,
): boolean {
  const { luck, extra = false } = entry;
  if (luck === undefined || (entry.kind !== "goal" && entry.kind !== "moment")) return true;
  const what = entry.kind === "moment" ? "moments" : entry.side === own ? "ours" : "theirs";
  const { more, fewer } = withRival(changeFor(approach, legs, zone), rival, zone);
  return extra ? luck < more[what] : luck >= fewer[what];
}
