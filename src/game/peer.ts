import type { Fixture, MatchResult } from "./competitions";
import { seasonLabel, SEASON_WEEKS } from "./calendar";
import { playingTime } from "./match";
import { POSITION_GROUP } from "./moments";
import { createPerson, nameFor } from "./people";
import { overallRating, type Position } from "./player";
import { createRng, hashSeed } from "./rng";
import { leagueOf } from "./season";
import { clubFixtures, seasonFor } from "./seasonData";
import type { PersonRecord, Save } from "./state";
import {
  clubIn,
  clubsInDivision,
  countryName,
  getClub,
  homeCountry,
  leagueClubs,
  leagueIdOf,
  ratingIn,
  tooOldFor,
} from "./world";

/**
 * The career rival: somebody of the same age who starts when the player does and goes his own
 * way, up or down, for as long as both of them play. His matches and goals come out of the
 * results his clubs really have, so they are worked out and not stored.
 *
 * In code he is the `peer`: the `rival` is whoever wants the player's shirt at the club.
 */

export const PEER_KEY = "save:peer";

type Peer = NonNullable<Save["peer"]>;

/** What a scene about him is about. */
export type PeerMoment = "new" | "facing" | "won" | "lost" | "above" | "below" | "retired";

/** The share of his team's goals somebody in this position scores. */
const SHARE: Record<Position, number> = {
  GK: 0,
  CB: 0.05,
  RB: 0.04,
  LB: 0.04,
  CDM: 0.05,
  CM: 0.11,
  CAM: 0.19,
  LW: 0.22,
  RW: 0.22,
  ST: 0.36,
};

/** Rating points between two clubs that put one of the two players clearly above the other. */
const CLEARLY = 8;
/** From here up a club is one everybody knows, and from here down one that few do. */
const BIG_CLUB = 68;
const SMALL_CLUB = 60;

const inSeason = (save: Save, ...parts: (string | number)[]) =>
  createRng(hashSeed(save.seed, "peer", save.season, ...parts));

export const peerClub = (peer: Peer): string => peer.spells.at(-1)!.clubId;

/** The rival, once the player has come across him. */
export const peerOf = (save: Save): { peer: Peer; person: PersonRecord } | null => {
  const person = save.people[PEER_KEY];
  return save.peer && person ? { peer: save.peer, person } : null;
};

const isPlaying = (save: Save): boolean => save.people[PEER_KEY]?.status !== "retired";

/** How far above a player's own level his club can be, and how far below. */
const REACH = { up: 11, down: 6 };

const suits = (level: number, rating: number): boolean =>
  rating <= level + REACH.up && rating >= level - REACH.down;

/** A club that suits him. If one in the player's league does, that is usually the one. */
function clubFor(save: Save, level: number, playerClub: string, from?: string): string {
  const { clubStates } = save;
  const { country, division } = clubIn(clubStates, playerClub);
  const age = save.player.age;
  const others = leagueClubs(clubStates).filter(
    ({ id }) => id !== playerClub && id !== from && !tooOldFor(id, age),
  );
  const fitting = others.filter(({ rating }) => suits(level, rating));
  if (fitting.length === 0) {
    const off = (club: { rating: number }) => Math.abs(club.rating - level);
    return others.sort((a, b) => off(a) - off(b) || a.id.localeCompare(b.id))[0]!.id;
  }
  return inSeason(save, "move", save.week).weighted(
    fitting.map((club) => ({
      item: club.id,
      weight: club.country !== country ? 1 : club.division === division ? 40 : 4,
    })),
  );
}

/** Gives a career its rival. Whoever keeps goals out has a striker for one. */
export function ensurePeer(draft: Save): void {
  if (draft.peer) return;
  const rng = createRng(hashSeed(draft.seed, "peer"));
  const club = clubIn(draft.clubStates, draft.clubId);
  const near = clubsInDivision(homeCountry(club).id, club.division, draft.clubStates).filter(
    (other) => other.id !== club.id && leagueIdOf(other) === leagueIdOf(club),
  );
  const group = POSITION_GROUP[draft.player.position];
  const level = Math.min(95, overallRating(draft.player) + rng.int(0, 3));
  const clubId =
    draft.season === 0 && near.length > 0 ? rng.pick(near).id : clubFor(draft, level, draft.clubId);
  draft.peer = {
    position: group === "GK" || group === "DEF" ? "ST" : draft.player.position,
    level,
    yours: overallRating(draft.player),
    spells: [{ clubId, season: draft.season, week: 1 }],
    known: clubId,
    years: [],
    duels: { won: 0, drawn: 0, lost: 0 },
    last: null,
  };
}

