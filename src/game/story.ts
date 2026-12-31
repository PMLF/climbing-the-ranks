import { stand, startAgain, takerNote } from "./takers";
import { rollCheck, REWARDS, type Roll, type Risk, type Tier } from "./dice";
import {
  EVENTS,
  isCommon,
  getEvent,
  restOf,
  type Effect,
  type EventOption,
  type Outcome,
  type Requirements,
  type StoryEvent,
} from "./events";
import { createPerson, type Role, sharesLanguage } from "./people";
import { holderKey, isSeatRole } from "./staff";
import {
  ATTRIBUTE_NAMES,
  MAX_ATTRIBUTE,
  attributeModifier,
  energyModifier,
  flawModifier,
} from "./player";
import { createRng, hashSeed } from "./rng";
import type { Cause, Save } from "./state";
import { gainWeeks, ownClub, renew, signFor, yearsLeft } from "./contracts";
import { isTransferWindow, SEASON_WEEKS, WINTER_WINDOW } from "./calendar";
import { getTeam, nationOf } from "./national/nations";
import { tableIn, type Fixture } from "./competitions";
import { clubFixtures, seasonFor } from "./seasonData";
import { hearsOf, tableIdOf } from "./season";
import { clubIn, countryName, getClub, leagueClubs, ratingIn, tooOldFor } from "./world";
import { CAPTAIN_TAG, hasAnotherCaptain, isCaptain, whoIs } from "./captaincy";
import { makeRoom, matchesPeer, meetPeer } from "./peer";
import { loanClubs, mayGoOnLoan } from "./loans";
import { earnShirt, giveShirt, newShirt, shirtOf } from "./shirts";
import { FIRST_DATES } from "./dates";
import { MEETINGS } from "./meetings";
import { farewellEvent, farewellWords, reunionWords, type DepartureReason } from "./farewell";

/**
 * The story engine. Functions that take a `draft` change it directly: callers pass a
 * copy of the save (see game.ts), never the live object.
 */

/** Tags that belong to one club's dressing room and are dropped when the player moves. */
const CLUB_TAGS = [
  "coach-doubts",
  "coach-backer",
  "captain-grudge",
  "dressing-room-friend",
  "rival-beaten",
  "rival-respect",
  "humiliated",
  "vice-captain",
  CAPTAIN_TAG,
  "rival-injured",
];

/** Tags about the agent of the moment. */
const AGENT_TAGS = ["agent-suspicious", "agent-resolved", "new-agent"];

/** Two opinions the same person cannot hold at once. */
const OPPOSITES: Record<string, string> = {
  "coach-doubts": "coach-backer",
  "coach-backer": "coach-doubts",
  "agent-resolved": "agent-suspicious",
  "agent-suspicious": "agent-resolved",
};

/** Form, morale and energy: how the player is feeling going into a roll. */
export function formModifier(save: Save): number {
  let modifier = energyModifier(save.player.energy);
  if (save.player.morale >= 80) modifier += 1;
  if (save.player.morale <= 30) modifier -= 1;
  if (save.player.form >= 3) modifier += 1;
  if (save.player.form <= -3) modifier -= 1;
  return modifier;
}

export function relationshipOf(save: Save, personKeyValue: string | undefined): number {
  return personKeyValue ? (save.relationships[personKeyValue] ?? 0) : 0;
}

type Report = NonNullable<Save["lastResult"]>["matches"][number];

/** The club's goals and the other side's in a match report. */
function goalsIn(report: Report, clubId: string): [ours: number, theirs: number] {
  const [home = 0, away = 0] = (report.score.split(" ")[0] ?? "").split("–").map(Number);
  return report.homeId === clubId ? [home, away] : [away, home];
}

/** Whether last week's match went the way a scene is about. */
function matchesLast(save: Save, need: Requirements): boolean {
  const asks =
    need.benched ||
    need.leftOut ||
    need.last ||
    need.minGoals ||
    need.minRating ||
    need.maxRating !== undefined;
  if (!asks) return true;
  const report = save.lastResult?.matches.at(-1);
  // The player may have changed clubs since.
  if (!report || ![report.homeId, report.awayId].includes(save.clubId)) return false;
  const [ours, theirs] = goalsIn(report, save.clubId);
  if (need.benched && report.involvement !== "unused") return false;
  if (need.leftOut && !["unused", "left-out"].includes(report.involvement)) return false;
  if (need.last === "won" && ours <= theirs) return false;
  if (need.last === "lost" && ours >= theirs) return false;
  if (need.minGoals && report.goals < need.minGoals) return false;
  if (need.minRating && (report.rating ?? 0) < need.minRating) return false;
  return need.maxRating === undefined || (report.rating ?? 10) <= need.maxRating;
}

/** This many rating points between two clubs, and one of them is a giant to the other. */
const WORLDS_APART = 14;

