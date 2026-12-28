import { matchdays, type Slot } from "./calendar";
import { ABROAD, ABROAD_COUNTRIES, type AbroadId } from "./clubs/abroad";
import { ENGLAND } from "./clubs/england";
import { ITALY } from "./clubs/italy";
import { kit, type Kit } from "./clubs/kits";
import { PORTUGAL } from "./clubs/portugal";
import { SPAIN } from "./clubs/spain";

/**
 * The world as every career finds it: the leagues of four countries as they are in 2026/27.
 * Clubs stand for real ones under names of our own, in the colours the real ones wear.
 * There are no badges, sponsors or real people. `clubs/` holds the lists.
 */

/** Seed of the fixed world. Club people are made from it, so they are the same in every save. */
export const WORLD_SEED = 1998;

/** A country whose leagues are played. */
export type CountryId = "ENG" | "ESP" | "ITA" | "POR";

export interface Division {
  tier: number;
  name: string;
  clubs: number;
  /** Clubs that go straight up. */
  up: number;
  /** Clubs that go straight down. */
  down: number;
  matchdays: readonly Slot[];
}

export interface Country {
  id: CountryId;
  name: string;
  /** Level of an average first-division club. Higher means a stronger league. */
  strength: number;
  /** First division first. */
  divisions: readonly Division[];
  cup: string;
  leagueCup: string | null;
  superCup: string;
  /** Places in Europe: champions, then the league's own share of the other two. */
  europe: { champions: number; europa: number; conference: number };
}

/** Midweeks without European matches or cup ties in the way. */
const FREE = [2, 4, 7, 9, 13, 15, 17, 19, 20, 25, 28, 31, 34];
const ENGLISH_LOWER = matchdays(2, 36, [13, 16, 21, 26], [...FREE, 10, 29]);

/**
 * The third Portuguese division is played in two series of ten. The first four of each then
 * meet in a promotion phase, and the others play in two groups to stay up.
 */
export const SERIES = {
  first: matchdays(1, 22, [6, 10, 14, 17], []),
  promotion: matchdays(24, 37, [], []),
  survival: matchdays(24, 37, [26, 29, 32, 35], []),
} as const;

/**
 * The fourth is played in four series, with the first two of each in a promotion phase. It has 56
 * clubs in 2026/27 and 64 from then on, so its series need 26 weekends and later 30.
 */
export const FOURTH = {
  size: 64,
  first: matchdays(2, 33, [5, 6, 10, 14, 17], [13, 19, 28]),
  promotion: matchdays(34, 39, [], []),
} as const;

export const FOURTH_SERIES = ["A", "B", "C", "D"].map((letter) => ({
  id: `POR-4-${letter.toLowerCase()}`,
  name: `Series ${letter}`,
}));
/** The two promotion groups, each with the first two of two series. */
export const FOURTH_GROUPS = [
  { id: "POR-4-up-north", name: "promotion phase, North", from: FOURTH_SERIES.slice(0, 2) },
  { id: "POR-4-up-south", name: "promotion phase, South", from: FOURTH_SERIES.slice(2) },
];

/** Where the fifth division is played: district leagues with a cup of their own. */
export interface District {
  id: string;
  name: string;
}
export const DISTRICTS: readonly District[] = [
  { id: "leiria", name: "Leiria" },
  { id: "lisboa", name: "Lisbon" },
  { id: "porto", name: "Porto" },
  { id: "setubal", name: "Setúbal" },
];
const DISTRICT_WEEKENDS = matchdays(6, 39, [12, 19, 21, 28], []);
/** Sixteen clubs play on these weekends. The eighteen of Porto need four midweeks as well. */
export const districtDays = (clubs: number): readonly Slot[] =>
  clubs > 16 ? matchdays(6, 39, [12, 19, 21, 28], [8, 16, 25, 33]) : DISTRICT_WEEKENDS;
export const districtLeague = (district: string): string => `POR-5-${district}`;
export const districtCup = (district: string): string => `cup-${district}`;

