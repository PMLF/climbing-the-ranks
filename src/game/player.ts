import { createRng, hashSeed } from "./rng";

export const POSITIONS = ["GK", "RB", "CB", "LB", "CDM", "CM", "CAM", "LW", "RW", "ST"] as const;
export type Position = (typeof POSITIONS)[number];

export const POSITION_NAMES: Record<Position, string> = {
  GK: "Goalkeeper",
  RB: "Right back",
  CB: "Centre back",
  LB: "Left back",
  CDM: "Defensive midfielder",
  CM: "Central midfielder",
  CAM: "Attacking midfielder",
  LW: "Left winger",
  RW: "Right winger",
  ST: "Striker",
};

export const ATTRIBUTES = [
  "pace",
  "technique",
  "strength",
  "vision",
  "composure",
  "charisma",
] as const;
export type Attribute = (typeof ATTRIBUTES)[number];

export const ATTRIBUTE_NAMES: Record<Attribute, string> = {
  pace: "Pace",
  technique: "Technique",
  strength: "Strength",
  vision: "Vision",
  composure: "Composure",
  charisma: "Charisma",
};

export type Attributes = Record<Attribute, number>;

/** How much each attribute matters for each position when working out overall quality. */
const POSITION_WEIGHTS: Record<Position, Attributes> = {
  GK: { pace: 0.05, technique: 0.2, strength: 0.25, vision: 0.2, composure: 0.3, charisma: 0 },
  RB: { pace: 0.3, technique: 0.15, strength: 0.25, vision: 0.1, composure: 0.2, charisma: 0 },
  CB: { pace: 0.15, technique: 0.1, strength: 0.35, vision: 0.1, composure: 0.3, charisma: 0 },
  LB: { pace: 0.3, technique: 0.15, strength: 0.25, vision: 0.1, composure: 0.2, charisma: 0 },
  CDM: { pace: 0.1, technique: 0.2, strength: 0.3, vision: 0.2, composure: 0.2, charisma: 0 },
  CM: { pace: 0.15, technique: 0.25, strength: 0.15, vision: 0.3, composure: 0.15, charisma: 0 },
  CAM: { pace: 0.15, technique: 0.3, strength: 0.05, vision: 0.35, composure: 0.15, charisma: 0 },
  LW: { pace: 0.4, technique: 0.3, strength: 0.05, vision: 0.1, composure: 0.15, charisma: 0 },
  RW: { pace: 0.4, technique: 0.3, strength: 0.05, vision: 0.1, composure: 0.15, charisma: 0 },
  ST: { pace: 0.25, technique: 0.3, strength: 0.15, vision: 0.05, composure: 0.25, charisma: 0 },
};

/** The two attributes a position naturally favours (a small bonus when created). */
const POSITION_BONUS: Record<Position, [Attribute, Attribute]> = {
  GK: ["composure", "strength"],
  RB: ["pace", "strength"],
  CB: ["strength", "composure"],
  LB: ["pace", "strength"],
  CDM: ["strength", "vision"],
  CM: ["vision", "technique"],
  CAM: ["vision", "technique"],
  LW: ["pace", "technique"],
  RW: ["pace", "technique"],
  ST: ["composure", "technique"],
};

export interface Strength {
  id: string;
  label: string;
  description: string;
  attribute: Attribute;
}

export const STRENGTHS: readonly Strength[] = [
  { id: "engine", label: "Tireless engine", description: "+2 Strength", attribute: "strength" },
  { id: "quick-feet", label: "Quick feet", description: "+2 Pace", attribute: "pace" },
  { id: "silky", label: "Silky touch", description: "+2 Technique", attribute: "technique" },
  { id: "reader", label: "Reads the game", description: "+2 Vision", attribute: "vision" },
  { id: "ice", label: "Ice in the veins", description: "+2 Composure", attribute: "composure" },
  {
    id: "magnetic",
    label: "Magnetic personality",
    description: "+2 Charisma",
    attribute: "charisma",
  },
];

export interface Flaw {
  id: string;
  label: string;
  description: string;
  /** The attribute checks that go worse because of this flaw (−2). */
  penalises: Attribute;
}

