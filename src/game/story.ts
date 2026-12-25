import { rollCheck, REWARDS, type Roll } from "./dice";
import { EVENTS, getEvent, type Effect, type EventOption, type StoryEvent } from "./events";
import { createPerson, say, type Role, sharesLanguage } from "./people";
import { holderKey, isSeatRole } from "./staff";
import { attributeModifier, energyModifier, flawModifier } from "./player";
import { createRng, hashSeed } from "./rng";
import type { Save } from "./state";
import { isTransferWindow, SEASON_WEEKS, WINTER_WINDOW } from "./calendar";
import { getTeam, nationOf } from "./national/nations";
import { clubFixtures } from "./seasonData";
import { clubIn, countryName, getClub, leagueClubs, ratingIn, WORLD_SEED } from "./world";
import { describePerson } from "./characters";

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
];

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

function meetsRequirements(save: Save, event: StoryEvent): boolean {
  const need = event.requires;
  if (!need) return true;
  if (need.minAge !== undefined && save.player.age < need.minAge) return false;
  if (need.maxAge !== undefined && save.player.age > need.maxAge) return false;
  if (need.abroad && countryName(getClub(save.clubId).country) === save.player.nationality) {
    return false;
  }
  if (
    need.newLanguage &&
    sharesLanguage(countryName(getClub(save.clubId).country), save.player.nationality)
  ) {
    return false;
  }
  if (need.minForm !== undefined && save.player.form < need.minForm) return false;
  if (need.maxForm !== undefined && save.player.form > need.maxForm) return false;
  if (need.minWeek !== undefined && save.week < need.minWeek) return false;
  if (need.maxWeek !== undefined && save.week > need.maxWeek) return false;
  if (need.window && !isTransferWindow(save.week)) return false;
  if (need.tagsAll?.some((tag) => !save.tags.includes(tag))) return false;
  if (need.tagsNone?.some((tag) => save.tags.includes(tag))) return false;
  if (need.fit && save.injuredUntil >= save.week) return false;
  if (need.positions && !need.positions.includes(save.player.position)) return false;
  return true;
}

/** How many storylines can be running before no new one starts. */
const STORYLINES_AT_ONCE = 3;

/** The events that could happen this week. */
export function eligibleEvents(save: Save): StoryEvent[] {
  const busy = save.scheduled.length >= STORYLINES_AT_ONCE;
  return EVENTS.filter(
    (event) =>
      !event.followUp &&
      !save.seenEvents.includes(event.id) &&
      !(event.opensStory && busy) &&
      !(event.once && save.everSeen.includes(event.id)) &&
      meetsRequirements(save, event),
  );
}

export interface Scene {
  eventId: string;
  /** Set when the scene concerns particular people rather than whoever holds a job. */
  cast?: Partial<Record<Role, string>>;
}

const REUNION_ROLES: readonly Role[] = ["coach", "captain", "rival", "friend"];

/** Someone from the past in this week's opposition, if they have not met again yet. */
function reunion(draft: Save): Scene | null {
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
      !draft.seenEvents.includes(`reunion:${person.key}`),
  );
  if (!old) return null;
  draft.seenEvents.push(`reunion:${old.key}`);
  const tone = (draft.relationships[old.key] ?? 0) <= -15 ? "cold" : "warm";
  return { eventId: `reunion:${tone}:${old.role}`, cast: { [old.role]: old.key } };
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
    const event = getEvent(entry.eventId);
    if (!event || (entry.clubId && entry.clubId !== draft.clubId)) continue;
    const cast: Partial<Record<Role, string>> = {};
    let lost = false;
    for (const [role, key] of Object.entries(entry.cast) as [Role, string][]) {
      if (holderKey(draft, role) === key) cast[role] = key;
      // Family, friends and partners cannot be replaced by someone else.
      else if (!isSeatRole(role) || event.same?.includes(role)) lost = true;
    }
    if (!lost) return { eventId: event.id, cast };
  }
  return null;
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
      eventId: `farewell:${goodbye.reason}:${goodbye.role}`,
      cast: { [goodbye.role]: goodbye.key },
    };
  }
  const next = nextChapterDue(draft);
  if (next) return next;
  const rng = createRng(hashSeed(draft.seed, "scene", draft.season, draft.week));
  const familiar = rng.chance(0.7) ? reunion(draft) : null;
  if (familiar) return familiar;
  // Careers written by a model only take the scenes the game itself has to tell.
  if (!invent) return null;
  if (!rng.chance(0.85)) return null;
  const candidates = eligibleEvents(draft);
  if (candidates.length === 0) return null;
  return {
    eventId: rng.weighted(
      candidates.map((event) => ({
        item: event.id,
        weight: event.weight * (draft.everSeen.includes(event.id) ? 0.35 : 1),
      })),
    ),
  };
}