/** Whether this week's matches are the kind a scene is about. */
function matchesWeek(save: Save, need: Requirements): boolean {
  if (!need.match && !need.final && !need.oldClub && !need.against) return true;
  const { fixtures } = clubFixtures(save, save.week);
  if (fixtures.length === 0) return false;
  if (need.final && !fixtures.some((fixture) => fixture.roundName === "Final")) return false;
  if (need.against) {
    const own = ratingIn(save.clubStates, save.clubId);
    const worlds = need.against === "giant" ? 1 : -1;
    const far = ({ home, away }: Fixture) => {
      const other = ratingIn(save.clubStates, home === save.clubId ? away : home);
      return (other - own) * worlds >= WORLDS_APART;
    };
    if (!fixtures.some(far)) return false;
  }
  const left = save.clubs.map((spell) => spell.clubId).filter((id) => id !== save.clubId);
  return (
    !need.oldClub || fixtures.some(({ home, away }) => left.includes(home) || left.includes(away))
  );
}

/** Someone who feels like this about the player, or worse, is not going to stay for long. */
const COLD = -20;
export const isCold = (save: Save, key: string): boolean => relationshipOf(save, key) <= COLD;

/** Places from the top that count as a title race, and from the bottom as trouble. */
const NEAR_TOP = 2;
const NEAR_BOTTOM = 4;

/** Whether the club's season is the kind a scene is about. */
function matchesSeason(save: Save, need: Requirements): boolean {
  if (need.cold && !isCold(save, holderKey(save, need.cold))) return false;
  const last = save.history.at(-1);
  if (need.moved) {
    if (last?.clubId !== save.clubId) return false;
    // Division 1 is the highest.
    const change = last.division - clubIn(save.clubStates, save.clubId).division;
    if (need.moved === "up" ? change <= 0 : change >= 0) return false;
  }
  if (need.minYearsHere !== undefined) {
    const elsewhere = save.history.findLastIndex((year) => year.clubId !== save.clubId);
    if (save.history.length - 1 - elsewhere < need.minYearsHere) return false;
  }
  if (need.goalless && (save.stats.goals > 0 || save.stats.appearances < 6)) return false;
  if (!need.table) return true;
  const season = seasonFor(save, save.week - 1);
  const own = tableIdOf(season, save.clubStates, save.clubId);
  const table = own ? tableIn(season, own) : [];
  const place = table.findIndex((row) => row.clubId === save.clubId);
  if (place < 0) return false;
  return need.table === "top"
    ? place < NEAR_TOP
    : place >= table.length - Math.min(NEAR_BOTTOM, table.length / 4);
}

/** Whether this is the player's first time at the club. Coming back from a loan is not. */
export const isNewHere = (save: Save): boolean =>
  save.history.at(-1)?.clubId !== save.clubId &&
  !save.clubs.slice(0, -1).some((spell) => spell.clubId === save.clubId);

/** Scenes that change a contract or a club have to wait while the player belongs to another one. */
const movesOn = (event: StoryEvent): boolean =>
  event.options.some(({ outcomes }) =>
    Object.values(outcomes).some(({ effects }) =>
      effects?.some(({ type }) => type === "transfer" || type === "renew"),
    ),
  );

/** Set once a parent has begun to forget. */
export const FORGETS_TAG = "parent-forgets";
/** Whether the scene is written for a parent who is still who he was. */
const needsParent = (save: Save, event: StoryEvent): boolean =>
  save.tags.includes(FORGETS_TAG) &&
  event.roles.includes("parent") &&
  !event.id.startsWith("forget-");

/** Whether the scene is written for somebody in another place: with a captain, or for sale. */
const isElsewhere = (save: Save, event: StoryEvent): boolean =>
  (isCaptain(save) && hasAnotherCaptain(event, getEvent)) ||
  (save.loan !== null && movesOn(event)) ||
  // The other parent steps in, unless they are both in it.
  (needsParent(save, event) && event.roles.includes("parent2"));

/** Whether a story still to come has the captain in it. */
export const captainIsNeeded = (save: Save): boolean =>
  save.scheduled.some(({ eventId }) => {
    const event = getEvent(eventId);
    return event && hasAnotherCaptain(event, getEvent);
  });

/** Whether the player is who, and where, a scene needs. */
function matchesPlayer(save: Save, need: Requirements): boolean {
  const { player } = save;
  if (need.minAge !== undefined && player.age < need.minAge) return false;
  if (need.maxAge !== undefined && player.age > need.maxAge) return false;
  if (need.minForm !== undefined && player.form < need.minForm) return false;
  if (need.maxForm !== undefined && player.form > need.maxForm) return false;
  if (need.positions && !need.positions.includes(player.position)) return false;
  if (need.contractEnding && (save.loan || yearsLeft(save) > 1)) return false;
  if (need.onLoan && !save.loan) return false;
  if (need.loanable && (save.loan || !mayGoOnLoan(save, { share: save.week / SEASON_WEEKS }))) {
    return false;
  }
  if (need.fit && save.injuredUntil >= save.week) return false;
  if (need.newClub && !isNewHere(save)) return false;
  const country = countryName(getClub(save.clubId).country);
  if (need.countries && !need.countries.includes(getClub(save.clubId).country)) return false;
  if (need.abroad !== undefined && need.abroad !== (country !== player.nationality)) return false;
  if (need.background && need.background !== player.backgroundId) return false;
  if (!need.newLanguage) return true;
  // Someone who already played in this language has had time to learn it.
  const before = need.newClub ? save.history.at(-1)?.clubId : undefined;
  const spoken = [player.nationality];
  if (before) spoken.push(countryName(getClub(before).country));
  return !spoken.some((other) => sharesLanguage(country, other));
}

