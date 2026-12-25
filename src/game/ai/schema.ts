import { z } from "zod";
import { ROLES } from "../people";
import { ATTRIBUTES } from "../player";

/**
 * What goes to the language model and what may come back. Everything the model writes
 * is untrusted: it is checked here, and it can only ask for consequences from this list.
 * The game, not the model, decides how big they are and rolls the dice.
 */

// The fast path builds code at run time, which the Content-Security-Policy forbids.
z.config({ jitless: true });

/** How many things the player can say in one scene before it has to end. */
export const MAX_TURNS = 3;
/** The longest reply the player can type. */
export const MAX_REPLY = 280;

/** Removes control characters and cuts long text instead of rejecting the whole answer. */
const text = (max: number) =>
  z
    .string()
    .transform((value) =>
      value
        .replace(/\p{Cc}+/gu, " ")
        .trim()
        .slice(0, max),
    )
    .pipe(z.string().min(1));

/** Everyone but the national team, whose scenes are always written ones. */
const role = z.enum(ROLES).exclude(["selector", "skipper"]);
const risk = z.enum(["safe", "balanced", "risky"]);
const attribute = z.enum(ATTRIBUTES);
const change = z.enum(["much-better", "better", "same", "worse", "much-worse"]);

const lineSchema = z.object({ who: role.nullish(), text: text(500) });

const optionSchema = z.object({
  label: text(90),
  say: text(MAX_REPLY),
  risk,
  attribute,
});

export const sceneSchema = z.object({
  title: text(80),
  /** The person the player is mainly talking to. */
  mainRole: role,
  lines: z.array(lineSchema).min(1).max(12),
  options: z.array(optionSchema).min(2).max(4),
  /** Whether the player may also answer in their own words. */
  open: z.boolean().default(false),
});

export const judgeSchema = z.object({ risk, attribute });

export const outcomeSchema = z.object({
  lines: z.array(lineSchema).min(1).max(10),
  /** Set to keep the conversation going. */
  next: z
    .object({ options: z.array(optionSchema).min(2).max(4), open: z.boolean().default(false) })
    .nullish(),
  summary: text(300),
  consequences: z
    .object({
      relationships: z.array(z.object({ role, change })).max(5).default([]),
      morale: change.default("same"),
      reputation: change.default("same"),
      injuryWeeks: z.number().int().min(0).max(30).default(0),
      partner: z.enum(["dating", "together", "engaged", "married", "over"]).nullish(),
      leaving: z.object({ role, reason: z.enum(["choice", "wants-out", "pushed-out"]) }).nullish(),
      /** Something that is now true and should be remembered. */
      fact: text(220).nullish(),
      /** Set when this is not over: what is unresolved, and when it comes back. */
      thread: z
        .object({
          title: text(80),
          summary: text(400),
          nextInWeeks: z.number().int().min(1).max(30),
        })
        .nullish(),
    })
    .default({ relationships: [], morale: "same", reputation: "same", injuryWeeks: 0 }),
});

const short = z.string().max(300);

export const contextSchema = z.object({
  player: z.object({
    name: z.string().max(62),
    age: z.number().int(),
    position: z.string().max(40),
    nationality: z.string().max(40),
  }),
  club: short,
  when: short,
  condition: z.array(short).max(10),
  recentMatches: z.array(short).max(4),
  people: z.array(z.object({ role, about: short })).max(12),
  facts: z.array(short).max(40),
  threads: z.array(z.string().max(900)).max(10),
  recentTitles: z.array(z.string().max(80)).max(12),
});

/** The questions the game can put to the model. */
export const requestSchema = z.discriminatedUnion("step", [
  z.object({
    step: z.literal("scene"),
    context: contextSchema,
    /** The unresolved storyline to carry on, if one is due. */
    due: z.string().max(900).nullable(),
    /** Ideas to start something new from. */
    seeds: z.array(z.string().max(600)).max(4),
  }),
  z.object({
    step: z.literal("judge"),
    context: contextSchema,
    transcript: z.array(z.string().max(600)).max(40),
    said: z.string().min(1).max(MAX_REPLY),
  }),
  z.object({
    step: z.literal("outcome"),
    context: contextSchema,
    transcript: z.array(z.string().max(600)).max(40),
    said: z.string().min(1).max(MAX_REPLY),
    result: z.enum(["disaster", "setback", "success", "triumph"]),
    risk,
    /** The scene has to end with this answer. */
    last: z.boolean(),
  }),
]);

export type StoryRequest = z.infer<typeof requestSchema>;
export type StoryContext = z.infer<typeof contextSchema>;
export type GeneratedScene = z.infer<typeof sceneSchema>;
export type GeneratedOutcome = z.infer<typeof outcomeSchema>;
export type Judgement = z.infer<typeof judgeSchema>;

export const RESPONSE_SCHEMAS = {
  scene: sceneSchema,
  judge: judgeSchema,
  outcome: outcomeSchema,
} as const;