/** Makes sure each person exists, creating anyone the player meets for the first time. */
export function ensurePeople(draft: Save, roles: readonly Role[]): Partial<Record<Role, string>> {
  const club = getClub(draft.clubId);
  const cast: Partial<Record<Role, string>> = {};
  for (const role of roles) {
    const key = holderKey(draft, role);
    if (!draft.people[key]) {
      const person = createPerson(role, {
        key,
        worldSeed: WORLD_SEED,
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
  return ensurePeople(draft, event.roles);
}

export type Segment =
  | { type: "text"; text: string }
  | { type: "person"; key: string; text: string }
  /** A club, or a national team. */
  | { type: "club"; id: string; text: string };

/** Extra things text can mention: the other team in a match. */
export interface TextContext {
  opponentId?: string;
}

/**
 * Fills in {player}, {club}, {nation}, {opponent}, {coach} and {coach:warn} style tokens. People and
 * clubs come back as their own segments so the screen can link them to a profile.
 */
export function renderSegments(
  template: string,
  save: Save,
  cast: Partial<Record<Role, string>>,
  seedParts: (string | number)[],
  context: TextContext = {},
): Segment[] {
  const rng = createRng(hashSeed(save.seed, "text", ...seedParts));
  const segments: Segment[] = [];
  let last = 0;
  const text = (value: string) => {
    if (value) segments.push({ type: "text", text: value });
  };
  for (const match of template.matchAll(/\{[a-z0-9:]+\}/g)) {
    text(template.slice(last, match.index));
    last = (match.index ?? 0) + match[0].length;
    const [name = "", intent] = match[0].slice(1, -1).split(":");
    if (name === "player") {
      text(save.player.name);
    } else if (name === "club") {
      segments.push({ type: "club", id: save.clubId, text: getClub(save.clubId).name });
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
      else if (
        intent === "praise" ||
        intent === "warn" ||
        intent === "demand" ||
        intent === "comfort"
      ) {
        text(say(person, intent, rng));
      } else text(match[0]);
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
  seedParts: (string | number)[],
  context: TextContext = {},
): string {
  return renderSegments(template, save, cast, seedParts, context)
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
    const gap = club.rating - current;
    return direction === "up" ? gap >= 3 && gap <= 16 : gap <= -3 && gap >= -16;
  });
  if (options.length === 0) return null;
  return rng.pick(options).id;
}

/** Takes the player to another club. People met at the old one are not forgotten. */
export function moveClub(draft: Save, clubId: string): void {
  const [from, to] = [draft.clubId, clubId].map((id) => clubIn(draft.clubStates, id));
  // Goals in another league do not count for this one's top scorer.
  if (from!.country !== to!.country || from!.division !== to!.division) {
    draft.stats.leagueGoals = 0;
  }
  draft.clubId = clubId;
  draft.clubs.push({ clubId, fromWeek: draft.week });
  if (draft.clubs.length > 50) draft.clubs.shift();
  draft.tags = draft.tags.filter((tag) => !CLUB_TAGS.includes(tag));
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

/** Applies effects, returning short notes for what the player should be told. */
export function applyEffects(
  draft: Save,
  effects: readonly Effect[],
  cast: Partial<Record<Role, string>>,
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
          const who = `${person.name}, ${describePerson(person, draft.clubId)},`;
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
        else if (!draft.tags.includes(effect.tag)) draft.tags.push(effect.tag);
        break;
      }
      case "schedule": {
        const next = getEvent(effect.eventId);
        const roles = next?.roles ?? [];
        const same = Object.fromEntries(
          roles.flatMap((role) => (cast[role] ? [[role, cast[role]]] : [])),
        );
        draft.scheduled.push({
          eventId: effect.eventId,
          week: draft.week + effect.inWeeks,
          cast: same,
          ...(next?.atClub ? { clubId: draft.clubId } : {}),
        });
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
      case "partner": {
        partnership(draft, effect.stage, cast.partner, notes);
        break;
      }
      case "injury": {
        draft.injuredUntil = Math.max(draft.injuredUntil, draft.week + effect.weeks - 1);
        notes.push(`Injured for ${effect.weeks} ${effect.weeks === 1 ? "week" : "weeks"}`);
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
  const notes = applyEffects(draft, [...standard, ...(outcome.effects ?? [])], cast);
  const text = renderText(outcome.text, draft, cast, [event.id, option.id]);
  return { roll, text, notes };
}
