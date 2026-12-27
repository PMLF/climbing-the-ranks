import type { Effect, StoryEvent } from "../events";
import type { Role } from "../people";
import { createRng, hashSeed } from "../rng";
import type { Save } from "../state";
import { bond, morale } from "../stories/build";
import { AGENT, DRESSING_ROOM, EVE, MANAGER, RIVAL } from "./club";
import { HOME } from "./home";

/**
 * How a career begins. Everybody has to be met before the first match, but how the club found
 * the player, where they meet each person and in what order are different in every career.
 */

/** How the player came to the club, and what that already means to somebody there. */
export interface Arrival {
  id: string;
  text: string;
  /** The people the text names, or whose feelings it changes. */
  roles: Role[];
  effects: Effect[];
}

export const ARRIVALS: readonly Arrival[] = [
  {
    id: "offer",
    text: "You are 17, and {club} have offered you a place. Before a ball is kicked, there are people to meet.",
    roles: [],
    effects: [],
  },
  {
    id: "someone-else",
    text: "A scout from {club} came to watch somebody else, and went home with your name on the back of his hand. You are 17, and that was three weeks ago.",
    roles: [],
    effects: [],
  },
  {
    id: "trial",
    text: "Forty came to the open trial at {club}, with numbers pinned to their backs. They kept one. You are 17, and you were number 31.",
    roles: [],
    effects: [morale(5)],
  },
  {
    id: "old-friend",
    text: "An old friend of {coach} saw you play three times, and rang him after every one. You are 17, and {club} have given in.",
    roles: ["coach"],
    effects: [bond("coach", 8)],
  },
  {
    id: "chairman",
    text: "The chairman of {club} signed you after one match and a long lunch. You are 17, and {coach} heard about it from the newspaper.",
    roles: ["coach"],
    effects: [bond("coach", -8)],
  },
  {
    id: "next-on-the-list",
    text: "The player {club} wanted failed his medical, so they rang the next name on the list. You are 17, and you had an hour to say yes.",
    roles: [],
    effects: [morale(-4)],
  },
  {
    id: "captain",
    text: "{captain} played against you in a summer tournament, and spent the evening asking who you were. You are 17, and {club} are his club.",
    roles: ["captain"],
    effects: [bond("captain", 8)],
  },
  {
    id: "video",
    text: "You sent a video to eleven clubs. Ten did not answer. You are 17, and {club} rang on a Sunday night, when you had stopped looking at the phone.",
    roles: [],
    effects: [morale(4)],
  },
  {
    id: "promised",
    text: "{club} had one place left for a young player, and {rival} had asked them to give it to his cousin. You are 17, and they gave it to you.",
    roles: ["rival"],
    effects: [bond("rival", -8)],
  },
];

const SLOTS = { HOME, MANAGER, DRESSING_ROOM, RIVAL, AGENT, EVE };
type Slot = keyof typeof SLOTS;

export const OPENING_SCENES: readonly StoryEvent[] = Object.values(SLOTS).flat();

/** What is drawn for a career: who it was that found the player, and the scenes in order. */
export type Opening = NonNullable<Save["opening"]>;

/**
 * Home comes first and the last night last. In between, the rival comes after the people who
 * show the player around, and the agent whenever agents hear of a new name.
 */
function order(rng: ReturnType<typeof createRng>): Slot[] {
  const club: Slot[] = rng.chance(0.5)
    ? ["MANAGER", "DRESSING_ROOM"]
    : ["DRESSING_ROOM", "MANAGER"];
  const middle: Slot[] = [...club, "RIVAL"];
  middle.splice(rng.int(0, middle.length), 0, "AGENT");
  return ["HOME", ...middle, "EVE"];
}

/** Those that no earlier career began with or, once all have been, the half longest ago. */
function leastUsed<T extends { id: string }>(all: readonly T[], earlier: string[]): T[] {
  const fresh = all.filter(({ id }) => !earlier.includes(id));
  if (fresh.length > 0) return fresh;
  return [...all]
    .sort((a, b) => earlier.indexOf(b.id) - earlier.indexOf(a.id))
    .slice(0, Math.ceil(all.length / 2));
}

/**
 * Draws the opening of a career, from its seed. Starting again is a start that has not been
 * seen, for as long as there are any, and never the one before.
 */
export function drawOpening(
  save: Save,
  fits: (event: StoryEvent) => boolean,
  before: Opening | null,
): Opening {
  const rng = createRng(hashSeed(save.seed, "opening"));
  const earlier = before
    ? [...new Set([before.arrival, ...before.chapters, ...before.earlier])]
    : [];
  const arrival = rng.pick(leastUsed(ARRIVALS, earlier));
  const chapters = order(rng).map((slot) => {
    const options = leastUsed(SLOTS[slot].filter(fits), earlier);
    // The scenes from before there were others to choose from have no weight of their own.
    return rng.weighted(options.map((event) => ({ item: event.id, weight: event.weight || 6 })));
  });
  return { arrival: arrival.id, chapters, earlier };
}

/** The opening of every career from before there was more than one. */
export const FIRST_OPENING: Opening = {
  arrival: "offer",
  chapters: [HOME, MANAGER, DRESSING_ROOM, RIVAL, AGENT, EVE].map((slot) => slot[0]!.id),
  earlier: [],
};
