import { describePerson } from "./characters";
import type { Effect, StoryEvent } from "./events";
import { createRng, hashSeed } from "./rng";
import type { Person } from "./people";
import { holderKey } from "./staff";
import type { Save } from "./state";
import { ratingIn } from "./world";

/**
 * The armband. Like the penalties, it is a place in the team that has to be earned: by playing,
 * by being listened to and by the manager's trust. It belongs to one club, and stays there.
 */
export type Armband = "none" | "vice" | "captain";

export const CAPTAIN_TAG = "club-captain";
const VICE_TAG = "vice-captain";

export const ARMBAND_NAMES: Record<Armband, string> = {
  none: "Not yours",
  vice: "Vice-captain",
  captain: "Captain",
};

/** Age, starts for the club, what the manager thinks, and charisma next to the club's level. */
const ASKS = {
  vice: { age: 21, starts: 25, trust: 10, level: -14 },
  captain: { age: 23, starts: 60, trust: 20, level: -10 },
} as const;

/** The manager has given up on someone he likes this little. */
const FALLEN_OUT = -20;

export const armbandOf = ({ tags }: Pick<Save, "tags">): Armband =>
  tags.includes(CAPTAIN_TAG) ? "captain" : tags.includes(VICE_TAG) ? "vice" : "none";

export const isCaptain = (save: Pick<Save, "tags">): boolean => armbandOf(save) === "captain";

const trustOf = (save: Save): number => save.relationships[holderKey(save, "coach")] ?? 0;

/** What is still missing for the next step, in words. Empty when it has been earned. */
export function missingForArmband(save: Save): string[] {
  const now = armbandOf(save);
  if (now === "captain") return [];
  const { age, starts, trust, level } = ASKS[now === "vice" ? "captain" : "vice"];
  const missing: string[] = [];
  if (save.player.age < age) missing.push(`to be at least ${age}`);
  const left = starts - save.takers.starts;
  if (left > 0) missing.push(`${left} more ${left === 1 ? "start" : "starts"} for the club`);
  if (trustOf(save) < trust || save.tags.includes("coach-doubts")) {
    missing.push("more trust from the manager");
  }
  // The same scale as a club's rating.
  if (save.player.attributes.charisma * 4 + 12 < ratingIn(save.clubStates, save.clubId) + level) {
    missing.push("better charisma");
  }
  return missing;
}

/** What people are to the player. His second is no longer his captain. */
export function whoIs(save: Pick<Save, "clubId" | "tags">, person: Person): string {
  const second =
    person.role === "captain" && person.status !== "retired" && person.clubId === save.clubId;
  return second && isCaptain(save) ? "your vice-captain" : describePerson(person, save.clubId);
}

const effectsOf = (event: StoryEvent): Effect[] =>
  event.options.flatMap(({ outcomes }) =>
    Object.values(outcomes).flatMap(({ effects }) => effects ?? []),
  );

/** Whether a scene has the captain in it as somebody else, or leads to one that has. */
const known = new Map<string, boolean>();
export function hasAnotherCaptain(
  event: StoryEvent,
  find: (id: string) => StoryEvent | undefined,
): boolean {
  const before = known.get(event.id);
  if (before !== undefined) return before;
  known.set(event.id, false);
  const { lines, options, requires } = event;
  const texts = [
    event.title,
    ...lines.map(({ text }) => text),
    ...options.flatMap(({ label, say, outcomes }) => [
      label,
      say ?? "",
      ...Object.values(outcomes).map(({ text }) => text),
    ]),
  ];
  const told =
    !requires?.tagsAll?.includes(CAPTAIN_TAG) &&
    texts.some((text) => /\bcaptain|\barmband/i.test(text.replace(/\{[^}]*\}/g, "")));
  const leads = effectsOf(event).some((effect) => {
    const next = effect.type === "schedule" ? find(effect.eventId) : undefined;
    return next && hasAnotherCaptain(next, find);
  });
  known.set(event.id, told || leads);
  return told || leads;
}

export interface ArmbandNews {
  armband: Armband;
  /** What the manager says about it. */
  text: string;
}

/** Gives the player the armband, makes him second, or takes it away. */
export function wear(draft: Save, armband: Armband): void {
  draft.tags = draft.tags.filter((tag) => tag !== CAPTAIN_TAG && tag !== VICE_TAG);
  if (armband !== "none") draft.tags.push(armband === "captain" ? CAPTAIN_TAG : VICE_TAG);
}

/**
 * Now and then the manager looks at who leads his team. `free` is false while a story that has
 * the captain in it is still going on: nobody takes the armband in the middle of one.
 */
export function reviewArmband(draft: Save, free: boolean): ArmbandNews | null {
  const now = armbandOf(draft);
  const rng = createRng(hashSeed(draft.seed, "armband", draft.season, draft.week));
  const change = (armband: Armband, why: keyof typeof WORDS) => {
    wear(draft, armband);
    return { armband, text: rng.pick(WORDS[why]) };
  };
  if (now !== "none" && trustOf(draft) <= FALLEN_OUT) return change("none", "taken");
  if (now === "captain" || missingForArmband(draft).length > 0) return null;
  // It is not something he decides from one week to the next.
  if (!rng.chance(0.2)) return null;
  if (now === "none") return change("vice", "vice");
  return free ? change("captain", "captain") : null;
}

const WORDS = {
  vice: [
    "If he is not out there, you wear it. I have told him, and he said he would have picked you too.",
    "Second captain. It means nothing until the day it means everything.",
    "They look at you when it goes wrong. So I am making you second captain, and then at least it is official.",
  ],
  captain: [
    "The armband is yours. I asked the squad to write down a name, and I only had to count once.",
    "You are my captain from today. Nothing changes, except that everything is your fault.",
    "I want you to lead them out on Saturday, and every Saturday after that. He knows. It was his idea.",
  ],
  taken: [
    "I need somebody else wearing the armband. Leave it on my desk.",
    "A captain speaks for me when I am not there. I cannot say that about you at the moment.",
  ],
} as const;

export const armbandNote = (armband: Armband): string =>
  armband === "none"
    ? "You no longer have the armband"
    : `You are ${armband === "vice" ? "vice-" : ""}captain`;
