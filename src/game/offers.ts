import { createRng, hashSeed } from "./rng";
import { CLUBS, clubsInDivision, COUNTRIES, type Club, type CountryId } from "./world";

/**
 * Three second-division clubs from the country the player chose to start in. The same
 * player gets the same offers for the same country.
 */
export function clubOffers(name: string, country: CountryId, position: string): Club[] {
  const rng = createRng(hashSeed("offers", name.trim().toLowerCase(), country, position));
  return rng.shuffle(clubsInDivision(country, 2)).slice(0, 3);
}

/** Every club, grouped for a picker: country then division. */
export function clubChoices(): { label: string; clubs: Club[] }[] {
  const groups: { label: string; clubs: Club[] }[] = [];
  for (const country of COUNTRIES) {
    for (const division of [1, 2] as const) {
      groups.push({
        label: `${country.name}: ${division === 1 ? country.firstDivision : country.secondDivision}`,
        clubs: CLUBS.filter((club) => club.country === country.id && club.division === division),
      });
    }
  }
  return groups;
}
