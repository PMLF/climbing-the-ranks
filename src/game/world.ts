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
  /** Three letters for the badge, from the place name. */
  short: string;
  /** Kit and badge colours, fixed for the club. */
  colors: { primary: string; secondary: string };
  pattern: KitPattern;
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

/**
 * Club names by country, first division then second, strongest first. They follow how
 * clubs are really named in each country (FC, SC, CD, União, Utd, CF, AC, US and so on).
 */
const CLUB_NAMES: Record<CountryId, { first: string[]; second: string[] }> = {
  ENG: {
    first: [
      "Lincoln Utd",
      "Exeter Rovers",
      "AFC Chester",
      "Durham Town",
      "Winchester Albion",
      "Canterbury Athletic",
      "Lancaster Wanderers",
      "Salisbury Borough",
      "Carlisle Rangers",
      "Gloucester County",
    ],
    second: [
      "Hereford Utd",
      "Wakefield Athletic",
      "Stafford Town",
      "AFC Bath",
      "Truro Rovers",
      "Ripon Albion",
      "Wells Borough",
      "Ely Utd",
      "Lichfield Wanderers",
      "Worcester County",
    ],
  },
  ESP: {
    first: [
      "Real Segovia CF",
      "UD Cuenca",
      "Atlético Ávila",
      "Deportivo Soria",
      "Racing Teruel",
      "SD Cáceres",
      "CF Ourense",
      "Real Palencia",
      "CD Guadalajara",
      "Unión Zamora",
    ],
    second: [
      "UD Ponferrada Sur",
      "CD Aranda",
      "SD Astorga",
      "CF Plasencia",
      "Racing Tudela",
      "Atlético Calatayud",
      "Deportivo Monzón",
      "Real Tomelloso",
      "CD Linares Norte",
      "UD Motril",
    ],
  },
  ITA: {
    first: [
      "AC Asti",
      "US Lodi",
      "Virtus Pavia",
      "SSC Viterbo",
      "Rieti Calcio",
      "FC Pesaro",
      "Unione Teramo",
      "AS Savona",
      "AC Imola",
      "US Aosta",
    ],
    second: [
      "Virtus Bolzano",
      "US Cuneo",
      "AS Gorizia",
      "AC Pistoia",
      "Unione Foligno",
      "AC Sulmona",
      "FC Tortona",
      "SSC Fano",
      "US Chieti Nord",
      "AS Cesenatico",
    ],
  },
  POR: {
    first: [
      "FC Évora",
      "SC Santarém",
      "União Setúbal",
      "CD Tomar",
      "GD Abrantes",
      "Académico Guarda",
      "Desportivo Bragança",
      "SC Peniche",
      "FC Lagos",
      "CF Mirandela",
    ],
    second: [
      "AD Beja",
      "UD Portalegre",
      "CD Elvas",
      "SC Lamego",
      "FC Sines",
      "CD Covilhã",
      "Atlético Barcelos",
      "União Viseu",
      "CD Montijo",
      "AD Lourinhã",
    ],
  },
};

/** Words that start or end a club name without being the place: dropped for short names. */
const NAME_FILLER = new Set([
  "fc",
  "cf",
  "sc",
  "cd",
  "ud",
  "sd",
  "gd",
  "ad",
  "ac",
  "as",
  "us",
  "ssc",
  "afc",
  "utd",
  "real",
  "atletico",
  "deportivo",
  "racing",
  "union",
  "unione",
  "virtus",
  "desportivo",
  "academico",
  "uniao",
  "town",
  "rovers",
  "albion",
  "athletic",
  "wanderers",
  "borough",
  "rangers",
  "county",
  "calcio",
  "norte",
  "sur",
  "nord",
]);

/** A colour pair for a kit and badge. Both are readable against each other. */
interface Palette {
  primary: string;
  secondary: string;
}

const PALETTES: readonly Palette[] = [
  { primary: "#c8102e", secondary: "#ffffff" },
  { primary: "#0b3d91", secondary: "#ffffff" },
  { primary: "#1b7f3b", secondary: "#ffffff" },
  { primary: "#f5c400", secondary: "#111111" },
  { primary: "#111111", secondary: "#ffffff" },
  { primary: "#7a1f3d", secondary: "#8ecae6" },
  { primary: "#f26a1b", secondary: "#111111" },
  { primary: "#10264d", secondary: "#e0b100" },
  { primary: "#6cb4ee", secondary: "#ffffff" },
  { primary: "#5b2a86", secondary: "#ffffff" },
  { primary: "#ffffff", secondary: "#c8102e" },
  { primary: "#1b7f3b", secondary: "#f5c400" },
  { primary: "#c8102e", secondary: "#111111" },
  { primary: "#0b3d91", secondary: "#c8102e" },
  { primary: "#0f766e", secondary: "#ffffff" },
  { primary: "#111111", secondary: "#c8102e" },
  { primary: "#7f1d1d", secondary: "#f5c400" },
  { primary: "#ffffff", secondary: "#0b3d91" },
  { primary: "#f5c400", secondary: "#0b3d91" },
  { primary: "#64748b", secondary: "#ffffff" },
];

