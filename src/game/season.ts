import { mayGoUp, tableIn, type Season, type TableRow } from "./competitions";
import { PHASE_CLUBS } from "./europe";
import { createRng, hashSeed } from "./rng";
import {
  ABROAD_CLUBS,
  CLUBS,
  COUNTRIES,
  clubsInDivision,
  divisionId,
  getClub,
  getCountry,
  leagueClubs,
  parentOf,
  tooOldFor,
  type ClubStates,
  type Country,
  type CountryId,
  type Europe,
  type Invited,
} from "./world";

/** What happens between one season and the next. */

/** The tables a division has right now: usually one, more where it is played in groups. */
export function tableIds(season: Season, country: CountryId, division: number): string[] {
  const id = divisionId(country, division);
  if (season.tables[id]) return [id];
  const later = [`${id}-up`, `${id}-stay-north`, `${id}-stay-south`];
  const earlier = [`${id}-north`, `${id}-south`];
  return [later, earlier].find((ids) => ids.every((entry) => season.tables[entry])) ?? [];
}

/** The table a club is in right now, by competition id. */
export function tableIdOf(season: Season, states: ClubStates, clubId: string): string | null {
  const { country, division } = { ...getClub(clubId), ...states[clubId] };
  const ids = tableIds(season, country as CountryId, division);
  return ids.find((id) => season.tables[id]!.clubs.includes(clubId)) ?? null;
}

/** A whole division from first to last, even if it is played in groups. */
export function standings(season: Season, country: CountryId, division: number): TableRow[] {
  const groups = tableIds(season, country, division).map((id) => tableIn(season, id));
  if (groups.length < 2) return groups[0] ?? [];
  // The promotion phase comes first. The other groups are level: firsts, seconds and so on.
  const top = groups.length === 3 ? groups.shift()! : [];
  const rest = groups[0]!.flatMap((_, place) =>
    groups.map((group) => group[place]!).sort((a, b) => b.points - a.points),
  );
  return [...top, ...rest];
}

export type Zone =
  | "champion"
  | "champions"
  | "europa"
  | "conference"
  | "promotion"
  | "playoff"
  | "playout"
  | "relegation"
  | "phase"
  | null;

export interface CupWinners {
  cup: string | null;
  leagueCup: string | null;
}

/** The winners of the cups that lead to Europe. Portugal's league cup does not. */
export function cupWinners(season: Season, country: CountryId): CupWinners {
  return {
    cup: season.winners[`cup-${country}`] ?? null,
    leagueCup: country === "ENG" ? (season.winners["league-cup-ENG"] ?? null) : null,
  };
}

/**
 * A country's places in Europe. The cup winner goes to the Europa Cup, and the English league
 * cup winner to the Conference Cup. If they are in already, their place goes to the next
 * club of the league. While a cup is not over, nobody has its place.
 */
export function europeanPlaces(
  country: Country,
  league: string[],
  winners: CupWinners,
  final: boolean,
): Europe {
  const { europe } = country;
  const taken = new Set<string>();
  const queue = [...league];
  const next = (): string => {
    const club = queue.find((id) => !taken.has(id))!;
    taken.add(club);
    return club;
  };
  const viaCup = (winner: string | null): string[] => {
    if (winner && !taken.has(winner)) {
      taken.add(winner);
      return [winner];
    }
    return winner || final ? [next()] : [];
  };
  const champions = Array.from({ length: europe.champions }, next);
  const europa = Array.from({ length: europe.europa }, next);
  europa.push(...viaCup(winners.cup));
  const conference = Array.from({ length: europe.conference }, next);
  if (country.id === "ENG") conference.push(...viaCup(winners.leagueCup));
  return { champions, europa, conference };
}

/** How many places after the automatic ones lead to the play-offs, by division. */
const PLAYOFF_PLACES: Record<string, number> = {
  "ENG-2": 6,
  "ENG-3": 4,
  "ENG-4": 4,
  "ESP-2": 4,
  "ITA-2": 6,
  "POR-2": 1,
  "POR-3": 1,
};
/** Divisions where the last place above relegation has to be defended. */
const PLAYOUT_PLACES: Record<string, number> = { "ITA-2": 2, "POR-1": 1, "POR-2": 1 };