export const COUNTRIES: readonly Country[] = [
  {
    id: "ENG",
    name: "England",
    strength: 79,
    divisions: [
      {
        tier: 1,
        name: "English First Division",
        clubs: 20,
        up: 0,
        down: 3,
        matchdays: matchdays(3, 40, [21, 26, 29, 31, 32, 34, 38], [4, 15, 19, 20, 25, 28, 37]),
      },
      {
        tier: 2,
        name: "English Second Division",
        clubs: 24,
        up: 2,
        down: 3,
        matchdays: matchdays(2, 36, [21, 26], FREE),
      },
      {
        tier: 3,
        name: "English Third Division",
        clubs: 24,
        up: 2,
        down: 4,
        matchdays: ENGLISH_LOWER,
      },
      {
        tier: 4,
        name: "English Fourth Division",
        clubs: 24,
        up: 3,
        down: 2,
        matchdays: ENGLISH_LOWER,
      },
    ],
    cup: "English Cup",
    leagueCup: "English League Cup",
    superCup: "English Super Cup",
    europe: { champions: 5, europa: 1, conference: 0 },
  },
  {
    id: "ESP",
    name: "Spain",
    strength: 76,
    divisions: [
      {
        tier: 1,
        name: "Spanish First Division",
        clubs: 20,
        up: 0,
        down: 3,
        matchdays: matchdays(2, 40, [25, 35], [37]),
      },
      {
        tier: 2,
        name: "Spanish Second Division",
        clubs: 22,
        up: 2,
        down: 4,
        matchdays: matchdays(2, 37, [], [4, 7, 9, 13, 31, 34]),
      },
    ],
    cup: "Spanish Cup",
    leagueCup: null,
    superCup: "Spanish Super Cup",
    europe: { champions: 5, europa: 1, conference: 1 },
  },
  {
    id: "ITA",
    name: "Italy",
    strength: 76,
    divisions: [
      {
        tier: 1,
        name: "Italian First Division",
        clubs: 20,
        up: 0,
        down: 3,
        matchdays: matchdays(3, 40, [], []),
      },
      {
        tier: 2,
        name: "Italian Second Division",
        clubs: 20,
        up: 2,
        down: 3,
        matchdays: matchdays(3, 37, [], [7, 20, 31]),
      },
    ],
    cup: "Italian Cup",
    leagueCup: null,
    superCup: "Italian Super Cup",
    europe: { champions: 4, europa: 1, conference: 1 },
  },
  {
    id: "POR",
    name: "Portugal",
    strength: 65,
    divisions: [
      {
        tier: 1,
        name: "Portuguese First Division",
        clubs: 18,
        up: 0,
        down: 2,
        matchdays: matchdays(2, 38, [10, 14, 17], []),
      },
      {
        tier: 2,
        name: "Portuguese Second Division",
        clubs: 18,
        up: 2,
        down: 2,
        matchdays: matchdays(2, 38, [6, 10, 14, 17], [31]),
      },
      {
        tier: 3,
        name: "Portuguese Third Division",
        clubs: 20,
        up: 2,
        down: 4,
        matchdays: SERIES.first,
      },
      {
        tier: 4,
        name: "Portuguese Fourth Division",
        clubs: 56,
        up: 4,
        down: 12,
        matchdays: FOURTH.first,
      },
      {
        tier: 5,
        name: "Portuguese District Leagues",
        clubs: 66,
        up: 1,
        down: 2,
        matchdays: DISTRICT_WEEKENDS,
      },
    ],
    cup: "Portuguese Cup",
    leagueCup: "Portuguese League Cup",
    superCup: "Portuguese Super Cup",
    europe: { champions: 3, europa: 1, conference: 1 },
  },
];

export interface Club {
  id: string;
  name: string;
  /** Three letters for the badge. */
  short: string;
  /** What the club wears at home, which also colours its badge, and away. */
  home: Kit;
  away: Kit;
  country: CountryId | AbroadId;
  /**
   * The tier the club plays in, from 1. One more than its country's last tier means below
   * the leagues in the game. Clubs from other countries are at 0.
   */
  division: number;
  /** Overall team quality, roughly 35 to 92. */
  rating: number;
  /**
   * How far north the club is, in degrees, where a division is split by region. Those of the
   * islands are where the draw put them.
   */
  latitude?: number;
  /** The district a Portuguese club falls back to. */
  district?: string;
}

function slug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const rows = (text: string) => text.split("\n").map((line) => line.split("|"));

const LISTS: Record<CountryId, readonly string[]> = {
  ENG: ENGLAND,
  ESP: SPAIN,
  ITA: ITALY,
  POR: PORTUGAL,
};

/** Every club of the four countries, those just below their leagues included. */
export const CLUBS: readonly Club[] = COUNTRIES.flatMap((country) =>
  LISTS[country.id].flatMap((text, index) =>
    rows(text).map(
      ([name = "", short = "", rating, home = "", away = "", latitude, district]): Club => ({
        id: slug(name),
        name,
        short,
        home: kit(home),
        away: kit(away),
        country: country.id,
        division: index + 1,
        rating: Number(rating),
        ...(latitude ? { latitude: Number(latitude) } : {}),
        ...(district ? { district } : {}),
      }),
    ),
  ),
);

