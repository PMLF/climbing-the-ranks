import type { Season } from "./competitions";
import { bondBetween } from "./characters";
import { createPerson, personKey, type Person, type Role } from "./people";
import { createRng, hashSeed } from "./rng";
import { standings } from "./season";
import type { Save } from "./state";
import {
  COUNTRIES,
  clubsInDivision,
  countryName,
  getClub,
  leagueClubs,
  ratingIn,
  type ClubStates,
} from "./world";

/**
 * Clubs are not frozen. Managers are sacked, captains retire and team-mates move on.
 * Each job at a club is a "seat"; the save only records seats whose holder has changed.
 * People the player knows keep their own identity wherever they go, so they can turn up
 * again as an opponent or a colleague.
 */

export const SEAT_ROLES = ["coach", "captain", "rival", "friend", "journalist"] as const;
export type SeatRole = (typeof SEAT_ROLES)[number];

export const isSeatRole = (role: Role): role is SeatRole =>
  (SEAT_ROLES as readonly Role[]).includes(role);
const seatId = (clubId: string, role: SeatRole) => `${clubId}:${role}`;

/** The identity of whoever holds a role now, at the player's club or another. */
export function holderKey(save: Save, role: Role, clubId: string = save.clubId): string {
  if (role === "selector") return `save:selector:${Math.floor(save.season / 4)}`;
  if (role === "skipper") return `save:skipper:${Math.floor(save.season / 3)}`;
  if (role === "agent" && save.agentCount > 0) return `save:agent:${save.agentCount}`;
  if (!isSeatRole(role)) return personKey(role, clubId, save.partnerCount);
  return save.seats[seatId(clubId, role)] ?? personKey(role, clubId);
}

/** Whoever holds a role at a club. Someone the player has not met is not saved. */
export function personAt(save: Save, role: SeatRole, clubId: string): Person {
  const key = holderKey(save, role, clubId);
  return (
    save.people[key] ??
    createPerson(role, {
      key,
      peopleSeed: save.peopleSeed,
      saveSeed: save.seed,
      clubId,
      clubCountryName: countryName(getClub(clubId).country),
      playerNationality: save.player.nationality,
      playerLastName: save.player.lastName,
    })
  );
}

type Fate = "sacked" | "moved" | "retired";

interface Leaver {
  clubId: string;
  role: SeatRole;
  fate: Fate;
}

/** Someone the player knows changing club, or stopping. */
export interface Move {
  who: string;
  label: string;
  to: string | null;
}

export interface Changes {
  moves: Move[];
  /** About the player's club. */
  personal: string[];
  /** Managers changing elsewhere. */
  world: string[];
}

/** What someone leaving a club is to the player, for the news about it. */
function relationTo(role: Role, stillTogether: boolean): string {
  const word =
    { coach: "manager", captain: "captain", rival: "rival", friend: "team-mate" }[role as string] ??
    null;
  if (!word) return "A journalist you know";
  return stillTogether ? `Your ${word}` : `Your former ${word}`;
}

/** Tags that are really about the person in a job. A new one starts with a clean slate. */
const TAGS_ABOUT: Partial<Record<SeatRole, string[]>> = {
  coach: ["coach-backer", "coach-doubts"],
  captain: ["captain-grudge"],
  rival: ["rival-beaten", "rival-respect", "humiliated", "rival-injured"],
};