/** What each place of a league table is worth, going by the results so far. */
export function zonesOf(
  season: Season,
  states: ClubStates,
  country: Country,
  division: number,
  tableId: string,
): Zone[] {
  const order = tableIn(season, tableId).map((row) => row.clubId);
  const id = divisionId(country.id, division);
  const { up, down } = country.divisions[division - 1]!;
  const zones: Zone[] = order.map(() => null);

  // The third Portuguese division is decided in phases.
  if (/-(north|south)$/.test(tableId) && !tableId.includes("-stay-")) {
    return order.map((_, index) => (index < 4 ? "phase" : null));
  }
  const goesDown = tableId !== `${id}-up`;
  const goesUp = !tableId.includes("-stay-");
  if (goesDown) {
    const last = tableId === id ? down : down / 2;
    const defending = PLAYOUT_PLACES[id] ?? 0;
    order.forEach((_, index) => {
      const fromEnd = order.length - index;
      if (fromEnd <= last) zones[index] = "relegation";
      else if (fromEnd <= last + defending) zones[index] = "playout";
    });
  }
  if (division === 1) {
    const europe = europeanPlaces(country, order, cupWinners(season, country.id), false);
    order.forEach((club, index) => {
      if (europe.champions.includes(club)) zones[index] = "champions";
      else if (europe.europa.includes(club)) zones[index] = "europa";
      else if (europe.conference.includes(club)) zones[index] = "conference";
    });
    zones[0] = "champion";
  } else if (goesUp) {
    let place = 0;
    order.forEach((club, index) => {
      if (!mayGoUp(states, club, division - 1)) return;
      place += 1;
      if (place <= up) zones[index] = "promotion";
      else if (place <= up + (PLAYOFF_PLACES[id] ?? 0)) zones[index] = "playoff";
    });
    if (zones[0] === "promotion") zones[0] = "champion";
  }
  return zones;
}

/** A country's cup finalist who did not win. */
function runnerUp(season: Season, competition: string): string | null {
  const final = season.fixtures.find((fixture) => fixture.id === `${competition}-final`);
  if (!final) return null;
  return season.winners[competition] === final.home ? final.away : final.home;
}

/** Who plays in next season's super cups and in the Portuguese league cup. */
function invitations(season: Season): Invited {
  const invited: Invited = {};
  for (const { id } of COUNTRIES) {
    const league = standings(season, id, 1).map((row) => row.clubId);
    const cup = `cup-${id}`;
    const champion = league[0]!;
    const winner = season.winners[cup] ?? champion;
    const wanted =
      id === "ESP" || id === "ITA"
        ? [champion, league[1]!, winner, runnerUp(season, cup)]
        : [champion, winner];
    const size = wanted.length;
    const clubs = new Set(wanted.filter((club) => club !== null));
    // Places won twice go to the next in the league.
    for (const club of league) if (clubs.size < size) clubs.add(club);
    invited[`super-${id}`] = [...clubs];
  }
  const second = standings(season, "POR", 2).map((row) => row.clubId);
  invited["league-cup-POR"] = [
    ...standings(season, "POR", 1)
      .slice(0, 6)
      .map((row) => row.clubId),
    ...second.filter((club) => !parentOf(club)).slice(0, 2),
  ];
  const { champions, europa } = season.winners;
  if (champions && europa) invited["super-europe"] = [champions, europa];
  return invited;
}

/**
 * Next season's Europe: the places of the four leagues, those who won a European competition,
 * and the best clubs from elsewhere until every competition has its 36.
 */
function nextEurope(season: Season, seed: number): Europe {
  const europe: Europe = { champions: [], europa: [], conference: [] };
  for (const country of COUNTRIES) {
    const league = standings(season, country.id, 1).map((row) => row.clubId);
    const places = europeanPlaces(country, league, cupWinners(season, country.id), true);
    europe.champions.push(...places.champions);
    europe.europa.push(...places.europa);
    europe.conference.push(...places.conference);
  }
  const promote = (club: string | undefined, to: keyof Europe, better: (keyof Europe)[]) => {
    if (!club || [to, ...better].some((cup) => europe[cup].includes(club))) return;
    for (const cup of ["europa", "conference"] as const) {
      europe[cup] = europe[cup].filter((other) => other !== club);
    }
    europe[to].push(club);
  };
  promote(season.winners.champions, "champions", []);
  promote(season.winners.europa, "champions", []);
  promote(season.winners.conference, "europa", ["champions"]);

  const taken = new Set(Object.values(europe).flat());
  const rng = createRng(hashSeed(seed, "abroad"));
  const others = ABROAD_CLUBS.filter((club) => !taken.has(club.id))
    .map((club) => ({ id: club.id, strength: club.rating + rng.int(-5, 5) }))
    .sort((a, b) => b.strength - a.strength || a.id.localeCompare(b.id))
    .map((club) => club.id);
  for (const cup of ["champions", "europa", "conference"] as const) {
    europe[cup].push(...others.splice(0, PHASE_CLUBS - europe[cup].length));
  }
  return europe;
}

