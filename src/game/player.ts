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
export const POSITION_WEIGHTS: Record<Position, Attributes> = {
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
/** What everybody starts from at a club of a level. Those of the lowest leagues sign less. */
const baseAttribute = (level: number): number =>
  Math.max(2, Math.min(BASE_ATTRIBUTE, Math.round((level - 29) / 2.1)));
export const MAX_ATTRIBUTE = 20;

export interface CreationChoices {
  firstName: string;
  /** The family name, shared by the player's parents and siblings. */
  lastName: string;
  nationality: string;
  position: Position;
  backgroundId: string;
  strengthId: string;
  flawId: string;
  /** Points added on top of the base of 6, in total at most POINTS_TO_SPEND. */
  points: Attributes;
}

export interface Player {
  /** First and last name together. */
  name: string;
  lastName: string;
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
  /** Freshness, 0 to 100. Hard training and matches use it; light weeks and rest restore it. */
  energy: number;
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
  const wrong = (value: string) => value.trim().length < 2 || value.trim().length > 30;
  if (wrong(choices.firstName)) problems.push("First name must be 2 to 30 characters.");
  if (wrong(choices.lastName)) problems.push("Last name must be 2 to 30 characters.");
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
export function createPlayer(
  choices: CreationChoices,
  saveSeed: number,
  /** The level of the first club. */
  level: number,
): Player {
  const problems = validateCreation(choices);
  if (problems.length > 0) throw new Error(problems.join(" "));
  const attributes: Attributes = { ...emptyPoints() };
  for (const attribute of ATTRIBUTES) {
    attributes[attribute] = baseAttribute(level) + choices.points[attribute];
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
    name: `${choices.firstName.trim()} ${choices.lastName.trim()}`,
    lastName: choices.lastName.trim(),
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
    energy: 90,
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

/** What an attribute adds: 0 at 8, and half a point for every one above. */
export const attributeEdge = (value: number): number => (value - 8) / 2;

/** The same for a roll, where only whole points count. */
export const attributeModifier = (value: number): number => Math.floor(attributeEdge(value));

export const TRAINING_FOCUS_IDS = [
  "pace",
  "technique",
  "strength",
  "vision",
  "composure",
  "charisma",
  "rest",
] as const;
export const INTENSITY_IDS = ["light", "balanced", "heavy"] as const;

export const TRAINING_FOCUS = [
  { id: "pace", label: "Speed and fitness", attribute: "pace" },
  { id: "technique", label: "Ball work", attribute: "technique" },
  { id: "strength", label: "Strength and duels", attribute: "strength" },
  { id: "vision", label: "Tactical study", attribute: "vision" },
  { id: "composure", label: "Mental coaching", attribute: "composure" },
  { id: "charisma", label: "Media and leadership", attribute: "charisma" },
  { id: "rest", label: "Rest and recovery", attribute: null },
] as const;
export type TrainingFocusId = (typeof TRAINING_FOCUS)[number]["id"];

/** How hard to train. Harder is faster, but it costs energy and can cause injuries. */
export const INTENSITIES = [
  {
    id: "light",
    label: "Light",
    description: "Gentle sessions. Slow progress, and you recover.",
    xp: 0.6,
    energy: 12,
    injury: 0,
  },
  {
    id: "balanced",
    label: "Balanced",
    description: "A normal week.",
    xp: 1,
    energy: -3,
    injury: 0.01,
  },
  {
    id: "heavy",
    label: "Heavy",
    description: "Fastest progress, but tiring, with a real risk of injury.",
    xp: 1.7,
    energy: -18,
    injury: 0.04,
  },
] as const;
export type IntensityId = (typeof INTENSITIES)[number]["id"];

export interface TrainingPlan {
  focus: TrainingFocusId;
  intensity: IntensityId;
  /** How many of the week's drills came off, if they were played. */
  drill?: number;
}

/** What a rest week restores, and what playing a match costs. */
export const REST_ENERGY = 28;
export const MATCH_ENERGY = { started: 6, substitute: 2 } as const;

/** Tired players do worse in rolls and matches; fresh ones do a little better. */
export function energyModifier(energy: number): number {
  if (energy < 20) return -2;
  if (energy < 40) return -1;
  if (energy >= 85) return 1;
  return 0;
}

export function energyLabel(energy: number): string {
  if (energy < 20) return "Exhausted";
  if (energy < 40) return "Tired";
  if (energy < 70) return "Fine";
  return "Fresh";
}

/** Progress points needed for the next point of an attribute at its current value. */
export function xpNeeded(value: number): number {
  return 30 + value * 6;
}

export interface TrainingResult {
  player: Player;
  /** Attribute points gained this week, such as "Technique 9 → 10". */
  gains: string[];
  /** Weeks out injured because of training, 0 for none. */
  injuredWeeks: number;
}

/**
 * One week of training. Progress is faster for young players and for players well
 * below their potential, and slows once the potential is reached. Intensity trades
 * speed for energy and injury risk; being tired raises the injury risk.
 */
export function trainWeek(
  player: Player,
  plan: TrainingPlan,
  seed: number,
  boost = 1,
  /** Whether the player has a physio of his own. */
  cared = false,
): TrainingResult {
  const rng = createRng(seed);
  const next: Player = { ...player, attributes: { ...player.attributes }, xp: { ...player.xp } };
  const gains: string[] = [];
  if (plan.focus === "rest") {
    next.energy = Math.min(100, next.energy + REST_ENERGY);
    next.morale = Math.min(100, next.morale + 3);
    return { player: next, gains, injuredWeeks: 0 };
  }
  const intensity = INTENSITIES.find((entry) => entry.id === plan.intensity) ?? INTENSITIES[1];
  const gap = (next.potential - overallRating(next)) / 20;
  const speed =
    Math.max(0.1, Math.min(1.5, gap)) * (next.age <= 21 ? 1.2 : 1) * intensity.xp * boost;
  const trained = TRAINING_FOCUS.find((entry) => entry.id === plan.focus)?.attribute ?? null;
  const amounts = new Map<Attribute, number>();
  if (trained) amounts.set(trained, rng.int(5, 9));
  const other = rng.pick(ATTRIBUTES);
  amounts.set(other, (amounts.get(other) ?? 0) + rng.int(0, 2));
  for (const [attribute, amount] of amounts) {
    next.xp[attribute] += amount * speed;
    while (
      next.xp[attribute] >= xpNeeded(next.attributes[attribute]) &&
      next.attributes[attribute] < MAX_ATTRIBUTE
    ) {
      next.xp[attribute] -= xpNeeded(next.attributes[attribute]);
      next.attributes[attribute] += 1;
      gains.push(
        `${ATTRIBUTE_NAMES[attribute]} ${next.attributes[attribute] - 1} → ${next.attributes[attribute]}`,
      );
    }
  }
  // At the top of the scale there is nothing left to work towards.
  for (const attribute of ATTRIBUTES) {
    if (next.attributes[attribute] >= MAX_ATTRIBUTE) next.xp[attribute] = 0;
  }
  const tiredRisk = next.energy < 30 ? 0.06 : 0;
  const risk = (intensity.injury + tiredRisk) * (cared ? 0.5 : 1);
  const injured = risk > 0 && rng.chance(risk);
  next.energy = Math.max(0, Math.min(100, next.energy + intensity.energy));
  return {
    player: next,
    gains,
    injuredWeeks: injured ? Math.max(1, rng.int(1, 3) - (cared ? 1 : 0)) : 0,
  };
}

export interface TrainingForecast {
  /** About how many weeks until the trained attribute gains a point, or null when resting. */
  weeksToNext: number | null;
  energyChange: number;
  /** Injury chance this week, as a percentage. */
  injuryPercent: number;
}

/** What a training plan is likely to do, for showing before the player commits. */
export function trainingForecast(player: Player, plan: TrainingPlan): TrainingForecast {
  if (plan.focus === "rest")
    return { weeksToNext: null, energyChange: REST_ENERGY, injuryPercent: 0 };
  const intensity = INTENSITIES.find((entry) => entry.id === plan.intensity) ?? INTENSITIES[1];
  const attribute = TRAINING_FOCUS.find((entry) => entry.id === plan.focus)?.attribute ?? null;
  const gap = (player.potential - overallRating(player)) / 20;
  const speed = Math.max(0.1, Math.min(1.5, gap)) * (player.age <= 21 ? 1.2 : 1) * intensity.xp;
  let weeksToNext: number | null = null;
  if (attribute && player.attributes[attribute] < MAX_ATTRIBUTE) {
    const remaining = xpNeeded(player.attributes[attribute]) - player.xp[attribute];
    weeksToNext = Math.max(1, Math.ceil(remaining / (7 * speed + 1)));
  }
  const tiredRisk = player.energy < 30 ? 0.06 : 0;
  return {
    weeksToNext,
    energyChange: intensity.energy,
    injuryPercent: Math.round((intensity.injury + tiredRisk) * 100),
  };
}
