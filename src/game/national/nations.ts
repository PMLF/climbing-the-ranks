import { getClub, type Club, type KitPattern } from "../world";

/**
 * National teams. Ratings are on the same scale as clubs and follow, loosely, how strong
 * each country is in real life. Colours are those the teams are known for; there are no
 * badges, as with clubs.
 */

export type Region = "Europe" | "Africa" | "Americas" | "Asia";

/** What the screens need to show any team, a club or a country. */
export type Team = Pick<Club, "id" | "name" | "short" | "colors" | "pattern" | "rating">;
export type Nation = Team & { region: Region };

type Row = [
  name: string,
  short: string,
  rating: number,
  primary: string,
  secondary: string,
  pattern?: KitPattern,
];

const RED = "#c8102e";
const WHITE = "#ffffff";
const BLUE = "#0b3d91";
const NAVY = "#10264d";
const SKY = "#6cb4ee";
const GREEN = "#1b7f3b";
const YELLOW = "#f5c400";
const BLACK = "#111111";

const ROWS: Record<Region, Row[]> = {
  Europe: [
    ["Spain", "ESP", 88, RED, YELLOW],
    ["France", "FRA", 87, NAVY, WHITE],
    ["England", "ENG", 86, WHITE, NAVY],
    ["Portugal", "POR", 84, RED, GREEN],
    ["Netherlands", "NED", 82, "#f26a1b", BLACK],
    ["Germany", "GER", 82, WHITE, BLACK],
    ["Belgium", "BEL", 81, RED, BLACK],
    ["Italy", "ITA", 80, "#1d5fbf", WHITE],
    ["Croatia", "CRO", 79, RED, WHITE, "halves"],
    ["Switzerland", "SUI", 77, RED, WHITE],
    ["Denmark", "DEN", 77, RED, WHITE],
    ["Norway", "NOR", 77, RED, NAVY],
    ["Turkey", "TUR", 76, WHITE, RED],
    ["Austria", "AUT", 76, RED, WHITE],
    ["Ukraine", "UKR", 75, YELLOW, BLUE],
    ["Scotland", "SCO", 74, NAVY, WHITE],
    ["Poland", "POL", 73, WHITE, RED],
    ["Serbia", "SRB", 73, RED, BLUE],
    ["Sweden", "SWE", 73, YELLOW, BLUE],
    ["Greece", "GRE", 73, WHITE, BLUE],
    ["Wales", "WAL", 72, RED, WHITE],
    ["Czechia", "CZE", 72, RED, BLUE],
    ["Hungary", "HUN", 72, RED, GREEN],
    ["Ireland", "IRL", 70, GREEN, WHITE],
  ],
  Africa: [
    ["Morocco", "MAR", 81, RED, GREEN],
    ["Senegal", "SEN", 78, WHITE, GREEN],
    ["Nigeria", "NGA", 75, GREEN, WHITE],
    ["Algeria", "ALG", 75, WHITE, GREEN],
    ["Ivory Coast", "CIV", 75, "#f26a1b", WHITE],
    ["Egypt", "EGY", 74, RED, WHITE],
    ["Cameroon", "CMR", 72, GREEN, RED],
    ["Tunisia", "TUN", 71, WHITE, RED],
    ["Ghana", "GHA", 71, WHITE, BLACK],
    ["South Africa", "RSA", 70, YELLOW, GREEN],
    ["Cape Verde", "CPV", 68, BLUE, WHITE],
    ["Angola", "ANG", 66, RED, BLACK],
    ["Mozambique", "MOZ", 62, RED, BLACK],
  ],
  Americas: [
    ["Argentina", "ARG", 87, SKY, WHITE, "stripes"],
    ["Brazil", "BRA", 84, YELLOW, GREEN],
    ["Colombia", "COL", 79, YELLOW, NAVY],
    ["Uruguay", "URU", 78, SKY, BLACK],
    ["Mexico", "MEX", 77, GREEN, WHITE],
    ["United States", "USA", 76, WHITE, NAVY],
    ["Ecuador", "ECU", 76, YELLOW, BLUE],
    ["Paraguay", "PAR", 75, RED, WHITE, "stripes"],
    ["Canada", "CAN", 74, RED, WHITE],
    ["Chile", "CHI", 71, RED, BLUE],
    ["Peru", "PER", 70, WHITE, RED, "sash"],
    ["Costa Rica", "CRC", 68, RED, BLUE],
  ],
  Asia: [
    ["Japan", "JPN", 78, BLUE, WHITE],
    ["South Korea", "KOR", 75, RED, BLACK],
    ["Iran", "IRN", 74, WHITE, RED],
    ["Australia", "AUS", 73, YELLOW, GREEN],
    ["Uzbekistan", "UZB", 70, WHITE, BLUE],
    ["Qatar", "QAT", 68, "#7a1f3d", WHITE],
    ["Saudi Arabia", "KSA", 68, GREEN, WHITE],
    ["Iraq", "IRQ", 67, GREEN, WHITE],
  ],
};

const idOf = (name: string) => `nation-${name.toLowerCase().replace(/ /g, "-")}`;

export const NATIONS: readonly Nation[] = (Object.entries(ROWS) as [Region, Row[]][]).flatMap(
  ([region, rows]) =>
    rows.map(([name, short, rating, primary, secondary, pattern = "solid"]): Nation => ({
      id: idOf(name),
      name,
      short,
      rating,
      region,
      colors: { primary, secondary },
      pattern,
    })),
);

const byId = new Map(NATIONS.map((nation) => [nation.id, nation]));

export const isNation = (id: string): boolean => byId.has(id);

export function getNation(id: string): Nation {
  const nation = byId.get(id);
  if (!nation) throw new Error(`Unknown nation: ${id}`);
  return nation;
}

/** The country a player of this nationality can play for. */
export const nationOf = (nationality: string): Nation => getNation(idOf(nationality));

/** A club or a national team, by id. */
export const getTeam = (id: string): Team => byId.get(id) ?? getClub(id);
