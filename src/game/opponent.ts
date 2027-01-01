import { getTeam, isNation } from "./national/nations";
import type { Save } from "./state";
import { ratingIn } from "./world";

/**
 * How good the other side is, from -1 to 1, and what it changes in what the player does: 0 is an
 * even match between small clubs. Most of it is the distance between the two teams. The rest is
 * the level they play at, because an even match at the top is still against better players.
 */
export type Rival = number;

/** A gap of this many rating points is as wide as it matters. */
const GAP = 30;
/** The level where most careers begin, and how many points above it count as one. */
const MODEST = 50;
const CLIMB = 160;

export const rivalFrom = (own: number, theirs: number): Rival =>
  Math.max(-1, Math.min(1, (theirs - own) / GAP + (theirs - MODEST) / CLIMB));

/** The other side in the match being played, or 0 if there is none. */
export function rivalOf({ match, clubStates }: Pick<Save, "match" | "clubStates">): Rival {
  if (!match) return 0;
  const [home, away] = [match.homeId, match.awayId].map((id) =>
    isNation(id) ? getTeam(id).rating : ratingIn(clubStates, id),
  );
  return match.playerSide === "home" ? rivalFrom(home!, away!) : rivalFrom(away!, home!);
}

/** Goals and assists in a match that nobody would worry about, and that everybody would. */
const WORRIES = { from: 0.5, to: 1.3 };
/** After so few matches nobody has noticed yet. */
const NOTICED = 5;

/**
 * How closely the player is marked, from 0 to 1, for what he has scored and set up this season
 * and in the last. Word gets round.
 */
export function marking({ stats, history }: Pick<Save, "stats" | "history">): number {
  const last = history.at(-1);
  const matches = stats.appearances + (last?.appearances ?? 0);
  if (matches < NOTICED) return 0;
  const made = stats.goals + stats.assists + (last ? last.goals + last.assists : 0);
  const { from, to } = WORRIES;
  return Math.max(0, Math.min(1, (made / matches - from) / (to - from)));
}

/** What a roll has to beat goes up or down by this much. */
export const harderBy = (rival: Rival): number => Math.round(rival * 2) || 0;
