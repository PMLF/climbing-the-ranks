import type { Rival } from "./opponent";
import type { MatchState } from "./state";

/**
 * How the player goes about a match: how far forward, and how hard. Both can be changed while
 * it runs. They change how much happens at either end, how often the player is in it, and how
 * long the legs last. In the middle on both, the match is the one that was simulated, with the
 * player in place of the part of it that was his (`HIS_PART`).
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
export type Zone = "front" | "middle" | "back" | "goal";

const isForward = (zone: Zone) => zone === "front" || zone === "middle";

interface Change {
  /** Goals of ours that would not have come, and that would have been missed. */
  more: { ours: number; theirs: number; moments: number };
  fewer: { ours: number; theirs: number; moments: number };
}

/** How the way of playing changes what is to come: chances from 0 to 1 for each thing. */
function changeFor({ stance, effort }: Approach, legs: number, zone: Zone): Change {
  const more = { ours: 0, theirs: 0, moments: 0 };
  const fewer = { ours: 0, theirs: 0, moments: 0 };
  const forward = isForward(zone);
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

interface State {
  lead: number;
  marked: number;
}

/** The most that can be taken away: there is always something left to play for. */
const MOST_FEWER = 0.8;

/**
 * The part of a side's goals that goes through the player while he is on the pitch. The match was
 * worked out for the whole team, so these do not come by themselves: he scores them or sets them
 * up, or they are missed. In goal it is the part of what the other side gets that is his to stop.
 */
const HIS_PART: Record<Zone, { ours: number; theirs: number }> = {
  front: { ours: 0.45, theirs: 0 },
  middle: { ours: 0.35, theirs: 0 },
  back: { ours: 0.15, theirs: 0 },
  goal: { ours: 0, theirs: 0.6 },
};

/** How many fewer moments a forward gets against the best side there is. */
const FEWER_AGAINST = 0.65;
/** And when everybody on the other side is watching him. */
const FEWER_MARKED = 0.6;

/** What being ahead does: the others come out for a goal, and there is less need of one more. */
const AHEAD = { theirs: 0.12, moments: 0.12, most: 3 };

/**
 * The stronger side has more of the ball. A forward sees less of it against a better team and more
 * against a poor one, and at the back it is the other way round.
 */
function withRival(
  { more, fewer }: Change,
  rival: Rival,
  zone: Zone,
  { lead, marked }: State,
): Change {
  const busier = isForward(zone) ? -rival : rival;
  const ahead = Math.min(AHEAD.most, Math.max(0, lead));
  const spare = isForward(zone) ? Math.max(0, ahead - 1) * AHEAD.moments : 0;
  const his = HIS_PART[zone];
  const less = (by: number) => Math.min(MOST_FEWER, by);
  return {
    more: {
      ...more,
      theirs: more.theirs + ahead * AHEAD.theirs,
      moments: more.moments + Math.max(0, busier) * 0.35,
    },
    fewer: {
      ours: less(fewer.ours + his.ours),
      theirs: less(fewer.theirs + his.theirs),
      moments: less(
        fewer.moments +
          Math.max(0, -busier) * FEWER_AGAINST +
          spare +
          (isForward(zone) ? marked : 0) * FEWER_MARKED,
      ),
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
  /** How many goals his side is ahead by then, and how closely he is marked. */
  { lead = 0, marked = 0 }: Partial<State> = {},
): boolean {
  const { luck, extra = false } = entry;
  if (luck === undefined || (entry.kind !== "goal" && entry.kind !== "moment")) return true;
  const what = entry.kind === "moment" ? "moments" : entry.side === own ? "ours" : "theirs";
  const { more, fewer } = withRival(changeFor(approach, legs, zone), rival, zone, { lead, marked });
  return extra ? luck < more[what] : luck >= fewer[what];
}
