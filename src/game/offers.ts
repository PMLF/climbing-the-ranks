import { createRng, hashSeed } from "./rng";
import { CLUBS, clubsInDivision, COUNTRIES, type Club, type CountryId } from "./world";

const HOME_COUNTRY: Record<string, CountryId> = {
  England: "ENG",
  Spain: "ESP",
  Italy: "ITA",
  Portugal: "POR",
};

/**
 * Three clubs that would take a 17-year-old: all from second divisions, one in the
 * player's own country if there is one. The same player gets the same offers.
 */
export function clubOffers(name: string, nationality: string, position: string): Club[] {
  const rng = createRng(hashSeed("offers", name.trim().toLowerCase(), nationality, position));
  const offers: Club[] = [];
  const home = HOME_COUNTRY[nationality];
  if (home) offers.push(rng.pick(clubsInDivision(home, 2)));
  const others = rng.shuffle(COUNTRIES.map((country) => country.id).filter((id) => id !== home));
  for (const country of others) {
    if (offers.length >= 3) break;
    offers.push(rng.pick(clubsInDivision(country, 2)));
  }
  return offers.slice(0, 3);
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