/** Empties the seats, finds new holders, and moves the people the player knows. */
function replace(draft: Save, leavers: Leaver[], tag: string): Changes {
  const changes: Changes = { moves: [], personal: [], world: [] };
  const known: { person: Person; leaver: Leaver }[] = [];
  const replaced: { leaver: Leaver; old: Person }[] = [];

  for (const leaver of leavers) {
    const old = personAt(draft, leaver.role, leaver.clubId);
    const met = draft.people[old.key];
    if (met) known.push({ person: met, leaver });
    replaced.push({ leaver, old });
    draft.seats[seatId(leaver.clubId, leaver.role)] =
      `${personKey(leaver.role, leaver.clubId)}:${tag}`;
  }

  // People the player knows find somewhere else to go, or stop.
  const inLeagues = leagueClubs(draft.clubStates);
  for (const { person, leaver } of known) {
    const rng = createRng(hashSeed(draft.seed, "move", tag, person.key));
    const from = ratingIn(draft.clubStates, leaver.clubId);
    const options = inLeagues.filter((club) => {
      if (club.id === leaver.clubId) return false;
      if (draft.people[holderKey(draft, leaver.role, club.id)]) return false;
      const gap = club.rating - from;
      return leaver.fate === "sacked" ? gap <= 0 && gap >= -20 : Math.abs(gap) <= 10;
    });
    const destination =
      leaver.fate === "retired" || options.length === 0 ? null : rng.pick(options);
    const label = relationTo(person.role, leaver.clubId === draft.clubId);
    if (destination) {
      person.clubId = destination.id;
      person.status = "moved";
      draft.seats[seatId(destination.id, leaver.role)] = person.key;
    } else person.status = "retired";
    changes.moves.push({ who: person.key, label, to: destination?.id ?? null });
  }

  // Feelings about someone leave the dressing room with them.
  for (const { leaver } of replaced) {
    if (leaver.clubId !== draft.clubId) continue;
    const theirs = TAGS_ABOUT[leaver.role] ?? [];
    draft.tags = draft.tags.filter((name) => !theirs.includes(name));
  }

  for (const { leaver, old } of replaced) {
    if (leaver.role !== "coach") continue;
    const club = getClub(leaver.clubId).name;
    const arrival = personAt(draft, "coach", leaver.clubId).name;
    const line =
      leaver.fate === "retired"
        ? `${arrival} replaces the retiring ${old.name} at ${club}.`
        : `${arrival} replaces ${old.name} as manager of ${club}.`;
    if (leaver.clubId === draft.clubId) {
      changes.personal.push(line);
    } else changes.world.push(line);
  }
  return changes;
}

/** Where each club finished against where its strength said it should. */
function finishes(season: Season, states: ClubStates) {
  const result = new Map<string, { under: number; relegated: boolean; last: boolean }>();
  for (const country of COUNTRIES) {
    for (const { tier: division, down } of country.divisions) {
      const expected = clubsInDivision(country.id, division, states)
        .sort((a, b) => b.rating - a.rating)
        .map((club) => club.id);
      const table = standings(season, country.id, division);
      table.forEach((row, index) => {
        result.set(row.clubId, {
          under: index - expected.indexOf(row.clubId),
          relegated: index >= table.length - down,
          last: index === table.length - 1,
        });
      });
    }
  }
  return result;
}

/** What becomes of one person over a summer. Age only counts for people the player knows. */
function summerFate(
  role: SeatRole,
  age: number | null,
  finish: { under: number; relegated: boolean } | undefined,
  chance: (p: number) => boolean,
): Fate | null {
  if (role === "coach") {
    if (age !== null && age >= 64) return "retired";
    if (finish?.relegated && chance(0.7)) return "sacked";
    if ((finish?.under ?? 0) >= 7 && chance(0.45)) return "sacked";
    return chance(0.06) ? "moved" : null;
  }
  if (role === "journalist") return chance(0.07) ? "moved" : null;
  if (age !== null && age >= 34) return chance(0.7) ? "retired" : null;
  if (role === "captain") {
    if (age === null && chance(0.1)) return "retired";
    return chance(0.08) ? "moved" : null;
  }
  return chance(0.25) ? "moved" : null;
}

/** The people at the player's club whose leaving is worth a scene. */
const GOODBYE_ROLES: readonly Role[] = ["coach", "captain", "rival", "friend"];

type Departure = Save["departures"][number];

