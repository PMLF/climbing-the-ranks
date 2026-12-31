import { HINT_KINDS } from "./stories/hints";
import { z } from "zod";
import { ATTRIBUTES, INTENSITY_IDS, POSITIONS, TRAINING_FOCUS_IDS } from "./player";
import { ROLES, TRAITS } from "./people";
import { WORLD_SEED } from "./world";

/**
 * The shape of a save. It is described once, with Zod, so the same description types
 * the code and checks anything loaded from storage or imported from a file.
 */

export const SAVE_VERSION = 5;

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
  name: z.string().min(2).max(62),
  lastName: z.string().max(30).default(""),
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
  energy: z.number().min(0).max(100),
});

const personSchema = z.object({
  key: z.string().max(100),
  role: z.enum(ROLES),
  name: z.string().max(80),
  age: z.number().int().min(10).max(100),
  nationality: z.string().max(40),
  traitMain: z.enum(TRAITS),
  traitSecond: z.enum(TRAITS),
  clubId: z.string().max(80).optional(),
  status: z.enum(["active", "moved", "retired"]),
  /** Where things stand with a partner. */
  bond: z.enum(["dating", "together", "engaged", "married", "ex"]).optional(),
  gender: z.enum(["m", "f"]).optional(),
  metAt: z.string().max(80).optional(),
  /** The week they last got in touch between matches, counted from the start of the career. */
  spokeAt: z.number().int().min(0).optional(),
  twist: z.string().max(40).optional(),
});

const rollSchema = z.object({
  die: z.number().int(),
  modifier: z.number().int(),
  difficulty: z.number().int(),
  total: z.number().int(),
  tier: z.enum(["disaster", "setback", "success", "triumph"]),
});

const logLineSchema = z.object({
  minute: z.number().int().min(0).max(120),
  text: z.string().max(400),
  detail: z.string().max(120).optional(),
  /** Set when someone says this. */
  speaker: z.string().max(100).optional(),
  icon: z.enum(["goal", "yellow", "red", "sub-on", "sub-off"]).optional(),
  tone: z.enum(["neutral", "good", "bad", "goal", "concede"]),
});

const matchReportSchema = z.object({
  competition: z.string().max(80),
  round: z.string().max(40),
  home: z.string().max(80),
  away: z.string().max(80),
  score: z.string().max(40),
  involvement: z.enum(["started", "substitute", "unused", "left-out", "injured", "suspended"]),
  minutes: z.number().int().min(0).max(130),
  rating: z.number().min(0).max(10).nullable(),
  goals: z.number().int().min(0).max(20),
  assists: z.number().int().min(0).max(20),
  /** Fixture and clubs, so the screen can show badges. */
  homeId: z.string().max(80),
  awayId: z.string().max(80),
  /** What happened in the match, in order. */
  events: z.array(logLineSchema).max(60).default([]),
});

/** The choice something goes back to, so that the player can be reminded of it. */
const causeSchema = z.object({
  title: z.string().max(100),
  choice: z.string().max(200),
  season: z.number().int().min(0).max(60),
  week: z.number().int().min(0).max(60),
});
export type Cause = z.infer<typeof causeSchema>;

const pendingSchema = z.object({
  trainingNote: z.string().max(200),
  trainingGains: z.array(z.string().max(60)).max(12),
  sceneTitle: z.string().max(100).nullable(),
  choiceLabel: z.string().max(200).nullable(),
  risk: z.enum(["safe", "balanced", "risky"]).nullable(),
  roll: rollSchema.nullable(),
  outcomeText: z.string().max(1000),
  changes: z.array(z.string().max(200)).max(20),
});

const scoreSchema = z.object({
  home: z.number().int().min(0).max(30),
  away: z.number().int().min(0).max(30),
});

const matchResultSchema = z.object({
  home: z.number().int().min(0).max(30),
  away: z.number().int().min(0).max(30),
  extra: scoreSchema.optional(),
  penalties: scoreSchema.optional(),
  winner: z.string().max(80).optional(),
});

/** A penalty shoot-out that is being played. */
const shootOutSchema = z.object({
  first: z.enum(["home", "away"]),
  /** Whether each kick went in. The sides take turns. */
  kicks: z.array(z.boolean()).max(60),
  /** Which of the side's kicks the player takes, counting from 0, or null for a goalkeeper. */
  turn: z.number().int().min(0).max(10).nullable(),
  /** How much better the home side is. */
  edge: z.number().min(-1).max(1),
});
export type ShootOut = z.infer<typeof shootOutSchema>;