/** Who he is: they knew each other as boys, so he is from where the player is. For the first time the player comes across him. */
export function meetPeer(draft: Save): PersonRecord {
  ensurePeer(draft);
  const clubId = peerClub(draft.peer!);
  const { nationality } = draft.player;
  const person = createPerson("peer", {
    peopleSeed: draft.peopleSeed,
    saveSeed: draft.seed,
    clubId,
    clubCountryName: countryName(getClub(clubId).country),
    playerNationality: nationality,
    playerLastName: draft.player.lastName,
  });
  // Nobody else in the career has his name.
  const taken = Object.values(draft.people).map(({ name }) => name);
  const spare = createRng(hashSeed(draft.seed, "peer-name"));
  for (let tries = 0; taken.includes(person.name) && tries < 20; tries++) {
    person.name = nameFor(nationality, spare, true);
  }
  return { ...person, clubId, age: draft.player.age };
}

/** Whether he plays in a match of his club. */
function playsIn(save: Save, peer: Peer, clubId: string, fixtureId: string): boolean {
  const chance = playingTime(peer.level, ratingIn(save.clubStates, clubId));
  return inSeason(save, "plays", fixtureId).chance(Math.max(0.1, chance));
}

/** Whether a goal of his club in a match, counting from 0, is his. */
export function isPeerGoal(save: Save, fixtureId: string, clubId: string, goal: number): boolean {
  const { peer } = save;
  if (!peer || !playsIn(save, peer, clubId, fixtureId)) return false;
  const better = 1 + (peer.level - ratingIn(save.clubStates, clubId)) / 25;
  const share = Math.min(0.45, SHARE[peer.position] * Math.max(0.5, Math.min(1.6, better)));
  return inSeason(save, "goal", fixtureId, goal).chance(share);
}

/** The rival, if he is in the other team of a match. */
export function facedPeer(
  save: Save,
  { id, home, away }: Pick<Fixture, "id" | "home" | "away">,
): PersonRecord | null {
  const known = peerOf(save);
  if (!known || !isPlaying(save)) return null;
  const clubId = peerClub(known.peer);
  if (clubId === save.clubId || ![home, away].includes(clubId)) return null;
  return playsIn(save, known.peer, clubId, id) ? known.person : null;
}

export interface PeerNumbers {
  appearances: number;
  goals: number;
}

/** His matches and goals of this season, up to the end of a week, in all competitions or in one. */
export function peerNumbers(save: Save, week: number, competition?: string): PeerNumbers {
  const numbers = { appearances: 0, goals: 0 };
  const { peer } = save;
  if (!peer || !isPlaying(save)) return numbers;
  const season = seasonFor(save, week);
  peer.spells.forEach((spell, index) => {
    const next = peer.spells[index + 1];
    const from = spell.season < save.season ? 1 : spell.week;
    const until = next ? (next.season < save.season ? 0 : next.week - 1) : SEASON_WEEKS;
    for (const { id, home, away, week: at } of season.fixtures) {
      const { clubId } = spell;
      if (competition && !id.startsWith(`${competition}-r`)) continue;
      const result: MatchResult | undefined = season.results[id];
      if (!result || at < from || at > until || (home !== clubId && away !== clubId)) continue;
      if (!playsIn(save, peer, clubId, id)) continue;
      numbers.appearances += 1;
      const scored = home === clubId ? result.home : result.away;
      for (let goal = 0; goal < scored; goal++) {
        if (isPeerGoal(save, id, clubId, goal)) numbers.goals += 1;
      }
    }
  });
  return numbers;
}

/** Notes how a match against him went, for the player. */
export function noteDuel(draft: Save, result: "won" | "drawn" | "lost"): void {
  if (!draft.peer) return;
  draft.peer.duels[result] += 1;
  draft.peer.last = { season: draft.season, week: draft.week, result };
}

/** Writes down his season, once it is over. */
export function closePeerSeason(draft: Save): void {
  const { peer } = draft;
  if (!peer || !isPlaying(draft)) return;
  const clubId = peerClub(peer);
  const club = clubIn(draft.clubStates, clubId);
  const table = leagueOf(seasonFor(draft, SEASON_WEEKS), draft.clubStates, clubId);
  const place = table.findIndex((row) => row.clubId === clubId) + 1;
  peer.years.push({
    season: seasonLabel(draft.startYear),
    clubId,
    division: club.division,
    position: Math.max(1, place),
    ...peerNumbers(draft, SEASON_WEEKS),
  });
}

