import type { SetPiece } from "./moments";
import { nationOf } from "./national/nations";
import { overallRating, type Attribute } from "./player";
import { createRng, hashSeed } from "./rng";
import { holderKey } from "./staff";
import { newTakers, type MatchState, type Save, type Standing } from "./state";
import { ratingIn } from "./world";

/**
 * Who takes penalties and free kicks. It is a place in the team, and it has to be earned:
 * by playing, by striking a ball better than the others at the club, and by the manager's
 * trust. It can be lost, and at a new club it starts again.
 */

export const SET_PIECES: readonly SetPiece[] = ["penalties", "freeKicks"];

export const SET_PIECE_NAMES: Record<SetPiece, string> = {
  penalties: "Penalties",
  freeKicks: "Free kicks",
};
export const STANDING_NAMES: Record<Standing, string> = {
  none: "Not on the list",
  second: "Second choice",
  first: "First choice",
};

/** What each asks for most: nerve from the spot, and feet from further out. */
const SKILL: Record<SetPiece, Attribute> = { penalties: "composure", freeKicks: "technique" };

/** What it takes: starts for the club, the manager's opinion, and the level next to the club's. */
const ASKS = {
  second: { starts: 10, trust: 0, level: -4 },
  first: { starts: 25, trust: 15, level: 2 },
} as const;

/** How often one comes up in a match for someone who starts it. The second only gets those the first cannot take. */
const OFTEN: Record<SetPiece, Record<Standing, number>> = {
  penalties: { none: 0, second: 0.02, first: 0.12 },
  freeKicks: { none: 0, second: 0.05, first: 0.22 },
};
/** Somebody who comes on is only there for part of it. */
const AS_SUBSTITUTE = 0.35;

/** Weeks before the list changes again. */
const SETTLED = 6;
/** This many penalties missed in a row, and somebody else has a go. */
const MISSES = 2;
/** The manager has given up on someone he likes this little. */
const FALLEN_OUT = -20;
/** Someone who has played this often for the country can be first there too. */
const CAPS = 15;

const weekOf = (save: Save): number => save.season * 41 + save.week;
const trustOf = (save: Save): number => save.relationships[holderKey(save, "coach")] ?? 0;

/** The next place up, or null at the top. */
const above = (standing: Standing): "second" | "first" | null =>
  standing === "none" ? "second" : standing === "second" ? "first" : null;

/** What is still missing for the next place up, in words. Empty when it has been earned. */
export function missingFor(save: Save, piece: SetPiece): string[] {
  const next = above(save.takers[piece]);
  if (!next) return [];
  const { starts, trust, level } = ASKS[next];
  const skill = SKILL[piece];
  const missing: string[] = [];
  const left = starts - save.takers.starts;
  if (left > 0) missing.push(`${left} more ${left === 1 ? "start" : "starts"} for the club`);
  if (trustOf(save) < trust || save.tags.includes("coach-doubts")) {
    missing.push("more trust from the manager");
  }
  // The same scale as a club's rating.
  if (save.player.attributes[skill] * 4 + 12 < ratingIn(save.clubStates, save.clubId) + level) {
    missing.push(`better ${skill}`);
  }
  return missing;
}

/** Where the player stands for this match. A country has its own takers, who play for big clubs. */
export function standingIn(save: Save, piece: SetPiece, international: boolean): Standing {
  const standing = save.takers[piece];
  if (save.player.position === "GK") return "none";
  if (!international) return standing;
  if (standing !== "first") return "none";
  const good = overallRating(save.player) >= nationOf(save.player.nationality).rating;
  return good && save.national.caps >= CAPS ? "first" : "second";
}

/** The same for a shoot-out, where being written down by the manager of the country counts too. */
export function shootOutStanding(save: Save, international: boolean): Standing {
  const standing = standingIn(save, "penalties", international);
  const listed = international && save.tags.includes("nt-penalties");
  return standing === "none" && listed ? "second" : standing;
}

export const chanceOf = (piece: SetPiece, standing: Standing, starts: boolean): number =>
  OFTEN[piece][standing] * (starts ? 1 : AS_SUBSTITUTE);

/** After a match for the club: one more start, and how the penalties went. */
export function afterMatch(draft: Save, match: MatchState): void {
  const { takers } = draft;
  if (match.involvement === "started") takers.starts += 1;
  for (const { momentId, scored } of match.timeline) {
    if (momentId === "penalty" && scored !== undefined)
      takers.missed = scored ? 0 : takers.missed + 1;
  }
}

