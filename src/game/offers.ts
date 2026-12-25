import { createRng, hashSeed } from "./rng";
import { clubsInDivision, COUNTRIES, getCountry, type Club, type CountryId } from "./world";

/**
 * Three clubs from the lowest league of the country the player chose to start in. The same
 * player gets the same offers for the same country.
 */
export function clubOffers(name: string, country: CountryId, position: string): Club[] {
  const rng = createRng(hashSeed("offers", name.trim().toLowerCase(), country, position));
  return rng.shuffle(clubsInDivision(country, getCountry(country).divisions.length)).slice(0, 3);
}

/** Every club, grouped for a picker: country then division. */
export function clubChoices(): { label: string; clubs: Club[] }[] {
  return COUNTRIES.flatMap((country) =>
    country.divisions.map(({ name, tier }) => ({
      label: name,
      clubs: clubsInDivision(country.id, tier),
    })),
  );
}
