import type { Risk, Tier } from "../dice";
import type { Effect, EventOption, Requirements, StoryEvent } from "../events";
import type { Role } from "../people";
import type { Attribute } from "../player";
import { option } from "../preseason";

/**
 * Shorthand for writing scenes.
 *
 * A storyline is an `opening` followed by `chapter`s. Choices decide which chapter comes
 * next and how long it takes, so one beginning can end in very different places. A
 * `moment` is a scene on its own.
 */

/** Narration, or something someone says. */
type Line = string | [Role, string];
type Texts = [disaster: string, setback: string, success: string, triumph: string];
export type Extras = Partial<Record<Tier, Effect[]>>;

const choice =
  (risk: Risk) =>
  (
    attribute: Attribute,
    role: Role,
    label: string,
    say: string,
    texts: Texts,
    extras?: Extras,
  ): EventOption =>
    option(risk, risk, attribute, label, say, role, texts, extras);

export const safe = choice("safe");
export const bal = choice("balanced");
export const risky = choice("risky");

/**
 * The next chapter, so many weeks from now. (Never export something called `then`: the
 * module would look like a promise and loading it would never finish.)
 */
export const later = (eventId: string, inWeeks: number): Effect => ({
  type: "schedule",
  eventId,
  inWeeks,
});
export const morale = (amount: number): Effect => ({ type: "morale", amount });
export const rep = (amount: number): Effect => ({ type: "reputation", amount });
export const xp = (attribute: Attribute, amount: number): Effect => ({
  type: "xp",
  attribute,
  amount,
});
/** An attribute goes up or down for good. */
export const change = (attribute: Attribute, amount: number): Effect => ({
  type: "attribute",
  attribute,
  amount,
});
/** Money gained or spent, in weeks of wages. */
export const money = (weeks: number): Effect => ({ type: "money", weeks });
/** Another shirt number to choose. */
export const shirt = (how: "earned" | "given"): Effect => ({ type: "shirt", how });
export const renew = (factor: number): Effect => ({ type: "renew", factor });
export const tag = (name: string): Effect => ({ type: "tag", tag: name });
export const untag = (name: string): Effect => ({ type: "tag", tag: name, remove: true });
export const injury = (weeks: number): Effect => ({ type: "injury", weeks });
export const bond = (role: Role, amount: number): Effect => ({
  type: "relationship",
  role,
  amount,
});
export const depart = (role: Role, reason: "choice" | "wants-out" | "pushed-out"): Effect => ({
  type: "depart",
  role,
  reason,
});

/** One thing happens on a bad roll, another on a good one. */
export const paths = (bad: Effect[], good: Effect[]): Extras => ({
  disaster: bad,
  setback: bad,
  success: good,
  triumph: good,
});
/** The same follows however the roll goes. */
export const always = (...effects: Effect[]): Extras => paths(effects, effects);

const lines = (written: Line[]) =>
  written.map((line) =>
    typeof line === "string" ? { text: line } : { who: line[0], text: line[1] },
  );

export function opening(
  id: string,
  title: string,
  roles: Role[],
  requires: Requirements,
  written: Line[],
  options: EventOption[],
  weight = 5,
): StoryEvent {
  return {
    id,
    title,
    roles,
    weight,
    requires,
    opensStory: true,
    quiet: true,
    lines: lines(written),
    options,
  };
}

export function chapter(
  id: string,
  title: string,
  roles: Role[],
  written: Line[],
  options: EventOption[],
  needs: Pick<StoryEvent, "atClub" | "same"> = {},
): StoryEvent {
  return {
    ...needs,
    id,
    title,
    roles,
    weight: 0,
    followUp: true,
    quiet: true,
    lines: lines(written),
    options,
  };
}

export function moment(
  id: string,
  title: string,
  roles: Role[],
  requires: Requirements,
  written: Line[],
  options: EventOption[],
  weight = 6,
): StoryEvent {
  return { id, title, roles, weight, requires, lines: lines(written), options };
}
