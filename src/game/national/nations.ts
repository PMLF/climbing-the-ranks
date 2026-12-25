import { kit } from "../clubs/kits";
import { getClub, type Club } from "../world";

/**
 * National teams. Ratings are on the same scale as clubs and follow, loosely, how strong
 * each country is in real life. Colours are those the teams are known for; there are no
 * badges, as with clubs.
 */

export type Region = "Europe" | "Africa" | "Americas" | "Asia";

/** What the screens need to show any team, a club or a country. */
export type Team = Pick<Club, "id" | "name" | "short" | "home" | "away" | "rating">;
export type Nation = Team & { region: Region };

type Row = [name: string, short: string, rating: number, home: string, away: string];

const ROWS: Record<Region, Row[]> = {
  Europe: [
    ["Spain", "ESP", 88, "red yellow solid blue", "cream red solid cream"],
    ["France", "FRA", 87, "navy white solid white red", "white navy solid white"],
    ["England", "ENG", 86, "white navy solid navy white", "red white solid red"],
    ["Portugal", "POR", 84, "red green solid green red", "white green solid white"],
    ["Netherlands", "NED", 82, "orange black solid black orange", "white orange solid white"],
    ["Germany", "GER", 82, "white black solid black white", "navy sky solid navy"],
    ["Belgium", "BEL", 81, "red black solid red", "sky white solid sky"],
    ["Italy", "ITA", 80, "royal white solid white royal", "white royal solid royal white"],
    ["Croatia", "CRO", 79, "red white quarters white royal", "navy red solid navy"],
    ["Switzerland", "SUI", 77, "red white solid white red", "white red solid white"],
    ["Denmark", "DEN", 77, "red white solid white red", "white red solid white"],
    ["Norway", "NOR", 77, "red navy solid white navy", "white navy solid white"],
    ["Turkey", "TUR", 76, "white red band white", "red white solid red"],
    ["Austria", "AUT", 76, "red white solid white red", "white red solid white"],
    ["Ukraine", "UKR", 75, "yellow blue solid yellow", "blue yellow solid blue"],
    ["Scotland", "SCO", 74, "navy white solid white navy", "yellow navy solid yellow"],
    ["Poland", "POL", 73, "white red solid red white", "red white solid red"],
    ["Serbia", "SRB", 73, "red blue solid blue red", "white red solid white"],
    ["Sweden", "SWE", 73, "yellow blue solid blue yellow", "navy yellow solid navy"],
    ["Greece", "GRE", 73, "white blue solid white", "blue white solid blue"],
    ["Wales", "WAL", 72, "red white solid red", "yellow green solid yellow"],
    ["Czechia", "CZE", 72, "red blue solid red", "white blue solid white"],
    ["Hungary", "HUN", 72, "red green solid white green", "white red solid white"],
    ["Ireland", "IRL", 70, "green white solid white green", "white green solid white"],
  ],
  Africa: [
    ["Morocco", "MAR", 81, "red green solid green red", "white green solid white"],
    ["Senegal", "SEN", 78, "white green solid white", "green yellow solid green"],
    ["Nigeria", "NGA", 75, "green white solid green", "white green solid white"],
    ["Algeria", "ALG", 75, "white green solid white", "green white solid green"],
    ["Ivory Coast", "CIV", 75, "orange white solid orange", "white green solid white"],
    ["Egypt", "EGY", 74, "red white solid white black", "white black solid white"],
    ["Cameroon", "CMR", 72, "green red solid red yellow", "white green solid white"],
    ["Tunisia", "TUN", 71, "white red solid white", "red white solid red"],
    ["Ghana", "GHA", 71, "white black solid white", "red yellow solid red"],
    ["South Africa", "RSA", 70, "yellow green solid green yellow", "forest yellow solid forest"],
    ["Cape Verde", "CPV", 68, "blue white solid blue", "white blue solid white"],
    ["Angola", "ANG", 66, "red black solid black red", "white red solid white"],
    ["Mozambique", "MOZ", 62, "red black solid black red", "white red solid white"],
  ],
  Americas: [
    ["Argentina", "ARG", 87, "sky white stripes black white", "navy sky solid navy"],
    ["Brazil", "BRA", 84, "yellow green solid blue white", "blue white solid white blue"],
    ["Colombia", "COL", 79, "yellow navy solid navy red", "navy yellow solid navy"],
    ["Uruguay", "URU", 78, "sky black solid black", "white sky solid white"],
    ["Mexico", "MEX", 77, "green white solid white red", "white green solid white"],
    ["United States", "USA", 76, "white red hoops navy white", "navy white solid navy"],
    ["Ecuador", "ECU", 76, "yellow blue solid blue red", "navy yellow solid navy"],
    ["Paraguay", "PAR", 75, "red white stripes blue", "navy white solid navy"],
    ["Canada", "CAN", 74, "red white solid red", "white red solid white"],
    ["Chile", "CHI", 71, "red blue solid blue white", "white blue solid white"],
    ["Peru", "PER", 70, "white red sash white", "red white solid red"],
    ["Costa Rica", "CRC", 68, "red blue solid blue white", "white blue solid white"],
  ],
  Asia: [
    ["Japan", "JPN", 78, "blue white solid blue", "white blue solid white"],
    ["South Korea", "KOR", 75, "red black solid black red", "white black solid white"],
    ["Iran", "IRN", 74, "white red solid white", "red white solid red"],
    ["Australia", "AUS", 73, "yellow green solid green white", "forest yellow solid forest"],
    ["Uzbekistan", "UZB", 70, "white blue solid white", "blue white solid blue"],
    ["Qatar", "QAT", 68, "claret white solid claret", "white claret solid white"],
    ["Saudi Arabia", "KSA", 68, "green white solid green", "white green solid white"],
    ["Iraq", "IRQ", 67, "green white solid green", "white green solid white"],
  ],
};

const idOf = (name: string) => `nation-${name.toLowerCase().replace(/ /g, "-")}`;

export const NATIONS: readonly Nation[] = (Object.entries(ROWS) as [Region, Row[]][]).flatMap(
  ([region, rows]) =>
    rows.map(([name, short, rating, home, away]): Nation => ({
      id: idOf(name),
      name,
      short,
      rating,
      region,
      home: kit(home),
      away: kit(away),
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