export const FLAWS: readonly Flaw[] = [
  {
    id: "hot-head",
    label: "Hot head",
    description: "−2 on Composure checks",
    penalises: "composure",
  },
  { id: "shy", label: "Shy", description: "−2 on Charisma checks", penalises: "charisma" },
  { id: "lazy-runner", label: "Lazy runner", description: "−2 on Pace checks", penalises: "pace" },
  {
    id: "tunnel-vision",
    label: "Tunnel vision",
    description: "−2 on Vision checks",
    penalises: "vision",
  },
  {
    id: "fragile",
    label: "Fragile body",
    description: "−2 on Strength checks",
    penalises: "strength",
  },
  {
    id: "wasteful",
    label: "Wasteful",
    description: "−2 on Technique checks",
    penalises: "technique",
  },
];

export interface Background {
  id: string;
  label: string;
  description: string;
  attribute: Attribute;
}

export const BACKGROUNDS: readonly Background[] = [
  { id: "academy", label: "Academy graduate", description: "+1 Technique", attribute: "technique" },
  { id: "street", label: "Street footballer", description: "+1 Composure", attribute: "composure" },
  { id: "coach-kid", label: "Coach's kid", description: "+1 Vision", attribute: "vision" },
  { id: "late-bloomer", label: "Late bloomer", description: "+1 Strength", attribute: "strength" },
];

export const START_AGE = 17;
export const POINTS_TO_SPEND = 12;
export const MAX_START_ATTRIBUTE = 14;
const BASE_ATTRIBUTE = 6;
export const MAX_ATTRIBUTE = 20;

export interface CreationChoices {
  name: string;
  nationality: string;
  position: Position;
  backgroundId: string;
  strengthId: string;
  flawId: string;
  /** Points added on top of the base of 6, in total at most POINTS_TO_SPEND. */
  points: Attributes;
}

export interface Player {
  name: string;
  nationality: string;
  position: Position;
  age: number;
  backgroundId: string;
  strengthId: string;
  flawId: string;
  attributes: Attributes;
  /** Progress towards the next attribute point, 0 up to the attribute's threshold. */
  xp: Attributes;
  /** Hidden: how good the player can become. Decisions and rolls move it. */
  potential: number;
  morale: number;
  reputation: number;
  form: number;
}

export function emptyPoints(): Attributes {
  return { pace: 0, technique: 0, strength: 0, vision: 0, composure: 0, charisma: 0 };
}

export function spentPoints(points: Attributes): number {
  return ATTRIBUTES.reduce((sum, attribute) => sum + points[attribute], 0);
}

/** Checks creation choices. Returns a list of problems (empty when valid). */
export function validateCreation(choices: CreationChoices): string[] {
  const problems: string[] = [];
  const name = choices.name.trim();
  if (name.length < 2 || name.length > 40) problems.push("Name must be 2 to 40 characters.");
  if (!choices.nationality) problems.push("Choose a nationality.");
  if (!POSITIONS.includes(choices.position)) problems.push("Choose a position.");
  if (!BACKGROUNDS.some((b) => b.id === choices.backgroundId))
    problems.push("Choose a background.");
  if (!STRENGTHS.some((s) => s.id === choices.strengthId)) problems.push("Choose a strength.");
  if (!FLAWS.some((f) => f.id === choices.flawId)) problems.push("Choose a flaw.");
  if (spentPoints(choices.points) > POINTS_TO_SPEND) {
    problems.push(`You can spend at most ${POINTS_TO_SPEND} points.`);
  }
  for (const attribute of ATTRIBUTES) {
    if (choices.points[attribute] < 0) problems.push("Points cannot be negative.");
  }
  return problems;
}

