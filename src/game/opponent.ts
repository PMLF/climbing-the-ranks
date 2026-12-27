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

/** What a roll has to beat goes up or down by this much. */
export const harderBy = (rival: Rival): number => Math.round(rival * 2) || 0;