/** The scene in which someone who is second can ask to be first. */
const ASKING: Record<SetPiece, string> = {
  penalties: "penalty-argument",
  freeKicks: "free-kick-argument",
};
const ASK_AFTER = 3;

/** Puts the player in another place on the list. */
export function stand(draft: Save, piece: SetPiece, standing: Standing): void {
  draft.takers[piece] = standing;
  draft.takers.since = weekOf(draft);
  if (piece === "penalties") draft.takers.missed = 0;
  const eventId = ASKING[piece];
  // There is nothing to ask for any more, unless they are second now.
  draft.scheduled = draft.scheduled.filter((entry) => entry.eventId !== eventId);
  if (standing !== "second" || draft.everSeen.includes(eventId)) return;
  draft.scheduled.push({
    eventId,
    week: draft.week + ASK_AFTER,
    cast: {},
    clubId: draft.clubId,
  });
}

/** Nobody at a new club has seen you take one. */
export function startAgain(draft: Save): void {
  for (const piece of SET_PIECES) stand(draft, piece, "none");
  draft.takers = newTakers();
}

/** "Penalties: first choice". */
export const takerNote = ({ piece, standing }: { piece: SetPiece; standing: Standing }): string =>
  `${SET_PIECE_NAMES[piece]}: ${STANDING_NAMES[standing].toLowerCase()}`;

export interface TakerNews {
  piece: SetPiece;
  standing: Standing;
  /** What the manager says about it. */
  text: string;
}

/** At the end of a week the manager looks at the list. One change at a time, and not every week. */
export function reviewTakers(draft: Save): TakerNews | null {
  if (draft.player.position === "GK" || draft.injuredUntil >= draft.week) return null;
  const { takers } = draft;
  if (takers.since > 0 && weekOf(draft) - takers.since < SETTLED) return null;
  const change = (piece: SetPiece, standing: Standing, why: keyof (typeof WORDS)[SetPiece]) => {
    stand(draft, piece, standing);
    const rng = createRng(hashSeed(draft.seed, "takers", piece, weekOf(draft)));
    return { piece, standing, text: rng.pick(WORDS[piece][why]) };
  };
  const fallenOut = trustOf(draft) <= FALLEN_OUT;
  for (const piece of SET_PIECES) {
    const standing = takers[piece];
    if (standing === "none") continue;
    const down = standing === "first" ? "second" : "none";
    if (piece === "penalties" && standing === "first" && takers.missed >= MISSES) {
      return change(piece, down, "missed");
    }
    if (fallenOut) return change(piece, down, "fallenOut");
  }
  if (fallenOut) return null;
  for (const piece of SET_PIECES) {
    const next = above(takers[piece]);
    if (next && missingFor(draft, piece).length === 0) return change(piece, next, next);
  }
  return null;
}

const WORDS: Record<
  SetPiece,
  Record<"second" | "first" | "missed" | "fallenOut", readonly string[]>
> = {
  penalties: {
    second: [
      "I have put you second on penalties. If he is off the pitch, you do not look around. You take the ball.",
      "Stay calm like that and you can have the second place on penalties. It is on the sheet from today.",
      "Somebody has to be next in line from the spot. I wrote your name before I had finished thinking.",
    ],
    first: [
      "Penalties are yours from now on. I have told the others, so there is nothing to discuss.",
      "From this week, if there is a penalty, you take it. Not whoever fancies it. You.",
      "I have moved your name to the top of the penalty list. You have earned that.",
    ],
    missed: [
      "Two in a row. Somebody else takes the next one. It is not a punishment, it is a rest.",
      "I am giving the penalties to somebody else for a while. You know why. Your turn comes again.",
    ],
    fallenOut: [
      "I have changed the penalty list. You will see it on the board.",
      "Penalties are for people I can count on. I have moved your name down.",
    ],
  },
  freeKicks: {
    second: [
      "You have a good strike on you. You are second on free kicks, so stay behind on Thursdays.",
      "If our man is not out there on Saturday, the free kicks near the box are yours.",
      "I have watched you hit them after training. Second on free kicks, from this week.",
    ],
    first: [
      "Free kicks around the box are yours. The others can stand there and point, but you hit them.",
      "Nobody here hits a dead ball better. From now on, you take them.",
      "I have told the lads to leave the ball alone when there is a free kick. It is yours.",
    ],
    missed: ["Somebody else takes the next free kick."],
    fallenOut: [
      "I want somebody else over the free kicks. It is on the board.",
      "You are not first in line for the free kicks any more. Work, and we will see.",
    ],
  },
};
