import { SEASON_WEEKS, seasonLabel } from "./calendar";
import { EUROPEAN_CUPS, isEuropean, tableIn, type Season } from "./competitions";
import { GOOD_SEASON, POSITION_GROUP } from "./moments";
import { NATIONS } from "./national/nations";
import { nationalSeasonFor } from "./national/save";
import { FINALS } from "./national/season";
import { nameFor } from "./people";
import { overallRating, POSITIONS, type Position } from "./player";
import { PEER_KEY, peerClub, peerNumbers, peerOf } from "./peer";
import { createRng, hashSeed } from "./rng";
import type { Save } from "./state";
import {
  ABROAD_CLUBS,
  CLUBS,
  COUNTRIES,
  clubIn,
  clubsInDivision,
  divisionName,
  homeCountry,
  isAbroad,
  type ClubStates,
} from "./world";

/**
 * How the player compares with the best in the world. The others are invented: a cast that
 * belongs to the career, each with a country, a club and a peak, who grow up, fade and make
 * way for new ones. Every season they and the player are judged by the same rules.
 */

const STARS = 80;
/** From the first season as a star, at 18, to the last. */
const STAR_FROM = 18;
const STAR_YEARS = 16;
/** A career is told where it stands from here up. */
export const RANKED = 50;
/** As many are on the shortlist for World Player of the Year. */
export const SHORTLIST = 30;
export const TOP_ROWS = 5;
export const WORLD_PLAYER = "World Player of the Year";

export interface Star {
  id: string;
  name: string;
  age: number;
  position: Position;
  nationality: string;
  clubId: string;
  level: number;
}

/** Every club, the biggest first, by what they are rather than how last season went. */
const BIGGEST = [...CLUBS, ...ABROAD_CLUBS].sort(
  (a, b) => b.rating - a.rating || a.id.localeCompare(b.id),
);

/** The invented players of one season. */
export function starsOf(seed: number, startYear: number, states: ClubStates): Star[] {
  const clubs = BIGGEST.filter((club) => isAbroad(club) || clubIn(states, club.id).division === 1);
  const taken = new Set<string>();
  return Array.from({ length: STARS }, (_, slot) => {
    const clock = startYear + Math.floor((slot * STAR_YEARS) / STARS);
    const generation = Math.floor(clock / STAR_YEARS);
    const season = clock % STAR_YEARS;
    const rng = createRng(hashSeed(seed, "star", slot, generation));
    const nationality = rng.weighted(
      NATIONS.map((nation) => ({
        item: nation.name,
        weight: Math.max(1, nation.rating - 66) ** 2,
      })),
    );
    const position = rng.pick(POSITIONS);
    let name = nameFor(nationality, rng, true);
    const spare = createRng(hashSeed(seed, "star-name", slot, generation));
    for (let tries = 0; taken.has(name) && tries < 20; tries++) {
      name = nameFor(nationality, spare, true);
    }
    taken.add(name);
    const peak = 76 + 15 * rng.next() ** 1.1;
    const age = STAR_FROM + season;
    const level = peak - Math.max(0, 25 - age) * 1.8 - Math.max(0, age - 30) * 1.5;
    // They change clubs every four years, and the better they are, the bigger the club.
    const spell = createRng(hashSeed(seed, "star-club", slot, generation, Math.floor(season / 4)));
    const reach = level >= 84 ? 14 : level >= 78 ? 30 : 60;
    const club = clubs[Math.floor(spell.next() * Math.min(reach, clubs.length))]!;
    return {
      id: `star-${slot}-${generation}`,
      name,
      age,
      position,
      nationality,
      clubId: club.id,
      level,
    };
  });
}

/** What a club's season adds to the players of its team. */
function clubPoints(season: Season, states: ClubStates, clubId: string): number {
  const club = clubIn(states, clubId);
  const { winners } = season;
  const europe =
    winners.champions === clubId
      ? 4
      : winners.europa === clubId
        ? 1.5
        : winners.conference === clubId
          ? 0.5
          : 0;
  if (isAbroad(club)) return europe - Math.max(0, 80 - club.rating) * 0.3;
  const country = homeCountry(club);
  const rivals = clubsInDivision(country.id, club.division, states);
  const level = rivals.reduce((sum, rival) => sum + rival.rating, 0) / rivals.length;
  // Great seasons in modest leagues impress fewer people.
  const stage = Math.max(0, 74 - level) * 0.5;
  const title = club.division === 1 && winners[`${country.id}-1`] === clubId ? 2 : 0;
  const cup = winners[`cup-${country.id}`] === clubId ? 0.5 : 0;
  return europe + title + cup - stage;
}

export interface Ranked {
  name: string;
  clubId: string;
  isYou: boolean;
}

export interface Ranking {
  /** The player's place, from 1. */
  place: number;
  top: Ranked[];
}