/** Whether a story belongs to this career. It never changes its mind. */
const happensHere = (save: Save, id: string, share: number): boolean =>
  createRng(hashSeed(save.seed, "career", id)).chance(share);

export function meetsRequirements(save: Save, event: StoryEvent): boolean {
  const need = event.requires;
  if (!need) return true;
  if (need.careers !== undefined && !happensHere(save, event.id, need.careers)) return false;
  if (need.minWeek !== undefined && save.week < need.minWeek) return false;
  if (need.maxWeek !== undefined && save.week > need.maxWeek) return false;
  if (need.window && !isTransferWindow(save.week)) return false;
  if (need.tagsAll?.some((tag) => !save.tags.includes(tag))) return false;
  if (need.tagsNone?.some((tag) => save.tags.includes(tag))) return false;
  if (need.peer && !matchesPeer(save, need.peer)) return false;
  return (
    matchesPlayer(save, need) &&
    matchesLast(save, need) &&
    matchesSeason(save, need) &&
    matchesWeek(save, need)
  );
}

/** Whether a scene may come up as far as earlier seasons are concerned. */
function isFresh(save: Save, event: StoryEvent): boolean {
  if (!save.everSeen.includes(event.id)) return true;
  const rest = restOf(event);
  return rest !== null && save.season - (save.lastSeen[event.id] ?? 0) > rest;
}

/** With someone new in this place, the scenes that are once with each of them may come up. */
function startAfresh(draft: Save, role: Role): void {
  draft.everSeen = draft.everSeen.filter((id) => {
    const event = getEvent(id);
    return !(event?.again && event.roles.includes(role));
  });
}

/** Which way of telling a goodbye or a reunion has not been used for longest. */
export function freshWords(save: Save, kind: string, flavour: string, count: number): number {
  const last = Array.from({ length: count }, () => -1);
  for (const [id, season] of Object.entries(save.lastSeen)) {
    const [seenKind, seenFlavour, , words = "0"] = id.split(":");
    const at = Number(words);
    if (seenKind !== kind || seenFlavour !== flavour || !(at < count)) continue;
    last[at] = Math.max(last[at] ?? -1, season);
  }
  const longest = Math.min(...last);
  const free = last.flatMap((season, words) => (season === longest ? [words] : []));
  return createRng(hashSeed(save.seed, kind, flavour, save.season, save.week)).pick(free);
}

/** How many storylines can be running before no new one starts. */
const STORYLINES_AT_ONCE = 3;
/** A chapter further off than this many weeks is not on anyone's mind yet. */
const SOON = 30;

/** How many storylines begin in one season. There are enough for a whole career. */
const STORYLINES_A_SEASON = 2;

/** Whether there is no room for the start of another storyline. */
function storiesFull(save: Save): boolean {
  const running = save.scheduled.filter((entry) => entry.week - save.week <= SOON).length;
  const begun = save.seenEvents.filter((id) => getEvent(id)?.opensStory).length;
  return running >= STORYLINES_AT_ONCE || begun >= STORYLINES_A_SEASON;
}

/** The events that could happen this week. */
export function eligibleEvents(save: Save): StoryEvent[] {
  const full = storiesFull(save);
  // Once a season is enough: nobody meets someone new every other week.
  const met = MEETINGS.some(({ id }) => save.seenEvents.includes(id));
  return EVENTS.filter(
    (event) =>
      !event.followUp &&
      !save.seenEvents.includes(event.id) &&
      !(event.opensStory && full) &&
      !(met && MEETINGS.includes(event)) &&
      isFresh(save, event) &&
      !isElsewhere(save, event) &&
      meetsRequirements(save, event),
  );
}

/**
 * How likely a scene is in a week when so many could come up. Fewer left means more quiet
 * weeks, so that a career does not run out of them in its first years.
 */
const sceneChance = (left: number): number => clamp(left / 60, 0.2, 0.6);

export interface Scene {
  eventId: string;
  /** Set when the scene concerns particular people rather than whoever holds a job. */
  cast?: Partial<Record<Role, string>>;
  /** The choice that led here. */
  cause?: Cause;
}

/** Seasons before the same old face is worth another scene. */
const REUNION_REST = 3;
/** Seasons before a reunion is told in the same way again, whoever it is with. */
const WORDS_REST = 8;
const REUNION_ROLES: readonly Role[] = ["coach", "captain", "rival", "friend"];

