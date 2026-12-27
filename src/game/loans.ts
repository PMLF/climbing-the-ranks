import { ownClub, yearsLeft } from "./contracts";
import { overallRating } from "./player";
import { createRng, hashSeed } from "./rng";
import type { Save } from "./state";
import { clubIn, leagueClubs, parentOf, ratingIn, tooOldFor, type ClubStates } from "./world";

/**
 * A season, or half of one, at a smaller club. The player's own club keeps the contract and
 * goes on paying it, and has him back in the summer.
 */

/** Clubs lend out the young, to play. */
const OLDEST = 22;
/** Whoever starts this often in a season is needed where he is. */
const NEEDED = 20;

/** Whether the club would let the player go for a while. `share` is how much of the season has gone. */
export function mayGoOnLoan(save: Save, { age = save.player.age, share = 1 } = {}): boolean {
  if (age > OLDEST || yearsLeft(save) <= 0) return false;
  const short = ratingIn(save.clubStates, ownClub(save)) - overallRating(save.player);
  return short > -4 && (save.loan !== null || save.stats.starts < NEEDED * share);
}

/** Smaller clubs where the player would be in the team most weeks, those of the same country first. */
export function loanClubs(save: Save, states: ClubStates, age: number, but: string[]): string[] {
  const own = clubIn(states, ownClub(save));
  const level = overallRating(save.player);
  const rng = createRng(hashSeed(save.seed, "loan", save.season, save.week));
  const fitting = leagueClubs(states).filter(
    (club) =>
      club.id !== own.id &&
      !but.includes(club.id) &&
      !tooOldFor(club.id, age) &&
      // A reserve team plays for its own club.
      !parentOf(club.id) &&
      club.rating <= own.rating - 3 &&
      Math.abs(club.rating - level) <= 5 &&
      // He could not play against his own club.
      (club.country !== own.country || club.division !== own.division),
  );
  const near = (club: { country: string }) => Number(club.country !== own.country);
  return rng
    .shuffle(fitting)
    .sort((a, b) => near(a) - near(b))
    .slice(0, 2)
    .map((club) => club.id);
}