const matchStateSchema = z.object({
  fixtureId: z.string().max(120),
  competition: z.string().max(80),
  round: z.string().max(40),
  homeId: z.string().max(80),
  awayId: z.string().max(80),
  playerSide: z.enum(["home", "away"]),
  involvement: z.enum(["started", "substitute", "unused", "left-out", "injured", "suspended"]),
  /** False while the match card is waiting for the player to kick off. */
  kickedOff: z.boolean(),
  enterMinute: z.number().int().min(0).max(90),
  /** When a starter is taken off, or null if they stay on. */
  exitMinute: z.number().int().min(0).max(120).nullable().default(null),
  /** The score the match would have had without the player's decisions. */
  base: scoreSchema,
  timeline: z
    .array(
      z.object({
        minute: z.number().int().min(0).max(120),
        kind: z.enum(["goal", "moment", "enter", "talk", "exit", "card"]),
        card: z.enum(["yellow", "red"]).optional(),
        side: z.enum(["home", "away"]).optional(),
        /** How many times this kind of moment had come up before. */
        telling: z.number().int().min(0).optional(),
        momentId: z.string().max(60).optional(),
        /** From 0 to 1: how the way the player is playing decides whether it happens. */
        luck: z.number().min(0).max(1).optional(),
        /** It only comes to something if the way of playing brings it about. */
        extra: z.boolean().optional(),
        /** It was passed over, because of how the player was playing. */
        off: z.boolean().optional(),
        /** Whether the player scored from it, once it has been played. */
        scored: z.boolean().optional(),
      }),
    )
    .max(40),
  cursor: z.number().int().min(0).max(40),
  /** How the player has been playing, from which minute on. */
  ways: z
    .array(
      z.object({
        from: z.number().int().min(0).max(120),
        stance: z.enum(["attack", "balanced", "defend"]),
        effort: z.enum(["push", "balanced", "rest"]),
      }),
    )
    .max(120)
    .default([]),
  /** The minutes at which the player had an energy drink. */
  drinks: z.array(z.number().int().min(0).max(120)).max(2).default([]),
  addedFor: z.number().int().min(0).max(30),
  addedAgainst: z.number().int().min(0).max(30),
  goals: z.number().int().min(0).max(30),
  assists: z.number().int().min(0).max(30),
  ratingDelta: z.number().min(-20).max(20),
  booked: z.boolean().default(false),
  /** How the player was sent off, if they were. */
  sentOff: z.enum(["straight", "second"]).optional(),
  /** Where a ban from this match is served. */
  area: z.enum(["domestic", "europe", "country"]).optional(),
  /** Set once the match has gone to extra time: the goals it would have had there. */
  extra: scoreSchema.optional(),
  /** The score after ninety minutes, once there is extra time. */
  atNinety: scoreSchema.optional(),
  shootOut: shootOutSchema.optional(),
  log: z.array(logLineSchema).max(60),
});

const segmentSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: z.string().max(600) }),
  z.object({ type: z.literal("person"), key: z.string().max(100), text: z.string().max(80) }),
  z.object({ type: z.literal("club"), id: z.string().max(80), text: z.string().max(80) }),
]);

/** The best players of a season, first to last. */
const rankedSchema = z
  .array(z.object({ name: z.string().max(100), clubId: z.string().max(80), isYou: z.boolean() }))
  .max(10);

/** How the player comes to a club: for good, on loan, or back from one. */
const signingSchema = z.enum(["signs", "loan", "back"]);

