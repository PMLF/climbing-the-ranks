import { CHAMPIONS_CUP, EUROPA_CUP, buildTable, type Season } from "./competitions";
import { createRng, hashSeed } from "./rng";
import {
  CLUBS,
  COUNTRIES,
  clubsInDivision,
  divisionId,
  getClub,
  getCountry,
  type ClubStates,
  type CountryId,
  type Europe,
  type SuperCups,
} from "./world";

/** What happens between one season and the next. */

/** Clubs going up and down between the divisions each season. */
export const PROMOTION_PLACES = 2;

export function tableOf(season: Season, states: ClubStates, country: CountryId, division: 1 | 2) {
  const id = divisionId(country, division);
  return buildTable(
    clubsInDivision(country, division, states).map((club) => club.id),
    season.fixtures.filter((fixture) => fixture.competition === id),
    season.results,
  );
}

export type Zone = "champion" | "champions" | "europa" | "promotion" | "relegation" | null;

/**
 * What each position of a table is worth. In a first division: the title, the Champions
 * Cup (1st and 2nd), the Europa Cup (3rd and the cup winner, or 4th if the cup winner is
 * already in the top three) and relegation.
 */
export function zonesFor(clubIds: string[], division: 1 | 2, cupWinner: string | null): Zone[] {
  const topThree = clubIds.slice(0, 3);
  return clubIds.map((id, index): Zone => {
    if (index === 0) return "champion";
    if (division === 2) return index < PROMOTION_PLACES ? "promotion" : null;
    if (index === 1) return "champions";
    if (index === 2) return "europa";
    if (cupWinner && !topThree.includes(cupWinner) && id === cupWinner) return "europa";
    if (cupWinner && topThree.includes(cupWinner) && index === 3) return "europa";
    return index >= clubIds.length - PROMOTION_PLACES ? "relegation" : null;
  });
}

/** A country's European places from its final first-division table and cup winner. */
export function europeanPlaces(
  table: string[],
  cupWinner: string,
): { champions: string[]; europa: string[] } {
  const [first = "", second = "", third = "", fourth = ""] = table;
  const alreadyIn = [first, second, third].includes(cupWinner);
  return { champions: [first, second], europa: [third, alreadyIn ? fourth : cupWinner] };
}

export interface NextWorld {
  clubs: ClubStates;
  europe: Europe;
  superCups: SuperCups;
  promoted: string[];
  relegated: string[];
}

/** Works out next season from a finished one: movement, ratings, Europe and super cups. */
export function nextWorld(season: Season, states: ClubStates, seed: number): NextWorld {
  const europe: Europe = { champions: [], europa: [] };
  const superCups: SuperCups = {};
  const promoted: string[] = [];
  const relegated: string[] = [];
  for (const country of COUNTRIES) {
    const first = tableOf(season, states, country.id, 1).map((row) => row.clubId);
    const second = tableOf(season, states, country.id, 2).map((row) => row.clubId);
    const cupWinner = season.winners[`cup-${country.id}`] ?? (first[0] as string);
    const places = europeanPlaces(first, cupWinner);
    europe.champions.push(...places.champions);
    europe.europa.push(...places.europa);
    const champion = first[0] as string;
    superCups[`super-${country.id}`] = [
      champion,
      cupWinner === champion ? (first[1] as string) : cupWinner,
    ];
    relegated.push(...first.slice(-PROMOTION_PLACES));
    promoted.push(...second.slice(0, PROMOTION_PLACES));
  }
  const champions = season.winners[CHAMPIONS_CUP];
  const europa = season.winners[EUROPA_CUP];
  if (champions && europa) superCups["super-europe"] = [champions, europa];

  const clubs: ClubStates = {};
  for (const club of CLUBS) {
    const now = states[club.id] ?? { division: club.division, rating: club.rating };
    const up = promoted.includes(club.id);
    const down = relegated.includes(club.id);
    const drift = createRng(hashSeed(seed, "drift", club.id)).int(-2, 2);
    const strength = getCountry(club.country).strength;
    clubs[club.id] = {
      division: up ? 1 : down ? 2 : now.division,
      rating: Math.max(
        strength - 26,
        Math.min(strength + 14, now.rating + drift + (up ? 4 : down ? -4 : 0)),
      ),
    };
  }
  return { clubs, europe, superCups, promoted, relegated };
}

/** Clubs that come in for the player in the summer, judged on how good they have been. */
export function transferOffers(
  seed: number,
  ownClubId: string,
  states: ClubStates,
  player: { overall: number; averageRating: number; appearances: number; reputation: number },
): string[] {
  const showing =
    player.appearances >= 5 ? Math.max(-4, Math.min(8, (player.averageRating - 6.5) * 6)) : -3;
  const level = player.overall + showing + player.reputation / 20;
  const interested = CLUBS.filter((club) => {
    const rating = states[club.id]?.rating ?? club.rating;
    return club.id !== ownClubId && rating >= level - 3 && rating <= level + 9;
  }).map((club) => getClub(club.id).id);
  const rng = createRng(hashSeed(seed, "offers"));
  return rng.shuffle(interested).slice(0, player.appearances >= 5 ? 3 : 1);
}