/** Ranks the world's players on the season so far. Meant for its end. */
export function worldRanking(save: Save, season: Season): Ranking {
  const { stats, player, clubStates } = save;
  const club = (id: string) => clubPoints(season, clubStates, id);
  const others = starsOf(save.seed, save.startYear, clubStates).map((star) => {
    const luck = createRng(hashSeed(save.seed, "star-season", star.id, save.startYear));
    return {
      name: star.name,
      clubId: star.clubId,
      isYou: false,
      points: star.level + luck.next() * 4 + club(star.clubId),
    };
  });
  // The player's own rival is judged like everybody else.
  const rival = peerOf(save);
  if (rival && rival.person.status !== "retired") {
    const clubId = peerClub(rival.peer);
    const luck = createRng(hashSeed(save.seed, "star-season", PEER_KEY, save.startYear));
    const points = rival.peer.level + luck.next() * 4 + club(clubId);
    others.push({ name: rival.person.name, clubId, isYou: false, points });
  }
  const average = stats.rated > 0 ? stats.ratingTotal / stats.rated : 0;
  const usual = GOOD_SEASON[POSITION_GROUP[player.position]];
  const showing = Math.max(-8, Math.min(5, (average - usual) * 3));
  // Someone who hardly played is not among the best that year, however good.
  const missed = Math.max(0, 1 - stats.appearances / 30) * 20;
  const country =
    save.national.seasonCaps > 0 && nationalSeasonFor(save).won.includes(FINALS) ? 3 : 0;
  const you = {
    name: player.name,
    clubId: save.clubId,
    isYou: true,
    points: overallRating(player) + showing - missed + country + club(save.clubId),
  };
  const order = [...others, you].sort((a, b) => b.points - a.points);
  return {
    place: order.indexOf(you) + 1,
    top: order.slice(0, TOP_ROWS).map(({ name, clubId, isYou }) => ({ name, clubId, isYou })),
  };
}

/** The most goals anyone else scores in the player's league. */
export function topScorer(save: Save, season: Season, leagueId: string): number {
  return Math.max(
    // The career rival has goals of his own to count.
    peerNumbers(save, SEASON_WEEKS, leagueId).goals,
    ...tableIn(season, leagueId).map((row) => {
      if (row.clubId === save.clubId) return 0;
      const rng = createRng(hashSeed(save.seed, "scorer", save.startYear, row.clubId));
      return Math.round(row.goalsFor * (0.24 + rng.next() * 0.16));
    }),
  );
}

/** The steps from a first contract to the top, in the order they usually come. */
export const STEPS = [
  { id: "regular", label: "Play 20 matches in a season" },
  { id: "first-division", label: "Play in a first division" },
  { id: "cap", label: "Win a cap for your country" },
  { id: "europe", label: "Play in Europe" },
  { id: "title", label: "Win a first division or a European cup" },
  { id: "ranked", label: `Be one of the world’s best ${RANKED}` },
  { id: "shortlist", label: `Make the shortlist for ${WORLD_PLAYER}` },
  { id: "podium", label: "Finish in the world’s top three" },
  { id: "best", label: `Be named ${WORLD_PLAYER}` },
] as const;
export type StepId = (typeof STEPS)[number]["id"];

/** Notes every step the player has taken by now. Careers from before this count what is known. */
export function takeSteps(draft: Save): void {
  const { stats, history, trophies } = draft;
  const playing = stats.appearances > 0;
  const division = clubIn(draft.clubStates, draft.clubId).division;
  if (stats.appearances >= 20 || history.some((year) => year.appearances >= 20)) {
    reach(draft, "regular");
  }
  if (
    (playing && division === 1) ||
    history.some((year) => year.division === 1 && year.appearances > 0)
  ) {
    reach(draft, "first-division");
  }
  if (draft.national.caps > 0) reach(draft, "cap");
  // The matches the player took part in are the ones kept apart.
  if (Object.keys(draft.overrides).some((id) => isEuropean(id.split("-")[0]!))) {
    reach(draft, "europe");
  }
  const titles = [
    ...COUNTRIES.map((country) => `${divisionName(country.id, 1)} champions`),
    ...Object.values(EUROPEAN_CUPS).map((name) => `${name} winners`),
  ];
  if (trophies.some((trophy) => titles.includes(trophy.name))) reach(draft, "title");
}

/** Works out the season's ranking and keeps it until the winner is named in the autumn. */
export function rankSeason(draft: Save, season: Season): void {
  const { place, top } = worldRanking(draft, season);
  draft.world.last = { season: seasonLabel(draft.startYear), place, top, open: place <= SHORTLIST };
  if (place > SHORTLIST) {
    draft.world.best = Math.min(place, draft.world.best ?? place);
  }
  if (place <= RANKED) reach(draft, "ranked");
  if (place <= SHORTLIST) reach(draft, "shortlist");
}

/** Names the winner. A place on the shortlist becomes a place in the world. */
export function reveal(draft: Save): void {
  const { last } = draft.world;
  if (!last?.open) return;
  last.open = false;
  draft.world.best = Math.min(last.place, draft.world.best ?? last.place);
  if (last.place <= 3) reach(draft, "podium");
  if (last.place > 1) return;
  reach(draft, "best");
  draft.trophies.push({ season: last.season, name: WORLD_PLAYER, kind: "individual" });
}

/** Notes a step the first time it is taken. */
export function reach(draft: Save, step: StepId): void {
  if (!draft.world.steps.includes(step)) draft.world.steps.push(step);
}
