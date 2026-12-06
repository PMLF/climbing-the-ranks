/**
 * The fixed world: four countries, each with a first and second division of 10 clubs.
 * It is identical in every save. Countries and cities are real; clubs are fictional.
 *
 * Leagues are not equally strong (as in real life): a country's `strength` sets the
 * rating of its clubs. Within a division, clubs are listed strongest first.
 * NOTE: club names still need a manual check against real clubs before any release.
 */

/** Seed of the fixed world. Club people are made from it, so they are the same in every save. */
export const WORLD_SEED = 1998;

export type CountryId = "ENG" | "ESP" | "ITA" | "POR";

export interface Country {
  id: CountryId;
  name: string;
  /** Rating of an average first-division club. Higher means a stronger league. */
  strength: number;
  firstDivision: string;
  secondDivision: string;
  cup: string;
}

export interface Club {
  id: string;
  name: string;
  country: CountryId;
  division: 1 | 2;
  /** Overall team quality, roughly 40 to 90. */
  rating: number;
}

export const COUNTRIES: readonly Country[] = [
  {
    id: "ENG",
    name: "England",
    strength: 76,
    firstDivision: "English First Division",
    secondDivision: "English Second Division",
    cup: "English Cup",
  },
  {
    id: "ESP",
    name: "Spain",
    strength: 72,
    firstDivision: "Spanish First Division",
    secondDivision: "Spanish Second Division",
    cup: "Spanish Cup",
  },
  {
    id: "ITA",
    name: "Italy",
    strength: 69,
    firstDivision: "Italian First Division",
    secondDivision: "Italian Second Division",
    cup: "Italian Cup",
  },
  {
    id: "POR",
    name: "Portugal",
    strength: 60,
    firstDivision: "Portuguese First Division",
    secondDivision: "Portuguese Second Division",
    cup: "Portuguese Cup",
  },
];

/** Club names by country, first division then second, strongest first. */
const CLUB_NAMES: Record<CountryId, { first: string[]; second: string[] }> = {
  ENG: {
    first: [
      "Lincoln Athletic",
      "Exeter Royals",
      "Chester Borough",
      "Durham Wanderers",
      "Winchester Rovers",
      "Canterbury Albion",
      "Lancaster Town",
      "Salisbury Athletic",
      "Carlisle Rangers",
      "Gloucester Harriers",
    ],
    second: [
      "Hereford Borough",
      "Wakefield Athletic",
      "Stafford Royals",
      "Bath Wanderers",
      "Truro Rovers",
      "Ripon Town",
      "Wells Albion",
      "Ely Athletic",
      "Lichfield Borough",
      "Worcester Harriers",
    ],
  },
  ESP: {
    first: [
      "Real Segovia",
      "Unión Salamanca",
      "Atlético Burgos",
      "Deportivo Cuenca",
      "Real Ávila",
      "Racing Soria",
      "Huesca Pirineos",
      "Club León Norte",
      "Real Cáceres",
      "Unión Teruel",
    ],
    second: [
      "Deportivo Badajoz",
      "Atlético Lugo",
      "Real Ourense",
      "Racing Jaén",
      "Unión Almería",
      "Sporting Castellón",
      "Club Zamora",
      "Real Palencia",
      "Atlético Guadalajara",
      "Deportivo Toledo",
    ],
  },
  ITA: {
    first: [
      "Unione Asti",
      "Atletico Lodi",
      "Virtus Pavia",
      "Calcio Viterbo",
      "Sporting Rieti",
      "Pro Pesaro",
      "Audace Teramo",
      "Ardita Savona",
      "Fortitudo Imola",
      "Olimpia Aosta",
    ],
    second: [
      "Virtus Bolzano",
      "Unione Mantova",
      "Atletico Benevento",
      "Calcio Latina",
      "Pro Lecco",
      "Audace Pistoia",
      "Sporting Foggia",
      "Ardita Cuneo",
      "Fortitudo Siena",
      "Olimpia Gorizia",
    ],
  },
  POR: {
    first: [
      "Atlético de Aveiro",
      "Desportivo de Viseu",
      "Leiria Vanguarda",
      "Évora Sport Clube",
      "União de Santarém",
      "Académico de Setúbal",
      "Torres Vedras Atlético",
      "Barcelos Desportivo",
      "Covilhã Montanha",
      "Peniche Marítimo",
    ],
    second: [
      "Tomar Templários",
      "Abrantes Sport",
      "Beja Planície",
      "Guarda Serra",
      "Bragança Nordeste",
      "Lamego Douro",
      "Portalegre Desportivo",
      "Elvas Fronteira",
      "Lagos Navegadores",
      "Sines Atlântico",
    ],
  },
};

/** Rating offsets from the division base, strongest club first. */
const FIRST_OFFSETS = [10, 7, 4, 2, 0, -2, -4, -6, -9, -12];
const SECOND_OFFSETS = [6, 4, 2, 1, 0, -1, -2, -3, -4, -6];
/** How much weaker a second division is than the first of the same country. */
const SECOND_DIVISION_GAP = 16;

function slug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildClubs(): Club[] {
  const clubs: Club[] = [];
  for (const country of COUNTRIES) {
    const names = CLUB_NAMES[country.id];
    names.first.forEach((name, index) => {
      clubs.push({
        id: slug(name),
        name,
        country: country.id,
        division: 1,
        rating: country.strength + (FIRST_OFFSETS[index] ?? 0),
      });
    });
    names.second.forEach((name, index) => {
      clubs.push({
        id: slug(name),
        name,
        country: country.id,
        division: 2,
        rating: country.strength - SECOND_DIVISION_GAP + (SECOND_OFFSETS[index] ?? 0),
      });
    });
  }
  return clubs;
}

export const CLUBS: readonly Club[] = buildClubs();

const clubById = new Map(CLUBS.map((club) => [club.id, club]));

export function getClub(id: string): Club {
  const club = clubById.get(id);
  if (!club) throw new Error(`Unknown club: ${id}`);
  return club;
}

export function getCountry(id: CountryId): Country {
  const country = COUNTRIES.find((entry) => entry.id === id);
  if (!country) throw new Error(`Unknown country: ${id}`);
  return country;
}

/** Division identifiers look like "ENG-1". */
export function divisionId(country: CountryId, division: 1 | 2): string {
  return `${country}-${division}`;
}

export function clubsInDivision(country: CountryId, division: 1 | 2): Club[] {
  return CLUBS.filter((club) => club.country === country && club.division === division);
}

export function clubsInCountry(country: CountryId): Club[] {
  return CLUBS.filter((club) => club.country === country);
}

export function divisionName(country: CountryId, division: 1 | 2): string {
  const entry = getCountry(country);
  return division === 1 ? entry.firstDivision : entry.secondDivision;
}

/**
 * Who enters the continental competitions: the strongest clubs of each country's first
 * division. Only the top 2 reach the main competition and places 3 and 4 the second,
 * so few clubs qualify and the competitions stay balanced. Chosen when a save is created.
 */
export function chooseQualifiers(): { main: string[]; shield: string[] } {
  const main: string[] = [];
  const shield: string[] = [];
  for (const country of COUNTRIES) {
    const ranked = clubsInDivision(country.id, 1).sort((a, b) => b.rating - a.rating);
    main.push(...ranked.slice(0, 2).map((club) => club.id));
    shield.push(...ranked.slice(2, 4).map((club) => club.id));
  }
  return { main, shield };
}