const abroad = (text: string): Club[] =>
  rows(text).map(([name = "", short = "", rating, country, home = "", away = ""]) => ({
    id: slug(name),
    name,
    short,
    home: kit(home),
    away: kit(away),
    country: country as AbroadId,
    division: 0,
    rating: Number(rating),
  }));

const ABROAD_LISTS = {
  champions: abroad(ABROAD.champions),
  europa: abroad(ABROAD.europa),
  conference: abroad(ABROAD.conference),
};

/** Clubs from other countries, met only in Europe. */
export const ABROAD_CLUBS: readonly Club[] = Object.values(ABROAD_LISTS).flat();

const clubById = new Map([...CLUBS, ...ABROAD_CLUBS].map((club) => [club.id, club]));

export function getClub(id: string): Club {
  const club = clubById.get(id);
  if (!club) throw new Error(`Unknown club: ${id}`);
  return club;
}

/** The reserve teams, and the club each belongs to. They follow rules of their own. */
const PARENTS: Record<string, string> = {
  "donostia-b": "real-donostia",
  "celta-olivico-b": "celta-olivico",
  "sport-lisbonera-b": "sport-lisbonera",
  "sporting-lisboeta-b": "sporting-lisboeta",
  "fc-portuense-b": "fc-portuense",
  "vitoria-vimaranense-b": "vitoria-vimaranense",
  "desportivo-flaviense-b": "desportivo-flaviense",
  "sporting-bracarense-b": "sporting-bracarense",
  "alverquense-fc-b": "alverquense-fc",
  "acoriano-santa-clara-b": "acoriano-santa-clara",
  "caldense-sc-b": "caldense-sc",
  "amadora-1-o-dezembrista-b": "amadora-1-o-dezembrista",
  "amora-azul-b": "amora-azul",
  "uniao-leiriense-b": "uniao-leiriense",
  "marinha-grande-ac-b": "marinha-grande-ac",
  "pombal-uniao-laranja-b": "pombal-uniao-laranja",
  "casa-ganso-ac-b": "casa-ganso-ac",
  "amadora-estrela-b": "amadora-estrela",
  "setubal-sadina-b": "setubal-sadina",
  "cova-da-piedade-grena-cd-b": "cova-da-piedade-grena-cd",
};
export const parentOf = (id: string): string | null => PARENTS[id] ?? null;

/** Reserve teams are for young players. */
const RESERVES_UNTIL = 23;
export const tooOldFor = (clubId: string, age: number): boolean =>
  parentOf(clubId) !== null && age > RESERVES_UNTIL;

export function getCountry(id: CountryId): Country {
  const country = COUNTRIES.find((entry) => entry.id === id);
  if (!country) throw new Error(`Unknown country: ${id}`);
  return country;
}

/** Whether a club's own league is played in the game. */
export const isAbroad = (club: Pick<Club, "division">): boolean => club.division === 0;

/** The country of a club of ours, for when it is known not to come from abroad. */
export function homeCountry(club: Club): Country {
  return getCountry(club.country as CountryId);
}

export function countryName(id: Club["country"]): string {
  return id in ABROAD_COUNTRIES
    ? ABROAD_COUNTRIES[id as AbroadId]
    : getCountry(id as CountryId).name;
}

/** Division identifiers look like "ENG-1". */
export function divisionId(country: Club["country"], division: number): string {
  return `${country}-${division}`;
}

/** The table a club's league is known by, which in the districts is one of several. */
export const leagueIdOf = (club: Pick<Club, "id" | "country" | "division">): string =>
  club.country === "POR" && club.division === 5
    ? districtLeague(getClub(club.id).district ?? "")
    : divisionId(club.country, club.division);

/** What changes about a club from season to season. */
export interface ClubState {
  division: number;
  rating: number;
}
export type ClubStates = Record<string, ClubState>;

/** Where every club stands when a career begins. */
export function initialClubStates(): ClubStates {
  return Object.fromEntries(
    CLUBS.map((club) => [club.id, { division: club.division, rating: club.rating }]),
  );
}

/**
 * The divisions played this season. Careers begun before Portugal had a fourth and a fifth end
 * the season they are in without them, and find them in the next.
 */
export function divisionsIn(country: Country, states: ClubStates): readonly Division[] {
  return country.id === "POR" && !hasLowerLeagues(states)
    ? country.divisions.slice(0, 3)
    : country.divisions;
}

const newest = CLUBS.filter((club) => club.country === "POR").at(-1)!.id;
/** Whether a world has the clubs of the lower Portuguese leagues. */
export const hasLowerLeagues = (states: ClubStates): boolean => newest in states;

