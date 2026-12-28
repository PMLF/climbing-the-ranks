import { mayGoUp, tableIn, type Season } from "./competitions";
import { createRng, hashSeed } from "./rng";
import {
  belowFourth,
  CLUBS,
  DISTRICTS,
  districtLeague,
  FOURTH,
  FOURTH_SERIES,
  getClub,
  parentOf,
  playedDistrict,
  type ClubStates,
} from "./world";

/** Going up and down where Portuguese football stops being national: the fourth and fifth divisions. */

/** Clubs that come up into a district league every year from the division under it. */
const DISTRICT_UP = 2;
/** The size of each district league, which is kept from one season to the next. */
const districtSize = (district: string): number =>
  PORTUGUESE.filter((id) => getClub(id).division === 5 && getClub(id).district === district).length;

const PORTUGUESE = CLUBS.filter((club) => club.country === "POR").map((club) => club.id);

/** Clubs that fall straight out of each series of the fourth division: the others play for it. */
export const straightDown = (seriesSize: number): number => (seriesSize > 14 ? 4 : 2);

/** The clubs that fall out of the fourth division, going by the results so far. */
export function fallers(season: Season): string[] {
  const straight = FOURTH_SERIES.flatMap(({ id }) => {
    const order = tableIn(season, id).map((row) => row.clubId);
    return order.slice(order.length - straightDown(order.length));
  });
  const beaten = season.fixtures
    .filter(({ competition, decider }) => competition === "POR-4-playout" && decider !== "none")
    .flatMap(({ id, home, away }) => {
      const winner = season.results[id]?.winner;
      return winner ? [winner === home ? away : home] : [];
    });
  return [...straight, ...beaten];
}

/**
 * How many clubs a district league loses. It takes in whoever falls out of the fourth division,
 * so the more of those there are, the more have to go: one and one more for each.
 */
export const districtDown = (season: Season, district: string): number =>
  DISTRICT_UP - 1 + fallers(season).filter((id) => playedDistrict(id)?.id === district).length;

type Tier = (club: string) => number;

const strongest = (states: ClubStates, seed: number, clubs: string[]): string[] => {
  const strength = new Map(
    clubs.map((id) => [
      id,
      (states[id]?.rating ?? getClub(id).rating) +
        createRng(hashSeed(seed, "below", id)).int(-3, 3),
    ]),
  );
  return [...clubs].sort(
    (a, b) => strength.get(b)! - strength.get(a)! || (a < b ? -1 : Number(a > b)),
  );
};

/** Brings the fourth division to its size with clubs of the districts that are not played. */
function fillFourth(states: ClubStates, tier: Tier, moves: Map<string, number>, seed: number) {
  const missing = FOURTH.size - PORTUGUESE.filter((id) => tier(id) === 4).length;
  const waiting = strongest(
    states,
    seed,
    PORTUGUESE.filter(
      (id) => tier(id) === 6 && !moves.has(id) && !playedDistrict(id) && mayGoUp(states, id, 4),
    ),
  );
  // The best of each district, and then the best of those left if there are districts without one.
  const best = waiting.filter(
    (id, i) => waiting.findIndex((other) => getClub(other).district === getClub(id).district) === i,
  );
  const order = [...best, ...waiting.filter((id) => !best.includes(id))];
  for (const id of order.slice(0, Math.max(0, missing))) moves.set(id, 4);
}

/** Brings each district league back to its size: some go down, and a few come up. */
function fillDistricts(
  states: ClubStates,
  tier: Tier,
  moves: Map<string, number>,
  seed: number,
  order: (district: string) => string[],
) {
  for (const { id: district } of DISTRICTS) {
    const here = PORTUGUESE.filter((id) => getClub(id).district === district);
    // A reserve team makes room for its club, and waits for as long as the club is there.
    const clubIsHere = (id: string) => {
      const parent = parentOf(id);
      return parent !== null && tier(parent) >= 5;
    };
    for (const id of here) if (tier(id) === 5 && clubIsHere(id)) moves.set(id, 6);
    const size = here.filter((id) => tier(id) === 5).length;
    const target = districtSize(district);
    const waiting = here.filter((id) => tier(id) === 6 && !moves.has(id) && !clubIsHere(id));
    const up = Math.min(Math.max(DISTRICT_UP, target - size), waiting.length);
    const staying = order(district).filter((id) => tier(id) === 5);
    const down = Math.max(0, size + up - target);
    for (const id of staying.slice(staying.length - down)) moves.set(id, 6);
    for (const id of strongest(states, seed, waiting).slice(0, up)) moves.set(id, 5);
  }
}

/** Who leaves and joins the fourth division. The ones who come down to it or go up are known. */
export function moveFourth(
  season: Season,
  states: ClubStates,
  moves: Map<string, number>,
  seed: number,
): void {
  const tier: Tier = (id) => moves.get(id) ?? states[id]!.division;
  const fallen = fallers(season);
  for (const { id: district } of DISTRICTS) {
    const inDistrict = (id: string) => getClub(id).district === district;
    // A league nobody can come into keeps its champion, as happens when a club cannot afford it.
    const replaced = [...fallen, ...PORTUGUESE.filter((id) => tier(id) === 6)].some(inDistrict);
    const champion = tableIn(season, districtLeague(district)).find((row) =>
      mayGoUp(states, row.clubId, 4),
    );
    if (replaced && champion) moves.set(champion.clubId, 4);
  }
  for (const id of fallen) moves.set(id, belowFourth(id));
  fillFourth(states, tier, moves, seed);
}

/** Who leaves and joins the district leagues, once everything above them is known. */
export function moveDistricts(
  season: Season,
  states: ClubStates,
  moves: Map<string, number>,
  seed: number,
): void {
  const tier: Tier = (id) => moves.get(id) ?? states[id]!.division;
  fillDistricts(states, tier, moves, seed, (district) =>
    tableIn(season, districtLeague(district)).map((row) => row.clubId),
  );
}

/**
 * Adds the lower leagues to a world that had none. Clubs above them stay where they are, and
 * whoever had dropped out of the third division goes into the fourth.
 */
export function withLowerLeagues(states: ClubStates, seed: number): ClubStates {
  const all: ClubStates = { ...states };
  for (const id of PORTUGUESE) {
    const club = getClub(id);
    const now = states[id];
    if (now && now.division < 4) continue;
    all[id] = {
      division: Math.max(4, club.division),
      rating: club.division < 4 ? (now ?? club).rating : club.rating,
    };
  }
  const moves = new Map<string, number>();
  const tier: Tier = (id) => moves.get(id) ?? all[id]!.division;
  const byLevel = (ids: string[]) => [...ids].sort((a, b) => all[b]!.rating - all[a]!.rating);
  const fourth = byLevel(PORTUGUESE.filter((id) => tier(id) === 4));
  for (const id of fourth.slice(FOURTH.size)) moves.set(id, belowFourth(id));
  fillFourth(all, tier, moves, seed);
  fillDistricts(all, tier, moves, seed, (district) =>
    byLevel(PORTUGUESE.filter((id) => getClub(id).district === district && tier(id) === 5)),
  );
  for (const [id, division] of moves) all[id] = { ...all[id]!, division };
  return all;
}
