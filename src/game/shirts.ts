import { isCaptain } from "./captaincy";
import { pushFeed } from "./feed";
import { overallRating, type Position } from "./player";
import { createRng, hashSeed } from "./rng";
import type { Save } from "./state";
import { ratingIn } from "./world";

/**
 * The number on the player's back. A boy gets what is left over; the more he is worth to the
 * club and in the game, the better the numbers he is offered, until he can have any of them.
 */

/** What a number says about its owner: left over, in the squad, in the team, or his to take. */
export type Rank = 0 | 1 | 2 | 3;

/** The numbers each position is known for, the best first. */
const KNOWN_FOR: Record<Position, readonly number[]> = {
  GK: [1, 13, 25],
  RB: [2, 22, 12],
  LB: [3, 5, 23],
  CB: [4, 5, 3],
  CDM: [6, 5, 14],
  CM: [8, 6, 10],
  CAM: [10, 8, 20],
  RW: [7, 11, 17],
  LW: [11, 7, 17],
  ST: [9, 10, 19],
};

/** Those a first-team squad wears. */
const SQUAD = Array.from({ length: 30 }, (_, index) => index + 1);
/** This many matches in a season, and it is his team too. */
const REGULAR = 25;

/** Careers from before there was a choice wear the number of the position. */
export const shirtOf = (save: Pick<Save, "shirt" | "player">): number =>
  save.shirt ?? nationalShirt(save.player.position);

/** With the national team everybody wears a number of the eleven. */
export const nationalShirt = (position: Position): number => KNOWN_FOR[position][0]!;

/** How good a number the player can ask for. */
export function shirtRank(save: Save): Rank {
  const { player, history, clubId } = save;
  if (history.length === 0) return 0;
  const above = overallRating(player) - ratingIn(save.clubStates, clubId);
  const known = player.reputation;
  if (isCaptain(save) || above >= 4 || (known >= 80 && above >= -2)) return 3;
  const base = above >= -3 || known >= 60 ? 2 : above >= -9 || known >= 30 ? 1 : 0;
  const last = history.at(-1)!;
  // A season in the team counts for more than what anybody thinks of him.
  const settled = last.clubId === clubId && last.appearances >= REGULAR;
  return Math.min(3, base + Number(settled)) as Rank;
}

const between = (from: number, to: number): number[] => SPAN.slice(from - 1, to);
const SPAN = Array.from({ length: 99 }, (_, index) => index + 1);

/** The numbers on offer at a club for a player of this rank, in order. Any of the squad's at the top. */
export function numbersFor(
  seed: number,
  clubId: string,
  position: Position,
  rank: Rank,
  season = 0,
): number[] {
  // Only a goalkeeper wears the 1.
  const free = (numbers: readonly number[]) =>
    numbers.filter((number) => number !== 1 || position === "GK");
  if (rank === 3) return free(SQUAD);
  const rng = createRng(hashSeed(seed, "shirt", clubId, season, rank));
  const known = KNOWN_FOR[position];
  const some =
    rank === 0
      ? [between(26, 45), between(46, 69), between(70, 99)].map((range) => rng.pick(range))
      : rank === 1
        ? rng.shuffle(between(12, 29)).slice(0, 3)
        : // Somebody else has one of the three he would like best.
          [
            ...rng.shuffle(known).slice(0, 2),
            rng.pick(between(12, 23).filter((number) => !known.includes(number))),
          ];
  return free(some).sort((a, b) => a - b);
}

/** What the player can choose from now. */
export const shirtChoices = (save: Save): number[] =>
  numbersFor(save.seed, save.clubId, save.player.position, save.shirtRank as Rank, save.season);

/** At a new club: a number on the peg, and the chance to ask for another of those going. */
export function newShirt(draft: Save): void {
  draft.shirtRank = shirtRank(draft);
  draft.shirt = shirtChoices(draft)[0]!;
  draft.shirtOpen = true;
}

/** In the summer: worth more than before, he may ask for a better one. */
export function reviewShirt(draft: Save): void {
  const rank = shirtRank(draft);
  draft.shirtOpen = draft.shirtOpen || rank > draft.shirtRank;
  draft.shirtRank = Math.max(rank, draft.shirtRank);
}

/** Takes one of the numbers on offer, or keeps the one he has. */
export function chooseShirt(save: Save, number: number): Save {
  if (!save.shirtOpen) return save;
  if (number !== shirtOf(save) && !shirtChoices(save).includes(number)) return save;
  const next: Save = { ...save, shirt: number, shirtOpen: false, unveiling: null };
  if (save.unveiling) {
    next.feed = [...save.feed];
    pushFeed(next, { type: "signing", ...save.unveiling, to: save.clubId, shirt: number });
  }
  return next;
}

/** Won a better one than he has. Returns what to tell him. */
export function earnShirt(draft: Save): string {
  draft.shirtRank = Math.max(2, draft.shirtRank);
  draft.shirtOpen = true;
  return "You may choose another number";
}

/** Has let somebody else have the one he wore. */
export function giveShirt(draft: Save): string {
  const old = shirtOf(draft);
  draft.shirtOpen = true;
  draft.shirtRank = Math.max(2, draft.shirtRank);
  draft.shirt = shirtChoices(draft).find((number) => number !== old)!;
  return `Number ${old} is not yours any more`;
}
