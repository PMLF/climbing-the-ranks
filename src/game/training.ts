import {
  ATTRIBUTES,
  overallRating,
  POSITION_WEIGHTS,
  type Attribute,
  type Position,
  type TrainingFocusId,
} from "./player";
import { POSITION_GROUP } from "./moments";
import { createRng, hashSeed, type Rng } from "./rng";
import type { Save } from "./state";

/** What can be practised in 3D. */
export type DrillId =
  | "attack"
  | "shot"
  | "free-kick"
  | "tackle"
  | "stop"
  | "corner"
  | "aerial"
  | "finish"
  | "header"
  | "lay-off"
  | "save";

export const DRILL_NAMES: Record<DrillId, string> = {
  attack: "Attack against defence",
  shot: "Shooting from the edge of the box",
  "free-kick": "Free kicks over the wall",
  tackle: "One against one",
  stop: "Stopping the last forward",
  corner: "Corners",
  aerial: "Dealing with crosses",
  finish: "First-time finishing",
  header: "Heading at goal",
  "lay-off": "Setting up a team-mate",
  save: "Shot stopping",
};

/** Each drill is done this many times. */
export const GOES = 3;

export interface CoachPlan {
  focus: TrainingFocusId;
  /** Why the coach has chosen it. */
  says: string;
  /** What there is to practise with the ball, or null in a week for recovering. */
  drill: DrillId | null;
}

type Group = (typeof POSITION_GROUP)[Position];

const DRILLS: Record<Attribute, Record<Group, readonly DrillId[]>> = {
  pace: {
    ATT: ["attack", "finish"],
    MID: ["attack", "tackle"],
    DEF: ["tackle", "stop"],
    GK: ["save", "aerial"],
  },
  technique: {
    ATT: ["shot", "finish", "free-kick"],
    MID: ["free-kick", "shot", "corner"],
    DEF: ["attack", "corner"],
    GK: ["save"],
  },
  strength: {
    ATT: ["header", "lay-off"],
    MID: ["tackle", "header"],
    DEF: ["aerial", "stop", "tackle"],
    GK: ["aerial"],
  },
  vision: {
    ATT: ["attack", "lay-off"],
    MID: ["attack", "corner"],
    DEF: ["attack"],
    GK: ["aerial", "save"],
  },
  composure: {
    ATT: ["shot", "finish"],
    MID: ["shot", "attack"],
    DEF: ["stop", "tackle"],
    GK: ["save"],
  },
  // Taking charge of a side in the practice match.
  charisma: { ATT: ["attack"], MID: ["attack"], DEF: ["aerial"], GK: ["aerial"] },
};

const SAYS: Record<TrainingFocusId, readonly string[]> = {
  pace: [
    "We were second to too many balls. This week we run.",
    "Short and sharp this week. I want you quicker over ten metres.",
    "They will run at us. I want to see you keep up.",
  ],
  technique: [
    "Your touch lets you down when there is no time. Ball work this week.",
    "Plenty of the ball this week. I want it to stay close to you.",
    "We work on striking the ball cleanly. Again and again.",
  ],
  strength: [
    "You are losing duels you should win. We work on that.",
    "Bodies and high balls this week. Hold your ground.",
    "I want you harder to push off the ball.",
  ],
  vision: [
    "Look up before the ball comes. That is the whole week.",
    "You had a man free twice and did not see him. We go through it on the pitch.",
    "Shape and passing this week. Know where everybody is.",
  ],
  composure: [
    "You rush it when it matters. This week, one chance at a time.",
    "Same drill, but every ball counts. I want to see you calm.",
    "We practise the big moments, so they feel smaller on match day.",
  ],
  charisma: [
    "You take one of the teams in practice. Talk to them, sort them out.",
    "I want to hear you out there. You run the session with the orange bibs.",
  ],
  rest: [
    "Your legs are heavy, I can see it. This week you recover.",
    "No running for you this week. Massage, sleep, and be ready.",
  ],
};

/** These look back on a match, so there has to have been one. */
const LOOKS_BACK: readonly string[] = [SAYS.pace[0]!, SAYS.strength[0]!, SAYS.vision[1]!];

/** Below this the coach takes the player out of training. */
const NEEDS_REST = 42;

/**
 * What the coach has the player do this week: what the position needs and the player lacks,
 * or recovery when there is little left in the legs. The same week always has the same plan.
 */
export function coachPlan(save: Save): CoachPlan {
  const rng = createRng(hashSeed(save.seed, "coach-plan", save.season, save.week));
  const { player } = save;
  if (player.energy < NEEDS_REST) return { focus: "rest", says: rng.pick(SAYS.rest), drill: null };
  const focus = weighted(player, rng);
  const group = POSITION_GROUP[player.position];
  const lines = SAYS[focus].filter(
    (line) => save.stats.appearances > 0 || !LOOKS_BACK.includes(line),
  );
  return { focus, says: rng.pick(lines), drill: rng.pick(DRILLS[focus][group]) };
}

function weighted(player: Save["player"], rng: Rng): Attribute {
  // The level of the whole player, on the scale of one attribute.
  const level = (overallRating(player) - 12) / 4;
  const wanted = ATTRIBUTES.map((attribute) => {
    const lacks = Math.max(0.3, Math.min(2, 1 + (level - player.attributes[attribute]) / 5));
    return { attribute, weight: (POSITION_WEIGHTS[player.position][attribute] + 0.07) * lacks };
  });
  let left = rng.next() * wanted.reduce((sum, { weight }) => sum + weight, 0);
  for (const { attribute, weight } of wanted) {
    left -= weight;
    if (left <= 0) return attribute;
  }
  return "technique";
}

/** How much more, or less, comes of a week in which this many of the drills came off. */
export const drillBoost = (good: number | undefined): number =>
  good === undefined ? 1 : 0.85 + 0.15 * Math.max(0, Math.min(GOES, good));