/** The district league a club is in, or would be if it fell that far. Null if it is not played. */
export function playedDistrict(clubId: string): District | null {
  const { district } = getClub(clubId);
  return DISTRICTS.find(({ id }) => id === district) ?? null;
}

/** The tier a Portuguese club is in after falling out of the fourth. */
export const belowFourth = (clubId: string): number => (playedDistrict(clubId) ? 5 : 6);

/** A club as it is now: its fixed identity with this season's division and rating. */
export function clubIn(states: ClubStates, id: string): Club {
  return { ...getClub(id), ...states[id] };
}

export const ratingIn = (states: ClubStates, id: string): number =>
  states[id]?.rating ?? getClub(id).rating;

export function clubsInDivision(
  country: CountryId,
  division: number,
  states: ClubStates = initialClubStates(),
): Club[] {
  return CLUBS.filter(
    (club) => club.country === country && states[club.id]?.division === division,
  ).map((club) => clubIn(states, club.id));
}

/** Every club that plays in one of the leagues of the game this season. */
export function leagueClubs(states: ClubStates): Club[] {
  return CLUBS.map((club) => clubIn(states, club.id)).filter(
    (club) => club.id in states && club.division <= divisionsIn(homeCountry(club), states).length,
  );
}

export function divisionName(country: Club["country"], division: number): string {
  if (division === 0) return countryName(country);
  const { divisions, name } = getCountry(country as CountryId);
  return divisions[division - 1]?.name ?? `Below the ${name} leagues`;
}

/** The league a club plays in, by the name of its district where there is one. */
export function leagueName(club: Pick<Club, "id" | "country" | "division">): string {
  const district = club.division === 5 && club.country === "POR" ? playedDistrict(club.id) : null;
  return district ? `${district.name} District League` : divisionName(club.country, club.division);
}

const TIERS = ["first", "second", "third", "fourth", "fifth"];
/** "first division", for running text. */
export const tierWords = (division: number): string =>
  `${TIERS[division - 1] ?? "non-league"} division`;

export interface Europe {
  champions: string[];
  europa: string[];
  conference: string[];
}
export type EuropeanCup = keyof Europe;

/** The clubs a competition has asked for by name, by competition id: super cups and the like. */
export type Invited = Record<string, string[]>;

const ids = (clubs: Club[]) => clubs.map((club) => club.id);

/** Who is in Europe when a career begins: the clubs that really are, in 2026/27. */
export function initialEurope(): Europe {
  return {
    champions: [
      "gunners-london",
      "man-sky-city",
      "man-ufc",
      "birmingham-villans",
      "merseyside-reds",
      "fc-barcelones",
      "real-madrileno",
      "atletico-madrileno",
      "villareal-submarinos",
      "sevilla-verdiblanco",
      "inter-nerazzurra",
      "napoli-partenopea",
      "roma-giallorossa",
      "como-lariana",
      "fc-portuense",
      "sporting-lisboeta",
      ...ids(ABROAD_LISTS.champions),
    ],
    europa: [
      "palace-eagles",
      "bournemouth-cherries",
      "wearside-black-cats",
      "real-donostia",
      "celta-olivico",
      "milano-rossonera",
      "juventu-torino",
      "sport-lisbonera",
      "torrense-sc",
      ...ids(ABROAD_LISTS.europa),
    ],
    conference: [
      "brighton-seagulls",
      "getafe-azulon",
      "atalanta-orobica",
      "sporting-bracarense",
      ...ids(ABROAD_LISTS.conference),
    ],
  };
}

/** The first season's super cups, and who is in the Portuguese league cup. */
export function initialInvited(): Invited {
  return {
    "super-ENG": ["gunners-london", "man-sky-city"],
    "super-ESP": ["fc-barcelones", "real-madrileno", "real-donostia", "atletico-madrileno"],
    "super-ITA": [
      "inter-nerazzurra",
      "napoli-partenopea",
      "lazio-biancoceleste",
      "roma-giallorossa",
    ],
    "super-POR": ["fc-portuense", "torrense-sc"],
    "super-europe": ["paris-saint-g", "birmingham-villans"],
    // Each district sends two clubs of its league.
    "cup-POR": DISTRICTS.flatMap(({ id }) =>
      CLUBS.filter((club) => club.division === 5 && club.district === id && !parentOf(club.id))
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 2)
        .map((club) => club.id),
    ),
    "league-cup-POR": [
      "fc-portuense",
      "sporting-lisboeta",
      "sport-lisbonera",
      "sporting-bracarense",
      "famalicense-fc",
      "gil-galo-fc",
      "maritimo-verde-rubro",
      "academico-viseense",
    ],
  };
}