export const KIT_PATTERNS = ["solid", "stripes", "hoops", "halves", "sash"] as const;
export type KitPattern = (typeof KIT_PATTERNS)[number];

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

/** The three letters on a badge: the first letters of the place in the name. */
export function shortName(name: string): string {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/\s+/)
    .filter((word) => !NAME_FILLER.has(word.toLowerCase()));
  const place = words[0] ?? name;
  return place.slice(0, 3).toUpperCase();
}

function buildClubs(): Club[] {
  const clubs: Club[] = [];
  for (const country of COUNTRIES) {
    const names = CLUB_NAMES[country.id];
    const entries = [
      ...names.first.map((name, index) => ({ name, division: 1 as const, index })),
      ...names.second.map((name, index) => ({ name, division: 2 as const, index })),
    ];
    for (const entry of entries) {
      const base =
        entry.division === 1
          ? country.strength + (FIRST_OFFSETS[entry.index] ?? 0)
          : country.strength - SECOND_DIVISION_GAP + (SECOND_OFFSETS[entry.index] ?? 0);
      clubs.push({
        id: slug(entry.name),
        name: entry.name,
        short: shortName(entry.name),
        colors: { primary: "", secondary: "" },
        pattern: "solid",
        country: country.id,
        division: entry.division,
        rating: base,
      });
    }
  }
  // Every club gets its own colours and pattern: no two clubs share both.
  return clubs.map((club, index) => ({
    ...club,
    colors: { ...(PALETTES[(index * 3) % PALETTES.length] as Palette) },
    pattern: KIT_PATTERNS[Math.floor(index / PALETTES.length) % KIT_PATTERNS.length] as KitPattern,
  }));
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

/** What changes about a club from season to season. */
export interface ClubState {
  division: 1 | 2;
  rating: number;
}
export type ClubStates = Record<string, ClubState>;

/** Where every club stands when a career begins. */
export function initialClubStates(): ClubStates {
  return Object.fromEntries(
    CLUBS.map((club) => [club.id, { division: club.division, rating: club.rating }]),
  );
}

/** A club as it is now: its fixed identity with this season's division and rating. */
export function clubIn(states: ClubStates, id: string): Club {
  return { ...getClub(id), ...states[id] };
}

export function clubsInDivision(
  country: CountryId,
  division: 1 | 2,
  states: ClubStates = initialClubStates(),
): Club[] {
  return CLUBS.filter((club) => club.country === country)
    .map((club) => clubIn(states, club.id))
    .filter((club) => club.division === division);
}

export function clubsInCountry(country: CountryId): Club[] {
  return CLUBS.filter((club) => club.country === country);
}

export function divisionName(country: CountryId, division: 1 | 2): string {
  const entry = getCountry(country);
  return division === 1 ? entry.firstDivision : entry.secondDivision;
}

export interface Europe {
  champions: string[];
  europa: string[];
}

/** The two clubs in each super cup, by competition id. */
export type SuperCups = Record<string, [string, string]>;

/** Each country's first division, strongest first. */
function strongest(country: CountryId): Club[] {
  return clubsInDivision(country, 1).sort((a, b) => b.rating - a.rating);
}

/**
 * Who plays in Europe in a career's first season, when there are no results yet: the two
 * strongest of each country go to the Champions Cup, the next two to the Europa Cup.
 */
export function initialEurope(): Europe {
  const champions: string[] = [];
  const europa: string[] = [];
  for (const country of COUNTRIES) {
    const ranked = strongest(country.id);
    champions.push(...ranked.slice(0, 2).map((club) => club.id));
    europa.push(...ranked.slice(2, 4).map((club) => club.id));
  }
  return { champions, europa };
}

/** The first season's super cups, again by strength. */
export function initialSuperCups(): SuperCups {
  const cups: SuperCups = {};
  const best: { champions: Club[]; europa: Club[] } = { champions: [], europa: [] };
  for (const country of COUNTRIES) {
    const [first, second, third] = strongest(country.id);
    if (first && second) cups[`super-${country.id}`] = [first.id, second.id];
    if (first) best.champions.push(first);
    if (third) best.europa.push(third);
  }
  const top = (clubs: Club[]) => [...clubs].sort((a, b) => b.rating - a.rating)[0];
  const holders = top(best.champions);
  const others = top(best.europa);
  if (holders && others) cups["super-europe"] = [holders.id, others.id];
  return cups;
}