/** Someone from the past in this week's opposition, if they have not met again yet. */
function reunion(draft: Save): Scene | null {
  if (draft.seenEvents.some((id) => id.startsWith("reunion:"))) return null;
  const opponents = clubFixtures(draft, draft.week).fixtures.map(({ home, away }) =>
    home === draft.clubId ? away : home,
  );
  const old = Object.values(draft.people).find(
    (person) =>
      person.clubId &&
      opponents.includes(person.clubId) &&
      person.metAt &&
      person.status !== "retired" &&
      REUNION_ROLES.includes(person.role) &&
      draft.season - (draft.reunions[person.key] ?? -REUNION_REST) >= REUNION_REST,
  );
  if (!old) return null;
  const again = draft.reunions[old.key] !== undefined;
  const cold = (draft.relationships[old.key] ?? 0) <= -15;
  const tone = again ? (cold ? "cold-again" : "warm-again") : cold ? "cold" : "warm";
  const words = freshWords(draft, "reunion", tone, reunionWords(tone));
  const told = REUNION_ROLES.map((role) => draft.lastSeen[`reunion:${tone}:${role}:${words}`]);
  if (told.some((season) => season !== undefined && draft.season - season < WORDS_REST)) {
    return null;
  }
  draft.reunions[old.key] = draft.season;
  return {
    eventId: `reunion:${tone}:${old.role}:${words}`,
    cast: { [old.role]: old.key },
  };
}

/**
 * The next part of a storyline, if one is due. A storyline that no longer makes sense (the
 * player left the club, or someone it is about has gone) ends quietly. Otherwise, a new
 * manager or journalist simply takes the old one's place in it.
 */
function nextChapterDue(draft: Save): Scene | null {
  const due = draft.scheduled
    .filter((entry) => entry.week <= draft.week)
    .sort((a, b) => a.week - b.week);
  for (const entry of due) {
    draft.scheduled = draft.scheduled.filter((other) => other !== entry);
    const scene = sceneOf(draft, entry);
    if (scene) return scene;
  }
  return null;
}

/** Something still to come as a scene, or null if it no longer makes sense. */
export function sceneOf(save: Save, entry: Save["scheduled"][number]): Scene | null {
  const event = getEvent(entry.eventId);
  if (!event || (entry.clubId && entry.clubId !== save.clubId)) return null;
  const cast: Partial<Record<Role, string>> = {};
  for (const [role, key] of Object.entries(entry.cast) as [Role, string][]) {
    if (holderKey(save, role) === key) cast[role] = key;
    // Family, friends and partners cannot be replaced by someone else.
    else if (!isSeatRole(role) || event.same?.includes(role)) return null;
  }
  return { eventId: event.id, cast, cause: entry.cause };
}

/** A goodbye, told in a way that has not been used for longest. */
export const goodbyeTo = (save: Save, reason: DepartureReason, role: Role): StoryEvent =>
  farewellEvent(reason, role, freshWords(save, "farewell", reason, farewellWords(reason)))!;

/** This many scenes in a season are about the career rival. */
const PEER_SCENES = 3;

/** A scene about the career rival, if what happened between them calls for one. */
function peerScene(save: Save, eligible: StoryEvent[]): StoryEvent | null {
  const seen = save.seenEvents.filter((id) => getEvent(id)?.requires?.peer).length;
  if (seen >= PEER_SCENES) return null;
  const rng = createRng(hashSeed(save.seed, "peer-scene", save.season, save.week));
  const ready = eligible.filter(({ requires }) => requires?.peer);
  return rng.shuffle(ready).find(({ share = 0 }) => rng.chance(share)) ?? null;
}

/**
 * Chooses this week's scene: a goodbye that is due comes first, then a follow-up, then a
 * reunion, and otherwise there is a chance of a random eligible event. Scenes not seen
 * before are favoured. Returns null for a quiet week.
 */
export function pickScene(draft: Save, { invent = true } = {}): Scene | null {
  const goodbye = draft.departures.find((entry) => entry.week <= draft.week);
  if (goodbye) {
    return {
      eventId: goodbyeTo(draft, goodbye.reason, goodbye.role).id,
      cast: { [goodbye.role]: goodbye.key },
    };
  }
  const next = nextChapterDue(draft);
  if (next) return next;
  const rng = createRng(hashSeed(draft.seed, "scene", draft.season, draft.week));
  const familiar = rng.chance(0.7) ? reunion(draft) : null;
  if (familiar) return familiar;
  // Careers written by a model only take the scenes the game itself has to tell. Getting
  // married is one of them, because the engagement was the player's own decision.
  const eligible = eligibleEvents(draft);
  const his = peerScene(draft, eligible);
  if (his) return { eventId: his.id };
  const candidates = eligible.filter(
    ({ id, requires }) => !requires?.peer && (invent || id === "wedding"),
  );
  // The big steps in a life come first, each with a chance of its own.
  const step = candidates.find((event) => event.share && rng.chance(event.share));
  const others = candidates.filter((event) => !event.share);
  if (!step && (others.length === 0 || !rng.chance(sceneChance(others.length)))) return null;
  const eventId =
    step?.id ?? rng.weighted(others.map((event) => ({ item: event.id, weight: event.weight })));
  return { eventId, cause: causeOf(draft, eventId) };
}