/** One entry in the story so far, shown like a chat. */
const feedSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("divider"), text: z.string().max(100) }),
  z.object({ type: z.literal("title"), text: z.string().max(100) }),
  /** What this scene goes back to. */
  z.object({ type: z.literal("because"), choice: z.string().max(200), when: z.string().max(40) }),
  /** Something the next week answers. */
  z.object({
    type: z.literal("open"),
    kind: z.enum([...HINT_KINDS, "chapter"]),
    text: z.string().max(200),
  }),
  z.object({ type: z.literal("narration"), segments: z.array(segmentSchema).max(20) }),
  z.object({
    type: z.literal("speech"),
    who: z.string().max(100),
    text: z.string().max(600),
  }),
  z.object({
    type: z.literal("reply"),
    text: z.string().max(300),
    risk: z.enum(["safe", "balanced", "risky"]),
  }),
  z.object({ type: z.literal("roll"), roll: rollSchema }),
  z.object({ type: z.literal("effects"), items: z.array(z.string().max(200)).max(20) }),
  z.object({
    type: z.literal("training"),
    note: z.string().max(200),
    gains: z.array(z.string().max(60)).max(12),
  }),
  z.object({ type: z.literal("match"), report: matchReportSchema }),
  z.object({
    type: z.literal("transfer"),
    who: z.string().max(100),
    /** What they were to the player, such as "Your team-mate". */
    label: z.string().max(60),
    /** The club they join, or null when they retire. */
    to: z.string().max(80).nullable(),
  }),
  z.object({
    type: z.literal("ranking"),
    season: z.string().max(10),
    place: z.number().int().min(1).max(200),
    top: rankedSchema,
  }),
  /** A new shirt, with the number on it. */
  z.object({
    type: z.literal("signing"),
    how: signingSchema,
    from: z.string().max(80),
    to: z.string().max(80),
    shirt: z.number().int().min(1).max(99),
  }),
  /** Something won, by the team or by the player. */
  z.object({
    type: z.literal("honour"),
    prize: z.enum(["trophy", "promotion", "ball", "boot", "star"]),
    title: z.string().max(140),
    note: z.string().max(140).optional(),
    /** The club or the national team it is won with. */
    teamId: z.string().max(80),
    /** The player wears the armband, and is the first to lift it. */
    leads: z.boolean(),
  }),
]);

/** The player and their national team. */
const nationalSchema = z.object({
  caps: z.number().int().min(0).max(500),
  goals: z.number().int().min(0).max(500),
  assists: z.number().int().min(0).max(500),
  /** Caps won this season. */
  seasonCaps: z.number().int().min(0).max(20),
  /** How many of the national team's matches of this season have been played. */
  played: z.number().int().min(0).max(14),
  /** The break the player is away on, or null. */
  camp: z.enum(["autumn", "november", "march", "summer"]).nullable(),
  /** Whether the player was in the last squad to be named. */
  inSquad: z.boolean(),
  /** Results of matches the player took part in this season. */
  overrides: z.record(z.string().max(120), matchResultSchema),
});

export const newNational = (): z.infer<typeof nationalSchema> => ({
  caps: 0,
  goals: 0,
  assists: 0,
  seasonCaps: 0,
  played: 0,
  camp: null,
  inSquad: false,
  overrides: {},
});

/** How the player stands among the best in the world. */
const worldSchema = z.object({
  /** Steps on the way to the top already taken. */
  steps: z.array(z.string().max(30)).max(20),
  /** The best place in a ranking that has been announced. */
  best: z.number().int().min(1).max(200).nullable(),
  /** The ranking of the last finished season. */
  last: z
    .object({
      season: z.string().max(10),
      place: z.number().int().min(1).max(200),
      top: rankedSchema,
      /** On the shortlist, and the winner has not been named yet. */
      open: z.boolean(),
    })
    .nullable(),
});

export const newWorldStanding = (): z.infer<typeof worldSchema> => ({
  steps: [],
  best: null,
  last: null,
});

/** Set only in careers where a language model writes the scenes. */
const storySchema = z.object({
  /** Things that are not over yet, and when each one comes back. */
  threads: z
    .array(
      z.object({
        id: z.string().max(40),
        title: z.string().max(80),
        summary: z.string().max(400),
        /** In weeks since the career began. */
        due: z.number().int().min(0),
        /** What happened each time, oldest first. */
        notes: z.array(z.string().max(300)).max(6),
      }),
    )
    .max(10),
  /** What the model is reminded of, newest last. */
  facts: z.array(z.string().max(300)).max(40),
  usedSeeds: z.array(z.string().max(40)).max(100),
  titles: z.array(z.string().max(80)).max(12),
  /** The scene being played, or null while the next one is still to be written. */
  current: z
    .object({
      title: z.string().max(80),
      mainRole: z.enum(ROLES),
      /** The storyline this continues, if any. */
      threadId: z.string().max(40).nullable(),
      options: z
        .array(
          z.object({
            label: z.string().max(90),
            say: z.string().max(280),
            risk: z.enum(["safe", "balanced", "risky"]),
            attribute: z.enum(ATTRIBUTES),
          }),
        )
        .max(4),
      /** Whether the player may answer in their own words. */
      open: z.boolean(),
      turn: z.number().int().min(1).max(3),
      transcript: z.array(z.string().max(600)).max(40),
    })
    .nullable(),
});