/** Who goes up and down between the divisions of one country, by club id. */
function movement(
  season: Season,
  states: ClubStates,
  country: Country,
  seed: number,
): Map<string, number> {
  const next = new Map<string, number>();
  const tierOf = (club: string) => next.get(club) ?? states[club]?.division ?? 1;
  const last = country.divisions.length;
  country.divisions.forEach(({ tier, down }) => {
    const order = standings(season, country.id, tier).map((row) => row.clubId);
    const here = divisionId(country.id, tier);
    const below = divisionId(country.id, tier + 1);
    const leaving = order.slice(-down).reverse();
    const defended = season.winners[`${here}-playout`];
    if (defended) leaving.push(order.slice(-down - 2, -down).find((club) => club !== defended)!);

    const arriving: string[] = [];
    if (tier < last) {
      const { up } = country.divisions[tier]!;
      const eligible = standings(season, country.id, tier + 1)
        .map((row) => row.clubId)
        .filter((club) => mayGoUp(states, club, tier));
      arriving.push(...eligible.slice(0, up));
      const winner = season.winners[`${country.id === "POR" ? here : below}-playoffs`];
      // In Portugal the play-off may be won by the club that was already here.
      if (winner && states[winner]?.division === tier + 1) {
        arriving.push(winner);
        if (country.id === "POR") leaving.push(order.at(-down - 1)!);
      }
    } else {
      // Below the leagues nothing is played: the strongest clubs there come up, more or less.
      const rng = createRng(hashSeed(seed, "below", country.id));
      const outside = clubsInDivision(country.id, last + 1, states)
        .map((club) => ({ id: club.id, strength: club.rating + rng.int(-3, 3) }))
        .sort((a, b) => b.strength - a.strength || a.id.localeCompare(b.id));
      arriving.push(...outside.slice(0, leaving.length).map((club) => club.id));
    }
    for (const club of leaving) next.set(club, tier + 1);
    for (const club of arriving) next.set(club, tier);
  });
  // A reserve team never shares a division with its club: it goes down in place of another.
  for (const club of clubsInCountryOf(country)) {
    const parent = parentOf(club);
    if (!parent || tierOf(parent) !== tierOf(club)) continue;
    const tier = tierOf(club);
    const saved = [...next].find(
      ([other, to]) => to === tier + 1 && states[other]?.division === tier && other !== club,
    )?.[0];
    if (!saved) continue;
    next.set(club, tier + 1);
    next.set(saved, tier);
  }
  return next;
}

const clubsInCountryOf = (country: Country): string[] =>
  CLUBS.filter((club) => club.country === country.id).map((club) => club.id);

export interface NextWorld {
  clubs: ClubStates;
  europe: Europe;
  invited: Invited;
  promoted: string[];
  relegated: string[];
}

/** Works out next season from a finished one: movement, ratings, Europe and super cups. */
export function nextWorld(season: Season, states: ClubStates, seed: number): NextWorld {
  const promoted: string[] = [];
  const relegated: string[] = [];
  const clubs: ClubStates = {};
  for (const country of COUNTRIES) {
    const moves = movement(season, states, country, seed);
    for (const id of clubsInCountryOf(country)) {
      const club = getClub(id);
      const now = states[id] ?? { division: club.division, rating: club.rating };
      const division = moves.get(id) ?? now.division;
      const step = now.division - division;
      if (step > 0) promoted.push(id);
      if (step < 0) relegated.push(id);
      const rng = createRng(hashSeed(seed, "drift", id));
      // Clubs have good and bad years, but their size pulls them back to where they belong.
      const pull = (club.rating - now.rating) * 0.15;
      const rating = Math.round(now.rating + rng.int(-2, 2) + pull + step * 2);
      clubs[id] = { division, rating: Math.max(30, Math.min(94, rating)) };
    }
  }
  return {
    clubs,
    europe: nextEurope(season, seed),
    invited: invitations(season),
    promoted,
    relegated,
  };
}

/** Whether a club has dropped out of the leagues the game plays. */
export function isOutside(states: ClubStates, clubId: string): boolean {
  const club = getClub(clubId);
  const division = states[clubId]?.division ?? club.division;
  return division > getCountry(club.country as CountryId).divisions.length;
}

/**
 * Clubs that come in for the player in the summer, judged on how good they have been. More of
 * them ask about somebody who is `free`, and one always does when he is `stranded` without a club.
 */
export function transferOffers(
  seed: number,
  ownClubId: string,
  states: ClubStates,
  player: {
    overall: number;
    averageRating: number;
    appearances: number;
    reputation: number;
    age: number;
  },
  { free, stranded }: { free: boolean; stranded: boolean },
): string[] {
  const showing =
    player.appearances >= 5 ? Math.max(-4, Math.min(5, (player.averageRating - 6.5) * 4)) : -3;
  const others = leagueClubs(states).filter(
    (club) => club.id !== ownClubId && !tooOldFor(club.id, player.age),
  );
  // Nobody is too good for the biggest clubs.
  const biggest = Math.max(...others.map((club) => club.rating));
  const level = Math.min(player.overall + showing + player.reputation / 25, biggest - 6);
  const interested = others.filter((club) => club.rating >= level - 10 && club.rating <= level + 6);
  const rng = createRng(hashSeed(seed, "offers"));
  const offers = rng
    .shuffle(interested)
    .slice(0, (player.appearances >= 5 ? 3 : 1) + (free ? 1 : 0));
  if (offers.length === 0 && (stranded || isOutside(states, ownClubId))) {
    const far = (club: { rating: number }) => Math.abs(club.rating - level);
    offers.push(others.sort((a, b) => far(a) - far(b))[0]!);
  }
  return offers.map((club) => club.id);
}