/** The latest choice behind the tags a scene needs. */
export function causeOf(save: Save, eventId: string): Cause | undefined {
  return getEvent(eventId)
    ?.requires?.tagsAll?.flatMap((tag) => save.causes[tag] ?? [])
    .sort((a, b) => b.season - a.season || b.week - a.week)[0];
}

/** "3 weeks ago" or "last season". */
export function howLongAgo(save: Save, cause: Cause): string {
  const seasons = save.season - cause.season;
  if (seasons > 1) return `${seasons} seasons ago`;
  if (seasons === 1) return "last season";
  const weeks = save.week - cause.week;
  if (weeks <= 0) return "this week";
  return weeks === 1 ? "last week" : `${weeks} weeks ago`;
}

/** Whether a scene settled something the player will look back on. */
export function isTurningPoint(
  event: StoryEvent,
  outcome: Outcome,
  tier: Tier,
  risk: Risk,
): boolean {
  const extreme = tier === "disaster" || tier === "triumph";
  // Among the scenes that stand alone, only a big risk that went very well or very badly.
  if (!event.followUp && !event.opensStory) {
    return extreme && risk === "risky" && !event.again && !isCommon(event);
  }
  // The end of a storyline: nothing more follows from it.
  return Boolean(
    event.followUp &&
    event.quiet &&
    EVENTS.includes(event) &&
    !outcome.effects?.some((effect) => effect.type === "schedule"),
  );
}

/** A new agent takes over, with a clean slate. */
export function changeAgent(draft: Save): void {
  const old = draft.people[holderKey(draft, "agent")];
  if (old) old.status = "retired";
  draft.agentCount = Math.min(60, draft.agentCount + 1);
  startAfresh(draft, "agent");
  draft.tags = [...draft.tags.filter((tag) => !AGENT_TAGS.includes(tag)), "new-agent"];
}

/** Makes sure each person exists, creating anyone the player meets for the first time. */
export function ensurePeople(draft: Save, roles: readonly Role[]): Partial<Record<Role, string>> {
  const club = getClub(draft.clubId);
  const cast: Partial<Record<Role, string>> = {};
  for (const role of roles) {
    const key = holderKey(draft, role);
    if (role === "peer") draft.people[key] ??= meetPeer(draft);
    if (!draft.people[key]) {
      const person = createPerson(role, {
        key,
        peopleSeed: draft.peopleSeed,
        saveSeed: draft.seed,
        clubId: draft.clubId,
        clubCountryName: countryName(club.country),
        playerNationality: draft.player.nationality,
        playerAge: draft.player.age,
        partnerCount: draft.partnerCount,
        playerLastName: draft.player.lastName || (draft.player.name.split(" ").at(-1) ?? ""),
      });
      if (person.clubId) person.metAt = person.clubId;
      draft.people[key] = person;
    }
    cast[role] = key;
  }
  return cast;
}

export function buildCast(draft: Save, event: StoryEvent): Partial<Record<Role, string>> {
  if (!needsParent(draft, event)) return ensurePeople(draft, event.roles);
  const { parent2, ...others } = ensurePeople(
    draft,
    event.roles.map((role) => (role === "parent" ? "parent2" : role)),
  );
  return { ...others, parent: parent2 };
}

export type Segment =
  | { type: "text"; text: string }
  | { type: "person"; key: string; text: string }
  /** A club, or a national team. */
  | { type: "club"; id: string; text: string };

const HER: Record<string, string> = { he: "she", him: "her", his: "her" };

/** The word for someone who may be a man or a woman: texts are written with “he”, “him” or “his”. */
function pronoun(word: string, gender: "m" | "f" | undefined): string | null {
  const she = HER[word.toLowerCase()];
  if (!she) return null;
  if (gender !== "f") return word;
  return word[0] === word[0]?.toUpperCase() ? she[0]!.toUpperCase() + she.slice(1) : she;
}

/** Extra things text can mention: the other team in a match. */
export interface TextContext {
  opponentId?: string;
}

/**
 * Fills in {player}, {club}, {nation}, {opponent}, {coach} and {agent:he} style tokens.
 * People and clubs come back as their own segments so the screen can link them to a profile.
 */
export function renderSegments(
  template: string,
  save: Save,
  cast: Partial<Record<Role, string>>,
  context: TextContext = {},
): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  const text = (value: string) => {
    if (value) segments.push({ type: "text", text: value });
  };
  for (const match of template.matchAll(/\{[a-zA-Z0-9:]+\}/g)) {
    text(template.slice(last, match.index));
    last = (match.index ?? 0) + match[0].length;
    const [name = "", intent] = match[0].slice(1, -1).split(":");
    if (name === "player") {
      text(save.player.name);
    } else if (name === "number") {
      text(String(shirtOf(save)));
    } else if (name === "club") {
      segments.push({ type: "club", id: save.clubId, text: getClub(save.clubId).name });
    } else if (name === "owner") {
      const id = ownClub(save);
      segments.push({ type: "club", id, text: getClub(id).name });
    } else if (name === "nation") {
      const nation = nationOf(save.player.nationality);
      segments.push({ type: "club", id: nation.id, text: nation.name });
    } else if (name === "opponent" && context.opponentId) {
      segments.push({
        type: "club",
        id: context.opponentId,
        text: getTeam(context.opponentId).name,
      });
    } else {
      const key = cast[name as Role];
      const person = key ? save.people[key] : undefined;
      if (!person) text(match[0]);
      else if (!intent) segments.push({ type: "person", key: person.key, text: person.name });
      else text(pronoun(intent, person.gender) ?? match[0]);
    }
  }
  text(template.slice(last));
  return segments;
}

