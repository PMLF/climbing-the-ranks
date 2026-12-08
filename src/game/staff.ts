import type { Season } from "./competitions";
import { createPerson, personKey, type Person, type Role } from "./people";
import { createRng, hashSeed } from "./rng";
import { tableOf } from "./season";
import type { Save } from "./state";
import {
  CLUBS,
  COUNTRIES,
  WORLD_SEED,
  clubsInDivision,
  getClub,
  getCountry,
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

const isSeatRole = (role: Role): role is SeatRole => (SEAT_ROLES as readonly Role[]).includes(role);
const seatId = (clubId: string, role: SeatRole) => `${clubId}:${role}`;

/** The identity of whoever holds a role now, at the player's club or another. */
export function holderKey(save: Save, role: Role, clubId: string = save.clubId): string {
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
      worldSeed: WORLD_SEED,
      saveSeed: save.seed,
      clubId,
      clubCountryName: getCountry(getClub(clubId).country).name,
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

export interface Changes {
  /** About the player's club and people they know. */
  personal: string[];
  /** Managers changing elsewhere. */
  world: string[];
}

/** What someone leaving a club is to the player, for the news about it. */
function relationTo(role: Role, stillTogether: boolean): string {
  const word =
    { coach: "manager", captain: "captain", rival: "rival", friend: "team-mate" }[role as string] ??
    null;
  if (!word) return "a journalist you know";
  return stillTogether ? `your ${word}` : `your former ${word}`;
}

/** Empties the seats, finds new holders, and moves the people the player knows. */
function replace(draft: Save, leavers: Leaver[], tag: string): Changes {
  const changes: Changes = { personal: [], world: [] };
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
  for (const { person, leaver } of known) {
    const rng = createRng(hashSeed(draft.seed, "move", tag, person.key));
    const rating = (id: string) => draft.clubStates[id]?.rating ?? 50;
    const options = CLUBS.filter((club) => {
      if (club.id === leaver.clubId) return false;
      if (draft.people[holderKey(draft, leaver.role, club.id)]) return false;
      const gap = rating(club.id) - rating(leaver.clubId);
      return leaver.fate === "sacked" ? gap <= 0 && gap >= -20 : Math.abs(gap) <= 10;
    });
    const destination =
      leaver.fate === "retired" || options.length === 0 ? null : rng.pick(options);
    const who = `${person.name}, ${relationTo(person.role, leaver.clubId === draft.clubId)},`;
    const from = getClub(leaver.clubId).name;
    if (destination) {
      person.clubId = destination.id;
      person.status = "moved";
      draft.seats[seatId(destination.id, leaver.role)] = person.key;
      changes.personal.push(
        leaver.fate === "sacked"
          ? `${who} has been sacked by ${from} and joins ${destination.name}.`
          : `${who} has left ${from} for ${destination.name}.`,
      );
    } else {
      person.status = "retired";
      changes.personal.push(`${who} has retired.`);
    }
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
      // A new manager has no opinion of the player yet.
      draft.tags = draft.tags.filter((t) => t !== "coach-backer" && t !== "coach-doubts");
    } else changes.world.push(line);
  }
  return changes;
}

/** Where each club finished against where its strength said it should. */
function finishes(season: Season, states: ClubStates) {
  const result = new Map<string, { under: number; relegated: boolean; last: boolean }>();
  for (const country of COUNTRIES) {
    for (const division of [1, 2] as const) {
      const expected = clubsInDivision(country.id, division, states)
        .sort((a, b) => b.rating - a.rating)
        .map((club) => club.id);
      const table = tableOf(season, states, country.id, division);
      table.forEach((row, index) => {
        result.set(row.clubId, {
          under: index - expected.indexOf(row.clubId),
          relegated: division === 1 && index >= table.length - 2,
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
    if ((finish?.under ?? 0) >= 4 && chance(0.45)) return "sacked";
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

/**
 * The summer's comings and goings at every club. Call it once the new season has begun,
 * with the season that just ended and the clubs as they were during it.
 */
export function summerTurnover(draft: Save, finished: Season, before: ClubStates): Changes {
  const table = finishes(finished, before);
  const leavers: Leaver[] = [];
  for (const club of CLUBS) {
    for (const role of SEAT_ROLES) {
      const rng = createRng(hashSeed(draft.seed, "turnover", draft.season, club.id, role));
      const met = draft.people[holderKey(draft, role, club.id)];
      const fate = summerFate(role, met?.age ?? null, table.get(club.id), rng.chance);
      if (fate) leavers.push({ clubId: club.id, role, fate });
    }
  }
  return replace(draft, leavers, `s${draft.season}`);
}

/**
 * Halfway through a season, clubs in trouble act. A manager the save has marked as under
 * pressure is the first to go when results are poor.
 */
export function midSeasonSackings(draft: Save, season: Season): Changes {
  const leavers: Leaver[] = [];
  for (const country of COUNTRIES) {
    for (const division of [1, 2] as const) {
      const table = tableOf(season, draft.clubStates, country.id, division);
      table.forEach((row, index) => {
        const rng = createRng(hashSeed(draft.seed, "sacking", draft.season, row.clubId));
        const met = draft.people[holderKey(draft, "coach", row.clubId)];
        const shaky = row.clubId === draft.clubId && met?.twist === "under-pressure" && index >= 5;
        const bottom = index === table.length - 1;
        if ((shaky && rng.chance(0.85)) || (bottom && rng.chance(0.4))) {
          leavers.push({ clubId: row.clubId, role: "coach", fate: "sacked" });
        }
      });
    }
  }
  return replace(draft, leavers, `m${draft.season}`);
}