/** Why someone is going, judged on how they get on with the player and the manager. */
export function reasonFor(draft: Save, person: Person, fate: Fate): Departure["reason"] {
  if (fate === "sacked") return "sacked";
  // A manager who goes has taken another job: only players ask out or are pushed.
  if (person.role === "coach") return "choice";
  if ((draft.relationships[person.key] ?? 0) <= -15) return "wants-out";
  const coach = draft.people[holderKey(draft, "coach")];
  if (coach && bondBetween(person, coach, draft.peopleSeed) === "tension") {
    return "pushed-out";
  }
  return "choice";
}

/** Lets someone go now: their job is filled and they find a club, or stop. */
export function letGo(draft: Save, departure: Departure): Changes {
  const person = draft.people[departure.key];
  const clubId = person?.clubId;
  const role = departure.role as SeatRole;
  if (!person || !clubId || holderKey(draft, role, clubId) !== departure.key) {
    return { moves: [], personal: [], world: [] };
  }
  const fate: Fate = departure.reason === "sacked" ? "sacked" : "moved";
  return replace(draft, [{ clubId, role, fate }], `d${draft.season}w${draft.week}`);
}

/** In January a team-mate the player knows may be on the way out. */
export function winterDepartures(draft: Save, week: number): void {
  const rng = createRng(hashSeed(draft.seed, "winter", draft.season));
  for (const role of ["friend", "rival", "captain"] as const) {
    const person = draft.people[holderKey(draft, role)];
    if (!person || draft.departures.length > 0 || !rng.chance(0.14)) continue;
    draft.departures.push({
      key: person.key,
      role,
      reason: reasonFor(draft, person, "moved"),
      week,
    });
  }
}

/**
 * The summer's comings and goings at every club. Call it once the new season has begun,
 * with the season that just ended and the clubs as they were during it. One departure
 * from the player's own club is held back so the two of them can say goodbye.
 */
export function summerTurnover(
  draft: Save,
  finished: Season,
  before: ClubStates,
  stayed = true,
): Changes {
  const table = finishes(finished, before);
  const leavers: Leaver[] = [];
  // Departures already brewing from the season go first.
  const brewing = draft.departures;
  draft.departures = [];
  let goodbye: Departure | null = null;
  for (const club of leagueClubs(before)) {
    for (const role of SEAT_ROLES) {
      const rng = createRng(hashSeed(draft.seed, "turnover", draft.season, club.id, role));
      const met = draft.people[holderKey(draft, role, club.id)];
      const promised = met ? brewing.find((entry) => entry.key === met.key) : undefined;
      const fate = promised
        ? "moved"
        : summerFate(role, met?.age ?? null, table.get(club.id), rng.chance);
      if (!fate) continue;
      const ours = stayed && club.id === draft.clubId && GOODBYE_ROLES.includes(role);
      if (ours && met && fate !== "retired" && !goodbye) {
        goodbye = {
          key: met.key,
          role,
          reason: promised?.reason ?? reasonFor(draft, met, fate),
          week: 1,
        };
        continue;
      }
      leavers.push({ clubId: club.id, role, fate });
    }
  }
  const changes = replace(draft, leavers, `s${draft.season}`);
  if (goodbye) draft.departures = [goodbye];
  return changes;
}

/**
 * Halfway through a season, clubs in trouble act. A manager the save has marked as under
 * pressure is the first to go when results are poor.
 */
export function midSeasonSackings(draft: Save, season: Season): Changes {
  const leavers: Leaver[] = [];
  for (const country of COUNTRIES) {
    for (const { tier } of country.divisions) {
      const table = standings(season, country.id, tier);
      table.forEach((row, index) => {
        const rng = createRng(hashSeed(draft.seed, "sacking", draft.season, row.clubId));
        const met = draft.people[holderKey(draft, "coach", row.clubId)];
        const shaky =
          row.clubId === draft.clubId &&
          met?.twist === "under-pressure" &&
          index >= table.length / 2;
        const bottom = index === table.length - 1;
        if ((shaky && rng.chance(0.85)) || (bottom && rng.chance(0.4))) {
          leavers.push({ clubId: row.clubId, role: "coach", fate: "sacked" });
        }
      });
    }
  }
  return replace(draft, leavers, `m${draft.season}`);
}