/** The same as `renderSegments`, as plain text. */
export function renderText(
  template: string,
  save: Save,
  cast: Partial<Record<Role, string>>,
  context: TextContext = {},
): string {
  return renderSegments(template, save, cast, context)
    .map((segment) => segment.text)
    .join("");
}

/** Everything that adds to or takes from the roll for this choice. */
export function rollModifier(
  save: Save,
  option: Pick<EventOption, "attribute" | "role">,
  cast: Partial<Record<Role, string>>,
): number {
  let modifier =
    attributeModifier(save.player.attributes[option.attribute]) +
    flawModifier(save.player, option.attribute);
  if (option.role) {
    const relation = relationshipOf(save, cast[option.role]);
    modifier += Math.max(-3, Math.min(3, Math.trunc(relation / 25)));
  }
  modifier += formModifier(save);
  if (option.attribute === "charisma") {
    if (save.tags.includes("known-face")) modifier += 1;
    // People listen to a captain.
    if (isCaptain(save)) modifier += 1;
    if (save.tags.includes("mocked")) modifier -= 1;
  }
  if (option.role === "coach") {
    if (save.tags.includes("coach-backer")) modifier += 1;
    if (save.tags.includes("coach-doubts")) modifier -= 1;
  }
  return modifier;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** The last stretch before a limit is the hardest: changes shrink as they get near it. */
const LAST_STRETCH = 30;
export function towards(value: number, amount: number, min: number, max: number): number {
  const room = amount > 0 ? max - value : value - min;
  return clamp(value + amount * Math.min(1, room / LAST_STRETCH), min, max);
}

/** Picks the club a transfer leads to. Returns null if there is nowhere to go. */
export function chooseTransferTarget(save: Save, direction: "up" | "down"): string | null {
  const current = ratingIn(save.clubStates, save.clubId);
  const rng = createRng(hashSeed(save.seed, "transfer", save.season, save.week));
  const options = leagueClubs(save.clubStates).filter((club) => {
    if (club.id === save.clubId) return false;
    if (tooOldFor(club.id, save.player.age)) return false;
    if (!hearsOf(save.clubStates, club, save.clubId)) return false;
    const gap = club.rating - current;
    return direction === "up" ? gap >= 3 && gap <= 16 : gap <= -3 && gap >= -16;
  });
  if (options.length === 0) return null;
  return rng.pick(options).id;
}

/**
 * Takes the player to another club, for good or on loan. People met at the old one are not
 * forgotten.
 */
export function moveClub(draft: Save, clubId: string, loan = false): void {
  const own = ownClub(draft);
  draft.unveiling = {
    from: draft.clubId,
    how: loan ? "loan" : clubId === own ? "back" : "signs",
  };
  const [from, to] = [draft.clubId, clubId].map((id) => clubIn(draft.clubStates, id));
  // Goals in another league do not count for this one's top scorer.
  if (from!.country !== to!.country || from!.division !== to!.division) {
    draft.stats.leagueGoals = 0;
  }
  draft.clubId = clubId;
  startAgain(draft);
  makeRoom(draft, clubId);
  // In the summer the terms are agreed before the move.
  if (draft.week > 1 && !loan && clubId !== own) signFor(draft, clubId);
  draft.loan = loan ? own : null;
  draft.clubs.push({ clubId, fromWeek: draft.week, ...(loan ? { loan } : {}) });
  if (draft.clubs.length > 50) draft.clubs.shift();
  draft.tags = draft.tags.filter((tag) => !CLUB_TAGS.includes(tag));
  draft.loanBid = null;
  newShirt(draft);
}

/** What the player can decide to talk about with their partner. */
export type Talk = "move-in" | "proposal" | "break-up" | "divorce";

/** What there is to talk about. It is up to the player, never to the dice. */
export function talksWith(save: Save, key: string): Talk[] {
  const has = (name: string) => save.tags.includes(name);
  if (key !== holderKey(save, "partner") || !has("has-partner")) return [];
  if (has("married")) return ["divorce"];
  const mayAsk = (talk: Talk) => save.player.age >= 20 && !save.seenEvents.includes(talk);
  const talks: Talk[] = [];
  if (!has("living-together") && mayAsk("move-in")) talks.push("move-in");
  if (!has("engaged") && mayAsk("proposal")) talks.push("proposal");
  return [...talks, "break-up"];
}

/** The talk the player has decided on for this week, if any. */
export const plannedTalk = (save: Save): Talk | null =>
  (save.scheduled.find((entry) => TALKS.includes(entry.eventId as Talk))?.eventId as Talk) ?? null;

const TALKS: readonly Talk[] = ["move-in", "proposal", "break-up", "divorce"];

/** Decides on a talk for this week, or on none after all. */
export function planTalk(save: Save, talk: Talk | null): Save {
  const key = holderKey(save, "partner");
  if (talk && !talksWith(save, key).includes(talk)) return save;
  const scheduled = save.scheduled.filter((entry) => !TALKS.includes(entry.eventId as Talk));
  // Before anything else that is due.
  if (talk) scheduled.push({ eventId: talk, week: 0, cast: { partner: key } });
  return { ...save, scheduled };
}

const PARTNER_TAGS = ["dating-someone", "has-partner", "living-together", "engaged", "married"];

/** Moves a relationship on, or ends it. A wife takes the player's last name after her own. */
function partnership(
  draft: Save,
  stage: "dating" | "together" | "engaged" | "married" | "over",
  key: string | undefined,
  notes: string[],
): void {
  const person = key ? draft.people[key] : undefined;
  if (!key || !person) return;
  const tag = (name: string) => {
    if (!draft.tags.includes(name)) draft.tags.push(name);
  };
  if (stage === "over") {
    draft.tags = draft.tags.filter((name) => !PARTNER_TAGS.includes(name));
    // Someone you only ever met once is simply gone; a partner becomes an ex.
    if (person.bond) person.bond = "ex";
    else {
      delete draft.people[key];
      delete draft.relationships[key];
    }
    draft.partnerCount += 1;
    startAfresh(draft, "partner");
    return;
  }
  person.bond = stage;
  if (stage === "dating") tag("dating-someone");
  if (stage === "together") {
    draft.tags = draft.tags.filter((name) => name !== "dating-someone");
    tag("has-partner");
    notes.push(`${person.name} is your girlfriend`);
  }
  if (stage === "engaged") {
    tag("engaged");
    notes.push(`You and ${person.name} are engaged`);
  }
  if (stage === "married") {
    tag("married");
    const last = draft.player.lastName;
    if (last && !person.name.endsWith(` ${last}`)) person.name = `${person.name} ${last}`;
    notes.push(`You are married to ${person.name}`);
  }
}

/** A first date with somebody else is a different evening, for as long as there are any left. */
function notToldYet(save: Save, eventId: string): string {
  if (!FIRST_DATES.includes(eventId) || !save.everSeen.includes(eventId)) return eventId;
  const left = FIRST_DATES.filter((id) => !save.everSeen.includes(id));
  // After that they come round again, but not the same one every time.
  if (left.length === 0) return FIRST_DATES[save.partnerCount % FIRST_DATES.length]!;
  return createRng(hashSeed(save.seed, "date", save.season, save.week)).pick(left);
}

/** Applies effects, returning short notes for what the player should be told. */
export function applyEffects(
  draft: Save,
  effects: readonly Effect[],
  cast: Partial<Record<Role, string>>,
  cause?: Cause,
): string[] {
  const notes: string[] = [];
  for (const effect of effects) {
    switch (effect.type) {
      case "morale": {
        draft.player.morale = clamp(draft.player.morale + effect.amount, 0, 100);
        if (effect.amount !== 0)
          notes.push(`Morale ${effect.amount > 0 ? "+" : ""}${effect.amount}`);
        break;
      }
      case "reputation": {
        const before = draft.player.reputation;
        draft.player.reputation = Math.round(towards(before, effect.amount, 0, 100));
        const change = draft.player.reputation - before;
        if (change !== 0) notes.push(`Reputation ${change > 0 ? "+" : ""}${change}`);
        break;
      }
      case "potential": {
        draft.player.potential = towards(draft.player.potential, effect.amount, 40, 99);
        break;
      }
      case "attribute": {
        const { attributes } = draft.player;
        const before = attributes[effect.attribute];
        attributes[effect.attribute] = clamp(before + effect.amount, 1, MAX_ATTRIBUTE);
        notes.push(
          `${ATTRIBUTE_NAMES[effect.attribute]} ${before} → ${attributes[effect.attribute]}`,
        );
        break;
      }
      case "xp": {
        draft.player.xp[effect.attribute] = Math.min(
          1000,
          draft.player.xp[effect.attribute] + effect.amount,
        );
        break;
      }
      case "relationship": {
        const key = cast[effect.role];
        const person = key ? draft.people[key] : undefined;
        if (key && person) {
          draft.relationships[key] = clamp(
            (draft.relationships[key] ?? 0) + effect.amount,
            -100,
            100,
          );
          const who = `${person.name}, ${whoIs(draft, person)},`;
          notes.push(`${who} thinks ${effect.amount > 0 ? "more" : "less"} of you`);
        }
        break;
      }
      case "tag": {
        if (effect.ifTwist) {
          const key = cast[effect.ifTwist.role];
          const person = key ? draft.people[key] : undefined;
          if (person?.twist !== effect.ifTwist.twist) break;
        }
        if (effect.remove) draft.tags = draft.tags.filter((tag) => tag !== effect.tag);
        else if (!draft.tags.includes(effect.tag)) {
          draft.tags = draft.tags.filter((tag) => tag !== OPPOSITES[effect.tag]);
          draft.tags.push(effect.tag);
        }
        if (cause && !effect.remove) draft.causes[effect.tag] = cause;
        break;
      }
      case "schedule": {
        const eventId = notToldYet(draft, effect.eventId);
        const next = getEvent(eventId);
        const roles = next?.roles ?? [];
        const same = Object.fromEntries(
          roles.flatMap((role) => (cast[role] ? [[role, cast[role]]] : [])),
        );
        draft.scheduled.push({
          eventId,
          week: draft.week + effect.inWeeks,
          cast: same,
          ...(cause ? { cause } : {}),
          ...(next?.atClub ? { clubId: draft.clubId } : {}),
        });
        break;
      }
      case "money": {
        const note = gainWeeks(draft, effect.weeks);
        if (note) notes.push(note);
        break;
      }
      case "shirt": {
        notes.push(effect.how === "earned" ? earnShirt(draft) : giveShirt(draft));
        break;
      }
      case "renew": {
        notes.push(renew(draft, effect.factor));
        break;
      }
      case "taker": {
        stand(draft, effect.piece, effect.standing);
        notes.push(takerNote(effect));
        break;
      }
      case "depart": {
        const key = cast[effect.role];
        const person = key ? draft.people[key] : undefined;
        // Only someone still at the player's club, and only one departure at a time.
        if (!key || person?.clubId !== draft.clubId || draft.departures.length > 0) break;
        const week = draft.week < WINTER_WINDOW.from ? WINTER_WINDOW.from : SEASON_WEEKS + 1;
        draft.departures.push({ key, role: effect.role, reason: effect.reason, week });
        notes.push(
          effect.reason === "pushed-out"
            ? `${person.name} is being moved on`
            : `${person.name} wants to leave`,
        );
        break;
      }
      case "stay": {
        const key = cast[effect.role];
        draft.departures = draft.departures.filter((entry) => entry.key !== key);
        break;
      }
      case "new-agent": {
        changeAgent(draft);
        if (cause) draft.causes["new-agent"] = cause;
        notes.push("You have a new agent");
        break;
      }
      case "partner": {
        partnership(draft, effect.stage, cast.partner, notes);
        break;
      }
      case "injury": {
        draft.injuredUntil = Math.max(draft.injuredUntil, draft.week + effect.weeks - 1);
        notes.push(`Injured for ${effect.weeks} ${effect.weeks === 1 ? "week" : "weeks"}`);
        break;
      }
      case "loan": {
        const back = effect.to === "home";
        const [target] = back
          ? [draft.loan]
          : loanClubs(draft, draft.clubStates, draft.player.age, []);
        if (!target || back === !draft.loan) break;
        moveClub(draft, target, !back);
        draft.departures = [];
        const { name } = getClub(target);
        notes.push(back ? `You go back to ${name}` : `You join ${name} on loan until the summer`);
        break;
      }
      case "transfer": {
        const target = chooseTransferTarget(draft, effect.direction);
        if (target) {
          moveClub(draft, target);
          // Whoever was leaving the old club is no longer the player's goodbye to say.
          draft.departures = [];
          notes.push(`You join ${getClub(target).name}`);
        }
        break;
      }
    }
  }
  return notes;
}

export interface ChoiceOutcome {
  roll: Roll;
  text: string;
  notes: string[];
}

/** Adds up what a scene does to the same thing, so the player reads it once. */
function addedUp(effects: readonly Effect[]): Effect[] {
  const sums = new Map<string, Effect & { amount: number }>();
  const all: Effect[] = [];
  for (const effect of effects) {
    if (
      effect.type !== "morale" &&
      effect.type !== "reputation" &&
      effect.type !== "relationship"
    ) {
      all.push(effect);
      continue;
    }
    const key = effect.type === "relationship" ? effect.role : effect.type;
    const sum = sums.get(key);
    if (sum) sum.amount += effect.amount;
    else {
      const first = { ...effect };
      sums.set(key, first);
      all.push(first);
    }
  }
  return all.filter((effect) => effect.type !== "relationship" || effect.amount !== 0);
}

/** Rolls for a chosen option and applies everything that follows. */
export function resolveChoice(
  draft: Save,
  event: StoryEvent,
  option: EventOption,
  cast: Partial<Record<Role, string>>,
): ChoiceOutcome {
  const rng = createRng(hashSeed(draft.seed, "roll", draft.season, draft.week, event.id));
  const modifier = rollModifier(draft, option, cast);
  const roll = rollCheck(rng, modifier, option.risk);
  const outcome = option.outcomes[roll.tier];
  const reward = REWARDS[option.risk][roll.tier];
  const standard: Effect[] = [
    { type: "morale", amount: reward.morale },
    { type: "reputation", amount: reward.reputation },
    { type: "potential", amount: reward.potential },
  ];
  const notes = applyEffects(draft, addedUp([...standard, ...(outcome.effects ?? [])]), cast, {
    title: event.title,
    choice: option.label,
    season: draft.season,
    week: draft.week,
  });
  const text = renderText(outcome.text, draft, cast);
  return { roll, text, notes };
}