/**
 * His summer. He never gets so far away that he is nobody's rival, but there are years in which
 * everything goes right for him, and others in which nothing does.
 */
export function peerSummer(draft: Save, playerClub: string): void {
  const { peer } = draft;
  const person = draft.people[PEER_KEY];
  if (!peer || !isPlaying(draft)) return;
  const rng = inSeason(draft, "summer");
  if (person && person.age >= 34 && (person.age >= 38 || rng.chance(0.25))) {
    person.status = "retired";
    return;
  }
  const yours = overallRating(draft.player);
  const year = rng.weighted([
    { item: rng.int(-3, 3), weight: 70 },
    { item: rng.int(5, 8), weight: 15 },
    { item: rng.int(-8, -5), weight: 15 },
  ]);
  const level = yours + (peer.level - peer.yours) * 0.7 + year;
  // Nobody becomes another player in one summer.
  const step = Math.max(-7, Math.min(9, level - peer.level));
  peer.level = Math.round(Math.max(30, Math.min(94, peer.level + step)));
  peer.yours = yours;

  const club = clubIn(draft.clubStates, peerClub(peer));
  const league = clubIn(draft.clubStates, playerClub);
  const apart = club.country !== league.country || club.division !== league.division;
  const mustGo =
    club.id === playerClub ||
    club.division > homeCountry(club).divisions.length ||
    tooOldFor(club.id, draft.player.age) ||
    !suits(peer.level, club.rating);
  if (mustGo || rng.chance(apart ? 0.4 : 0.1)) movePeer(draft, playerClub);
}

/** He finds another club, and is never the player's team-mate. */
function movePeer(draft: Save, playerClub: string): void {
  const peer = draft.peer!;
  const clubId = clubFor(draft, peer.level, playerClub, peerClub(peer));
  peer.spells.push({ clubId, season: draft.season, week: draft.week });
  if (peer.spells.length > 40) peer.spells.shift();
  const person = draft.people[PEER_KEY];
  if (person) person.clubId = clubId;
}

/** Two of them would be one too many: he leaves a club when the player comes to it. */
export function makeRoom(draft: Save, clubId: string): void {
  if (draft.peer && isPlaying(draft) && peerClub(draft.peer) === clubId) {
    movePeer(draft, clubId);
  }
}

/** Where he has gone, if the player has not heard yet. */
export function peerNews(draft: Save): string | null {
  const known = peerOf(draft);
  if (!known || !isPlaying(draft)) return null;
  const clubId = peerClub(known.peer);
  if (known.peer.known === clubId) return null;
  known.peer.known = clubId;
  return clubId;
}

/** The first weeks have enough new faces in them already. */
const FIRST_WEEK = 3;

/** Whether things between them are as a scene needs them. */
export function matchesPeer(save: Save, moment: PeerMoment): boolean {
  const known = peerOf(save);
  if (moment === "new") {
    const from = FIRST_WEEK + (hashSeed(save.seed, "peer-week") % 3);
    return !known && Boolean(save.peer) && (save.season > 0 || save.week >= from);
  }
  if (!known) return false;
  if (moment === "retired") return !isPlaying(save);
  if (!isPlaying(save)) return false;
  const { peer } = known;
  if (moment === "facing") {
    return clubFixtures(save, save.week).fixtures.some((fixture) => facedPeer(save, fixture));
  }
  if (moment === "won" || moment === "lost") {
    const { last } = peer;
    return last?.season === save.season && last.week === save.week - 1 && last.result === moment;
  }
  const his = ratingIn(save.clubStates, peerClub(peer));
  const ahead = his - ratingIn(save.clubStates, save.clubId);
  return moment === "above"
    ? ahead >= CLEARLY && his >= BIG_CLUB
    : ahead <= -CLEARLY && his <= SMALL_CLUB;
}

/** In how many of the seasons both have finished the player's club ended higher than his. */
export function seasonsAbove(save: Save): { above: number; of: number } {
  const years = (save.peer?.years ?? []).flatMap((his) => {
    const yours = save.history.find(({ season }) => season === his.season);
    return yours ? [{ his, yours }] : [];
  });
  const above = years.filter(
    ({ his, yours }) =>
      yours.division < his.division ||
      (yours.division === his.division && yours.position < his.position),
  );
  return { above: above.length, of: years.length };
}
