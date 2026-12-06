import { z } from "zod";
import { ATTRIBUTES, POSITIONS, TRAINING_FOCUS } from "./player";
import { ROLES, TRAITS } from "./people";

/**
 * The shape of a save. It is described once, with Zod, so the same description types
 * the code and checks anything loaded from storage or imported from a file.
 */

export const SAVE_VERSION = 1;

// Zod's fast path builds code at run time, which the page's Content-Security-Policy
// forbids (and Firefox reports as a violation). The plain path is fast enough here.
z.config({ jitless: true });

const attributesSchema = z.object(
  Object.fromEntries(ATTRIBUTES.map((a) => [a, z.number().min(0).max(100)])) as Record<
    (typeof ATTRIBUTES)[number],
    z.ZodNumber
  >,
);

const xpSchema = z.object(
  Object.fromEntries(ATTRIBUTES.map((a) => [a, z.number().min(0).max(1000)])) as Record<
    (typeof ATTRIBUTES)[number],
    z.ZodNumber
  >,
);

const playerSchema = z.object({
  name: z.string().min(2).max(40),
  nationality: z.string().min(2).max(40),
  position: z.enum(POSITIONS),
  age: z.number().int().min(15).max(45),
  backgroundId: z.string().max(40),
  strengthId: z.string().max(40),
  flawId: z.string().max(40),
  attributes: attributesSchema,
  xp: xpSchema,
  potential: z.number().min(0).max(100),
  morale: z.number().min(0).max(100),
  reputation: z.number().min(0).max(100),
  form: z.number().min(-10).max(10),
});

const personSchema = z.object({
  key: z.string().max(80),
  role: z.enum(ROLES),
  name: z.string().max(80),
  age: z.number().int().min(10).max(100),
  nationality: z.string().max(40),
  traitMain: z.enum(TRAITS),
  traitSecond: z.enum(TRAITS),
  clubId: z.string().max(80).optional(),
  status: z.enum(["active", "moved", "retired"]),
  twist: z.string().max(40).optional(),
});

const matchReportSchema = z.object({
  competition: z.string().max(80),
  round: z.string().max(40),
  home: z.string().max(80),
  away: z.string().max(80),
  score: z.string().max(40),
  involvement: z.enum(["started", "substitute", "unused", "injured"]),
  minutes: z.number().int().min(0).max(130),
  rating: z.number().min(0).max(10).nullable(),
  goals: z.number().int().min(0).max(20),
  assists: z.number().int().min(0).max(20),
});

const weekResultSchema = z.object({
  week: z.number().int(),
  trainingNote: z.string().max(200),
  sceneTitle: z.string().max(100).nullable(),
  choiceLabel: z.string().max(200).nullable(),
  risk: z.enum(["safe", "balanced", "risky"]).nullable(),
  roll: z
    .object({
      die: z.number().int(),
      modifier: z.number().int(),
      difficulty: z.number().int(),
      total: z.number().int(),
      tier: z.enum(["disaster", "setback", "success", "triumph"]),
    })
    .nullable(),
  outcomeText: z.string().max(1000),
  changes: z.array(z.string().max(200)).max(20),
  matches: z.array(matchReportSchema).max(4),
});

const statsSchema = z.object({
  appearances: z.number().int().min(0),
  starts: z.number().int().min(0),
  goals: z.number().int().min(0),
  assists: z.number().int().min(0),
  minutes: z.number().int().min(0),
  ratingTotal: z.number().min(0),
  rated: z.number().int().min(0),
});

export const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  seed: z.number().int().min(0).max(4294967295),
  startYear: z.number().int().min(1990).max(2200),
  /** The week to play next, 1 to 40. 41 means the season is over. */
  week: z.number().int().min(1).max(41),
  phase: z.enum(["training", "scene", "result", "done"]),
  clubId: z.string().max(80),
  /** Clubs the player has been at, oldest first. */
  clubs: z.array(z.object({ clubId: z.string().max(80), fromWeek: z.number().int() })).max(50),
  player: playerSchema,
  qualifiers: z.object({
    main: z.array(z.string().max(80)).max(16),
    shield: z.array(z.string().max(80)).max(16),
  }),
  people: z.record(z.string().max(80), personSchema),
  relationships: z.record(z.string().max(80), z.number().min(-100).max(100)),
  tags: z.array(z.string().max(60)).max(200),
  seenEvents: z.array(z.string().max(60)).max(200),
  scheduled: z.array(z.object({ eventId: z.string().max(60), week: z.number().int() })).max(50),
  scene: z
    .object({
      eventId: z.string().max(60),
      cast: z.partialRecord(z.enum(ROLES), z.string().max(80)),
    })
    .nullable(),
  training: z.enum(TRAINING_FOCUS.map((t) => t.id) as [string, ...string[]]).nullable(),
  injuredUntil: z.number().int().min(0).max(200),
  recentRatings: z.array(z.number().min(0).max(10)).max(10),
  stats: statsSchema,
  lastResult: weekResultSchema.nullable(),
  trophies: z
    .array(
      z.object({
        season: z.string().max(10),
        name: z.string().max(100),
        kind: z.enum(["team", "individual"]),
      }),
    )
    .max(200),
  journal: z.array(z.object({ week: z.number().int(), text: z.string().max(300) })).max(120),
});

export type Save = z.infer<typeof saveSchema>;
export type WeekResult = z.infer<typeof weekResultSchema>;
export type MatchReport = z.infer<typeof matchReportSchema>;
export type PersonRecord = z.infer<typeof personSchema>;

/** Checks something unknown (from storage or a file) and returns a save or null. */
export function parseSave(value: unknown): Save | null {
  const result = saveSchema.safeParse(value);
  return result.success ? result.data : null;
}
