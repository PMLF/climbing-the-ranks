import { createRng, hashSeed } from "./rng";
import { clubsInDivision, COUNTRIES, getCountry, type Club, type CountryId } from "./world";

/**
 * Three clubs from the lowest league of the country the player chose to start in. They stay the
 * same while a career is being set up, and are others the next time.
 */
export function clubOffers(seed: number, country: CountryId, position: string): Club[] {
  const rng = createRng(hashSeed("offers", seed, country, position));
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