/** Builds the starting player. Throws if the choices are invalid. */
export function createPlayer(choices: CreationChoices, saveSeed: number): Player {
  const problems = validateCreation(choices);
  if (problems.length > 0) throw new Error(problems.join(" "));
  const attributes: Attributes = { ...emptyPoints() };
  for (const attribute of ATTRIBUTES) {
    attributes[attribute] = BASE_ATTRIBUTE + choices.points[attribute];
  }
  for (const attribute of POSITION_BONUS[choices.position]) attributes[attribute] += 1;
  const background = BACKGROUNDS.find((b) => b.id === choices.backgroundId);
  const strength = STRENGTHS.find((s) => s.id === choices.strengthId);
  if (background) attributes[background.attribute] += 1;
  if (strength) attributes[strength.attribute] += 2;
  for (const attribute of ATTRIBUTES) {
    attributes[attribute] = Math.min(attributes[attribute], MAX_START_ATTRIBUTE + 3);
  }
  const rng = createRng(hashSeed(saveSeed, "potential"));
  // Skewed so that world-class potential is rare.
  const potential = 64 + Math.floor(34 * Math.pow(rng.next(), 1.5));
  return {
    name: choices.name.trim(),
    nationality: choices.nationality,
    position: choices.position,
    age: START_AGE,
    backgroundId: choices.backgroundId,
    strengthId: choices.strengthId,
    flawId: choices.flawId,
    attributes,
    xp: emptyPoints(),
    potential,
    morale: 60,
    reputation: 5,
    form: 0,
  };
}

/** Overall quality for the player's position, on the same scale as club ratings. */
export function overallRating(player: Pick<Player, "position" | "attributes">): number {
  const weights = POSITION_WEIGHTS[player.position];
  let total = 0;
  for (const attribute of ATTRIBUTES) total += player.attributes[attribute] * weights[attribute];
  return Math.round(total * 4 + 12);
}

/** The −2 (or 0) a flaw gives to a check on this attribute. */
export function flawModifier(player: Pick<Player, "flawId">, attribute: Attribute): number {
  const flaw = FLAWS.find((f) => f.id === player.flawId);
  return flaw?.penalises === attribute ? -2 : 0;
}

/** The bonus an attribute gives to a check: 0 at 8, +1 for every 2 points above. */
export function attributeModifier(value: number): number {
  return Math.floor((value - 8) / 2);
}

export const TRAINING_FOCUS = [
  { id: "pace", label: "Speed and fitness", attribute: "pace" },
  { id: "technique", label: "Ball work", attribute: "technique" },
  { id: "strength", label: "Strength and duels", attribute: "strength" },
  { id: "vision", label: "Tactical study", attribute: "vision" },
  { id: "composure", label: "Mental coaching", attribute: "composure" },
  { id: "rest", label: "Rest and recovery", attribute: null },
] as const;
export type TrainingFocusId = (typeof TRAINING_FOCUS)[number]["id"];

function xpNeeded(value: number): number {
  return 30 + value * 6;
}

/**
 * One week of training. Progress is faster for young players and for players well
 * below their potential, and slows to a crawl once the potential is reached.
 */
export function trainWeek(player: Player, focus: TrainingFocusId, seed: number): Player {
  const rng = createRng(seed);
  const next: Player = { ...player, attributes: { ...player.attributes }, xp: { ...player.xp } };
  const gap = (next.potential - overallRating(next)) / 20;
  const speed = Math.max(0.1, Math.min(1.5, gap)) * (next.age <= 21 ? 1.2 : 1);
  const trained = TRAINING_FOCUS.find((entry) => entry.id === focus)?.attribute ?? null;
  const gains = new Map<Attribute, number>();
  if (trained) gains.set(trained, rng.int(3, 6));
  const other = rng.pick(ATTRIBUTES);
  gains.set(other, (gains.get(other) ?? 0) + rng.int(0, 2));
  for (const [attribute, amount] of gains) {
    next.xp[attribute] += amount * speed;
    while (
      next.xp[attribute] >= xpNeeded(next.attributes[attribute]) &&
      next.attributes[attribute] < MAX_ATTRIBUTE
    ) {
      next.xp[attribute] -= xpNeeded(next.attributes[attribute]);
      next.attributes[attribute] += 1;
    }
  }
  if (focus === "rest") next.morale = Math.min(100, next.morale + 3);
  return next;
}