/** The story keeps this many entries; older ones fall off the top. */
export const FEED_LIMIT = 400;

const weekResultSchema = z.object({
  week: z.number().int(),
  ...pendingSchema.shape,
  matches: z.array(matchReportSchema).max(4),
});

export const STANDINGS = ["none", "second", "first"] as const;

/** The player's place among those who take penalties and free kicks at the club. */
const takersSchema = z.object({
  penalties: z.enum(STANDINGS),
  freeKicks: z.enum(STANDINGS),
  /** Starts since joining the club. */
  starts: z.number().int().min(0),
  /** Penalties missed in a row. */
  missed: z.number().int().min(0),
  /** When the list last changed, in weeks since the career began. */
  since: z.number().int().min(0),
});

export const newTakers = (): z.infer<typeof takersSchema> => ({
  penalties: "none",
  freeKicks: "none",
  starts: 0,
  missed: 0,
  since: 0,
});

const cardsSchema = z.object({
  yellows: z.number().int().min(0).max(5),
  /** Matches still to be missed. */
  ban: z.number().int().min(0).max(20),
});
const disciplineSchema = z.object({
  domestic: cardsSchema,
  europe: cardsSchema,
  country: cardsSchema,
});

export const newDiscipline = (): z.infer<typeof disciplineSchema> => ({
  domestic: { yellows: 0, ban: 0 },
  europe: { yellows: 0, ban: 0 },
  country: { yellows: 0, ban: 0 },
});

const monthSchema = z.object({
  matches: z.number().int().min(0).max(20),
  ratings: z.number().min(0).max(200),
  goals: z.number().int().min(0).max(200),
  assists: z.number().int().min(0).max(200),
  wins: z.number().int().min(0).max(20),
});

export const newMonth = (): z.infer<typeof monthSchema> => ({
  matches: 0,
  ratings: 0,
  goals: 0,
  assists: 0,
  wins: 0,
});

const statsSchema = z.object({
  appearances: z.number().int().min(0),
  starts: z.number().int().min(0),
  goals: z.number().int().min(0),
  assists: z.number().int().min(0),
  minutes: z.number().int().min(0),
  ratingTotal: z.number().min(0),
  /** Goals in the league, for the Golden Boot. */
  leagueGoals: z.number().int().min(0).default(0),
  rated: z.number().int().min(0),
});

/** Not on the list, in reserve, or the one who takes them. */
export type Standing = (typeof STANDINGS)[number];

export const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  seed: z.number().int().min(0).max(4294967295),
  startYear: z.number().int().min(1990).max(2200),
  /** The week to play next, 1 to 40. 41 means the season is over. */
  week: z.number().int().min(1).max(41),
  phase: z.enum(["training", "scene", "match", "result", "done", "retired"]),
  clubId: z.string().max(80),
  /** Clubs the player has been at, oldest first. */
  clubs: z
    .array(
      z.object({
        clubId: z.string().max(80),
        fromWeek: z.number().int(),
        loan: z.boolean().optional(),
      }),
    )
    .max(50),
  player: playerSchema,
  /** Seasons finished so far: 0 in the first. */
  season: z.number().int().min(0).max(60),
  /** This season's division and rating of every club. A tier past the last is non-league. */
  clubStates: z.record(
    z.string().max(80),
    z.object({
      division: z.number().int().min(1).max(6),
      rating: z.number().min(0).max(120),
    }),
  ),
  europe: z.object({
    champions: z.array(z.string().max(80)).max(36),
    europa: z.array(z.string().max(80)).max(36),
    conference: z.array(z.string().max(80)).max(36),
  }),
  /** Clubs in the super cups and other competitions one is invited to. */
  invited: z.record(z.string().max(80), z.array(z.string().max(80)).max(8)),
  /** The season was begun when clubs were not yet at home and away in turn. It ends as it began. */
  oldOrder: z.boolean().default(true),
  /** Level cup ties go to extra time. A season begun before that existed ends without it. */
  extraTime: z.boolean().default(false),
  discipline: disciplineSchema.default(newDiscipline),
  /** What the player has signed, or null in a career from before there were contracts. */
  contract: z
    .object({
      wage: z.number().int().min(0).max(5_000_000),
      until: z.number().int().min(1990).max(2300),
    })
    .nullable()
    .default(null),
  /** The club the player belongs to while he is on loan, or null. */
  loan: z.string().max(80).nullable().default(null),
  /** Clubs that would have him on loan next season. */
  loanOffers: z.array(z.string().max(80)).max(4).default([]),
  /** The club asking for him on loan this week, or null. */
  loanBid: z.string().max(80).nullable().default(null),
  /** Clubs that have asked this season, and are not asking again. */
  loanAsked: z.array(z.string().max(80)).max(12).default([]),
  /** The number on his back, or null in a career from before he could choose it. */
  shirt: z.number().int().min(1).max(99).nullable().default(null),
  /** How good a number he could ask for when he last chose, from 0 to 3. */
  shirtRank: z.number().int().min(0).max(3).default(0),
  /** He may choose a number now. */
  shirtOpen: z.boolean().default(false),
  /** A move to be shown to the world once the number is chosen, or null. */
  unveiling: z
    .object({ from: z.string().max(80), how: signingSchema })
    .nullable()
    .default(null),
  /** What a friend has done from the same start, or null. */
  challenge: z
    .object({
      seasons: z.number().int().min(0).max(60),
      honours: z.number().int().min(0).max(1000),
      goals: z.number().int().min(0).max(5000),
      overall: z.number().int().min(0).max(100),
    })
    .nullable()
    .default(null),
  /** League matches of the month, for the player of the month. */
  month: monthSchema.default(newMonth),
  /** Euros put aside. */
  savings: z.number().int().min(0).max(1_000_000_000_000).default(0),
  /** Who the player pays out of his own pocket. */
  help: z
    .array(z.enum(["physio", "cook"]))
    .max(2)
    .default([]),
  /** One line for each finished season. */
  history: z
    .array(
      z.object({
        season: z.string().max(10),
        clubId: z.string().max(80),
        division: z.number().int().min(1).max(6),
        position: z.number().int().min(1).max(30),
        appearances: z.number().int().min(0),
        goals: z.number().int().min(0),
        assists: z.number().int().min(0),
        average: z.number().min(0).max(10),
        loan: z.boolean().optional(),
      }),
    )
    .max(40),
  /** Clubs asking for the player at the end of a season. */
  offers: z.array(z.string().max(80)).max(4),
  /** Club jobs that have changed hands: "club:role" to the person now holding it. */
  seats: z.record(z.string().max(80), z.string().max(100)).default({}),
  /** People about to leave the player's club, waiting for their goodbye. */
  departures: z
    .array(
      z.object({
        key: z.string().max(100),
        role: z.enum(ROLES),
        reason: z.enum(["choice", "wants-out", "pushed-out", "sacked"]),
        week: z.number().int().min(1).max(60),
      }),
    )
    .max(8)
    .default([]),
  /** The season each scene last came up in, so that it does not come back too soon. */
  lastSeen: z.record(z.string().max(60), z.number().int().min(0)).default({}),
  /** The season each message between weeks was last heard in, by a short hash of its words. */
  heard: z.record(z.string().max(12), z.number().int().min(0)).default({}),
  /** How many times each kind of moment has come up in a match. */
  told: z.record(z.string().max(60), z.number().int().min(0)).default({}),
  /** Scenes seen in any season, so new ones are favoured. */
  everSeen: z.array(z.string().max(60)).max(900).default([]),
  /** The latest comings and goings elsewhere. */
  worldNews: z.array(z.string().max(200)).max(12).default([]),
  /** The season the player last came across each person from the past. */
  reunions: z.record(z.string().max(100), z.number().int().min(0)).default({}),
  /** The choice behind each tag. */
  causes: z.record(z.string().max(60), causeSchema).default({}),
  /** How the big moments off the pitch ended, for looking back on the career. */
  turningPoints: z
    .array(
      z.object({
        season: z.string().max(10),
        title: z.string().max(100),
        text: z.string().max(400),
      }),
    )
    .max(80)
    .default([]),
  /** Counts agents, so a new one is a new person. */
  agentCount: z.number().int().min(0).max(60).default(0),
  /** Counts partners, so a new one is a new person. */
  partnerCount: z.number().int().min(0).max(50),
  people: z.record(z.string().max(100), personSchema),
  relationships: z.record(z.string().max(100), z.number().min(-100).max(100)),
  tags: z.array(z.string().max(60)).max(200),
  seenEvents: z.array(z.string().max(120)).max(200),
  /** Somebody who began when the player did (see peer.ts), or null until he is thought up. */
  peer: z
    .object({
      position: z.enum(POSITIONS),
      level: z.number().int().min(1).max(99),
      /** How good the player was at the start of the season, to tell how far apart they are. */
      yours: z.number().int().min(1).max(99),
      /** Where he has played, and from when. The last one is where he is. */
      spells: z
        .array(
          z.object({
            clubId: z.string().max(80),
            season: z.number().int().min(0).max(60),
            week: z.number().int().min(1).max(41),
          }),
        )
        .min(1)
        .max(40),
      /** The club the player last heard of him at. */
      known: z.string().max(80),
      /** One line for each season he has finished. */
      years: z
        .array(
          z.object({
            season: z.string().max(10),
            clubId: z.string().max(80),
            division: z.number().int().min(1).max(6),
            position: z.number().int().min(1).max(30),
            appearances: z.number().int().min(0),
            goals: z.number().int().min(0),
          }),
        )
        .max(40),
      /** Matches against him, as they went for the player. */
      duels: z.object({
        won: z.number().int().min(0),
        drawn: z.number().int().min(0),
        lost: z.number().int().min(0),
      }),
      last: z
        .object({
          season: z.number().int().min(0).max(60),
          week: z.number().int().min(1).max(41),
          result: z.enum(["won", "drawn", "lost"]),
        })
        .nullable(),
    })
    .nullable()
    .default(null),
  /** What is still to come. The week counts on past the end of this season. */
  scheduled: z
    .array(
      z.object({
        eventId: z.string().max(60),
        week: z.number().int(),
        /** Who the storyline is about, so that it carries on with the same people. */
        cast: z.partialRecord(z.enum(ROLES), z.string().max(100)).default({}),
        /** The choice that led to it. */
        cause: causeSchema.optional(),
        /** Set when the storyline belongs to a club. */
        clubId: z.string().max(60).optional(),
      }),
    )
    .max(50),
  scene: z
    .object({
      eventId: z.string().max(60),
      cast: z.partialRecord(z.enum(ROLES), z.string().max(100)),
    })
    .nullable(),
  training: z
    .object({
      focus: z.enum(TRAINING_FOCUS_IDS),
      intensity: z.enum(INTENSITY_IDS),
      drill: z.number().int().min(0).max(3).optional(),
    })
    .nullable(),
  injuredUntil: z.number().int().min(0).max(200),
  recentRatings: z.array(z.number().min(0).max(10)).max(10),
  stats: statsSchema,
  /** How many entries the story has ever had, so the screen knows what is new. */
  feedTotal: z.number().int().min(0).default(0),
  /** The story so far. */
  feed: z.array(feedSchema).max(FEED_LIMIT),
  /** The pre-season chapter being played, or null once the season has started. */
  preseason: z.number().int().min(0).max(20).nullable(),
  /**
   * What the people at the clubs are made from: the career's own seed. Careers from before this
   * had the same people everywhere, and keep them.
   */
  peopleSeed: z.number().int().min(0).default(WORLD_SEED),
  /** How this career began: what brought the player to the club, and the first pre-season. */
  opening: z
    .object({
      arrival: z.string().max(40),
      chapters: z.array(z.string().max(60)).max(10),
      /** What the careers before this one began with, the latest first. */
      earlier: z.array(z.string().max(60)).max(100).default([]),
    })
    .nullable()
    .default(null),
  /** Training and scene results waiting for the week's match to finish. */
  pending: pendingSchema.nullable(),
  /** The match being played, one decision at a time. */
  match: matchStateSchema.nullable(),
  /** Results of matches the player took part in. They replace the simulated results. */
  overrides: z.record(z.string().max(80), matchResultSchema),
  /** This week's matches played so far, until the week is over. */
  weekMatches: z.array(matchReportSchema).max(4),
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
  story: storySchema.nullable().default(null),
  national: nationalSchema.default(newNational),
  takers: takersSchema.default(newTakers),
  world: worldSchema.default(newWorldStanding),
});

export type Save = z.infer<typeof saveSchema>;
export type WeekResult = z.infer<typeof weekResultSchema>;
export type MatchReport = z.infer<typeof matchReportSchema>;
export type MatchState = z.infer<typeof matchStateSchema>;
export type Pending = z.infer<typeof pendingSchema>;
export type Story = z.infer<typeof storySchema>;
export type FeedItem = z.infer<typeof feedSchema>;
export type PersonRecord = z.infer<typeof personSchema>;

/** Checks something unknown (from storage or a file) and returns a save or null. */
export function parseSave(value: unknown): Save | null {
  const result = saveSchema.safeParse(value);
  return result.success ? result.data : null;
}
