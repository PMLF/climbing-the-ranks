import { MONTH_PRIZE } from "./stories/captain";
import type { SetPiece } from "./moments";
import { REASONS, REUNION_TONES, farewellEvent, reunionEvent } from "./farewell";
import { LIFE_EVENTS } from "./scenes";
import { ROMANCE } from "./romance";
import { STORIES } from "./stories";
import { ALL_GALA_SCENES } from "./galaScenes";
import { ALL_NATIONAL_SCENES } from "./national/scenes";
import { OPENING_SCENES } from "./openings";
import { RETURNING } from "./preseason";
import type { Risk, Tier } from "./dice";
import type { PeerMoment } from "./peer";
import type { Attribute } from "./player";
import { ROLES, type Role } from "./people";
import type { Club } from "./world";

/**
 * Story events are data. A small engine (see story.ts) picks which ones can happen
 * from the player's tags, relationships, week and position, and applies their effects.
 *
 * Text can use {player}, {club}, and a role name such as {coach} for that person's name
 */

export type Effect =
  | { type: "morale" | "reputation" | "potential"; amount: number }
  /** For good, up or down. */
  | { type: "attribute"; attribute: Attribute; amount: number }
  | { type: "xp"; attribute: Attribute; amount: number }
  | { type: "relationship"; role: Role; amount: number }
  | { type: "tag"; tag: string; remove?: boolean; ifTwist?: { role: Role; twist: string } }
  | { type: "schedule"; eventId: string; inWeeks: number }
  | { type: "transfer"; direction: "up" | "down" }
  | { type: "injury"; weeks: number }
  /** Someone is on their way out, for this reason. */
  | { type: "depart"; role: Role; reason: "choice" | "wants-out" | "pushed-out" }
  /** Someone who was leaving stays after all. */
  | { type: "stay"; role: Role }
  /** The player gets a new agent. */
  | { type: "new-agent" }
  /** Another place among those who take penalties or free kicks. */
  | { type: "taker"; piece: SetPiece; standing: "none" | "second" | "first" }
  /** Money gained or spent, in weeks of the player's wages. */
  | { type: "money"; weeks: number }
  /** To a smaller club until the summer, or back from one. */
  | { type: "loan"; to: "away" | "home" }
  /** Another number to choose: a better one, or because the old one has been given away. */
  | { type: "shirt"; how: "earned" | "given" }
  /** A new contract at the club, for so much more than usual. */
  | { type: "renew"; factor: number }
  | { type: "partner"; stage: "dating" | "together" | "engaged" | "married" | "over" };

export interface Outcome {
  text: string;
  effects?: Effect[];
}

export interface EventOption {
  id: string;
  label: string;
  /** What the player says, if it differs from the label. */
  say?: string;
  risk: Risk;
  /** The attribute added to the roll. */
  attribute: Attribute;
  /** The person whose opinion of you helps or hurts the roll. */
  role?: Role;
  outcomes: Record<Tier, Outcome>;
}

export interface Requirements {
  /** Only in this share of careers, so that two long ones do not tell the same big stories. */
  careers?: number;
  /** The contract ends this summer or the next. */
  contractEnding?: boolean;
  /** Only on loan at another club. */
  onLoan?: boolean;
  /** Only when the club would let the player go on loan. */
  loanable?: boolean;
  minAge?: number;
  maxAge?: number;
  /** Only when playing away from the player's own country, or only when playing in it. */
  abroad?: boolean;
  /** Only at clubs in these countries: it does not snow everywhere. */
  countries?: Club["country"][];
  /** Only where people speak a language the player did not grow up with. */
  newLanguage?: boolean;
  minForm?: number;
  maxForm?: number;
  minWeek?: number;
  maxWeek?: number;
  /** Only while a transfer window is open. */
  window?: boolean;
  tagsAll?: string[];
  tagsNone?: string[];
  /** Only when not injured. */
  fit?: boolean;
  /** Only after a match spent on the bench, fit to play. */
  benched?: boolean;
  /** Only after a match he did not play in, on the bench or not even there, fit to play. */
  leftOut?: boolean;
  /** Only in weeks with a match. */
  match?: boolean;
  /** Only in the first season at a club. */
  newClub?: boolean;
  /** Only after this many seasons in a row at the club. */
  minYearsHere?: number;
  /** Only when the club was in another division last season, and this is how it changed. */
  moved?: "up" | "down";
  /** How last week's match ended for the club. */
  last?: "won" | "lost";
  /** Goals the player scored in last week's match. */
  minGoals?: number;
  /** The player's rating in last week's match. */
  minRating?: number;
  maxRating?: number;
  /** Where the club is in the league: near the top, or in danger of going down. */
  table?: "top" | "bottom";
  /** Only in the week of a cup final. */
  final?: boolean;
  /** Only in the week of a match against a club the player has left. */
  oldClub?: boolean;
  /** Only in the week of a match against a far better club, or a far poorer one. */
  against?: "giant" | "minnow";
  /** Only for an attacker who has played this season and not scored. */
  goalless?: boolean;
  /** Only when this person thinks badly of the player. */
  cold?: Role;
  /** Only after this many matches for the country. */
  minCaps?: number;
  /** Only when things between the player and his career rival are like this. */
  peer?: PeerMoment;
  /** Only these positions. */
  positions?: string[];
  /** Only for a player who grew up like this (see BACKGROUNDS). */
  background?: string;
}

export interface SceneLine {
  /** Who says it. Without a speaker it is narration. */
  who?: Role;
  text: string;
}

export interface StoryEvent {
  id: string;
  title: string;
  /** The people in the scene. The first one is the main person. */
  roles: Role[];
  weight: number;
  /**
   * For the big steps in a life: the chance that this scene is the one picked, however many
   * others could come up. Without it, each new scene in the game makes a wedding less likely.
   */
  share?: number;
  requires?: Requirements;
  /** Follow-up events only happen when a choice scheduled them. */
  followUp?: boolean;
  /** Once with each partner, or with each agent, rather than once in a career. */
  again?: boolean;
  /** May come back, but only after this many seasons. */
  rest?: number;
  /** The start of a storyline: not while several are already running. */
  opensStory?: boolean;
  /** A chapter that only makes sense at the club where the story began. */
  atClub?: boolean;
  /** Club people who must still be the same for this chapter to make sense. */
  same?: Role[];
  /** The outcome says it all: no stock reaction is added after it. */
  quiet?: boolean;
  /** The scene as a conversation: narration, and things people say. */
  lines: SceneLine[];
  options: EventOption[];
}

type Texts = [disaster: string, setback: string, success: string, triumph: string];
type Extras = Partial<Record<Tier, Effect[]>>;

function option(
  id: string,
  risk: Risk,
  attribute: Attribute,
  label: string,
  texts: Texts,
  extras: Extras = {},
  role?: Role,
): EventOption {
  const [disaster, setback, success, triumph] = texts;
  return {
    id,
    label,
    risk,
    attribute,
    role,
    outcomes: {
      disaster: { text: disaster, effects: extras.disaster },
      setback: { text: setback, effects: extras.setback },
      success: { text: success, effects: extras.success },
      triumph: { text: triumph, effects: extras.triumph },
    },
  };
}

const FOOTBALL_EVENTS: readonly StoryEvent[] = [
  {
    id: "coach-extra-session",
    title: "Staying behind",
    roles: ["coach"],
    weight: 10,
    requires: { maxAge: 22, fit: true, minWeek: 1, maxWeek: 34 },
    lines: [
      {
        text: "Training is over and the pitch is empty. {coach} waves you over and rolls a ball your way.",
      },
      { who: "coach", text: "Everybody else has gone home. Got ten minutes?" },
    ],
    options: [
      option(
        "work",
        "safe",
        "composure",
        "Do exactly what he asks, nothing more",
        [
          "You switch off halfway and he notices. “Not today, then,” he says.",
          "A flat session. You learn little and he says less.",
          "Forty quiet minutes of drills. He nods once as you leave.",
          "Everything clicks. “Same time tomorrow,” he says, almost smiling.",
        ],
        { triumph: [{ type: "xp", attribute: "technique", amount: 10 }] },
        "coach",
      ),
      option(
        "weakness",
        "balanced",
        "technique",
        "Ask to work on your weakest area",
        [
          "You pick the wrong thing and look lost. He ends it early.",
          "It is awkward and slow, but he respects that you asked.",
          "He drills you hard on it. You feel the difference by the end.",
          "He lights up. “Nobody ever asks,” he says, and keeps you another hour.",
        ],
        {
          success: [{ type: "xp", attribute: "technique", amount: 15 }],
          triumph: [
            { type: "xp", attribute: "technique", amount: 30 },
            { type: "relationship", role: "coach", amount: 15 },
          ],
        },
        "coach",
      ),
      option(
        "trial",
        "risky",
        "charisma",
        "Ask for a first-team chance next week",
        [
          "“Who do you think you are?” His voice carries across the empty ground. Word gets around.",
          "He laughs, but not kindly. “Earn it first.”",
          "He studies you for a while. “One training match. Do not waste it.”",
          "He says nothing, then writes your name on the list for the first-team session.",
        ],
        {
          disaster: [
            { type: "relationship", role: "coach", amount: -20 },
            { type: "tag", tag: "coach-doubts" },
          ],
          success: [{ type: "relationship", role: "coach", amount: 10 }],
          triumph: [
            { type: "relationship", role: "coach", amount: 20 },
            { type: "tag", tag: "coach-backer" },
          ],
        },
        "coach",
      ),
    ],
  },
  {
    id: "captain-kit-bags",
    title: "The captain's test",
    roles: ["captain"],
    weight: 8,
    requires: { maxAge: 20, minWeek: 1, maxWeek: 12 },
    lines: [
      {
        text: "{captain} tosses the kit bags at the feet of the youngest players. The dressing room goes quiet.",
      },
      { who: "captain", text: "New boys carry. Both hands, and mind the paint." },
    ],
    options: [
      option(
        "carry",
        "safe",
        "composure",
        "Carry them without a word",
        [
          "You drop a bag. It is just a joke to them, but you feel everyone looking.",
          "You carry them. Nobody notices, which is its own kind of answer.",
          "You carry the bags and take the teasing. Somebody slaps your back.",
          "The captain hands you his own bag too. “Good lad.”",
        ],
        { triumph: [{ type: "relationship", role: "captain", amount: 10 }] },
        "captain",
      ),
      option(
        "joke",
        "balanced",
        "charisma",
        "Carry them and make a joke of it",
        [
          "The joke lands badly. Nobody laughs.",
          "A few polite smiles. You are not sure it worked.",
          "The room laughs with you, not at you.",
          "Even {captain} cracks up. By the end of the week they are using your line.",
        ],
        {
          success: [{ type: "relationship", role: "captain", amount: 8 }],
          triumph: [
            { type: "relationship", role: "captain", amount: 15 },
            { type: "tag", tag: "dressing-room-friend" },
          ],
        },
        "captain",
      ),
      option(
        "refuse",
        "risky",
        "strength",
        "Refuse and look him in the eye",
        [
          "He does not move. Neither do you, and the silence costs you more than the bags would have.",
          "He sneers and gets someone else to do it. You are marked.",
          "A long pause, then he laughs. “Fine. Respect.”",
          "The room erupts. {captain} puts his arm round you. “This one has a spine.”",
        ],
        {
          disaster: [
            { type: "relationship", role: "captain", amount: -25 },
            { type: "tag", tag: "captain-grudge" },
          ],
          setback: [{ type: "relationship", role: "captain", amount: -10 }],
          success: [{ type: "relationship", role: "captain", amount: 12 }],
          triumph: [
            { type: "relationship", role: "captain", amount: 25 },
            { type: "tag", tag: "dressing-room-friend" },
          ],
        },
        "captain",
      ),
    ],
  },
  {
    id: "rival-wind-up",
    title: "A rival with something to say",
    roles: ["rival"],
    weight: 9,
    requires: { minWeek: 3, maxWeek: 36 },
    lines: [
      {
        text: "{rival} plays in your position and has no plans to give it up. After training he catches your eye.",
      },
      {
        who: "rival",
        text: "You really think you are taking my shirt? It has been mine for a while.",
      },
    ],
    options: [
      option(
        "ignore",
        "safe",
        "composure",
        "Ignore him",
        [
          "You say nothing, but it stays with you all evening.",
          "You walk away. It gnaws at you more than you expected.",
          "You walk off calmly. He has nothing left to push against.",
          "You smile, shake your head and leave. The others notice who looks smaller.",
        ],
        { triumph: [{ type: "relationship", role: "rival", amount: -5 }] },
      ),
      option(
        "answer",
        "balanced",
        "charisma",
        "Answer with a calm joke",
        [
          "The joke comes out wrong and sounds like an insult. He grins.",
          "A weak laugh from the others. He shrugs it off.",
          "He half-smiles despite himself. A truce, of sorts.",
          "You win the room. He walks off first.",
        ],
        { success: [{ type: "relationship", role: "rival", amount: 8 }] },
        "rival",
      ),
      option(
        "duel",
        "risky",
        "strength",
        "Challenge him to a one-on-one duel",
        [
          "He wins easily in front of everyone. You are the story of the day.",
          "It ends level and bad-tempered. Somebody has to separate you.",
          "You beat him narrowly. He does not forget it.",
          "You beat him cleanly. The coach saw all of it from the window.",
        ],
        {
          disaster: [
            { type: "relationship", role: "rival", amount: -20 },
            { type: "tag", tag: "humiliated" },
          ],
          success: [
            { type: "relationship", role: "rival", amount: -10 },
            { type: "tag", tag: "rival-respect" },
          ],
          triumph: [
            { type: "relationship", role: "coach", amount: 10 },
            { type: "tag", tag: "rival-beaten" },
            {
              type: "tag",
              tag: "rival-injured",
              ifTwist: { role: "rival", twist: "hiding-injury" },
            },
          ],
        },
        "rival",
      ),
    ],
  },
  {
    id: "journalist-interview",
    title: "A microphone",
    roles: ["journalist"],
    weight: 9,
    requires: { maxAge: 27, minWeek: 4, maxWeek: 33 },
    lines: [
      { text: "{journalist} from the local press catches you by the car park." },
      { who: "journalist", text: "Five minutes? Where do you see yourself in five years?" },
    ],
    options: [
      option("cliche", "safe", "composure", "Give the standard answer", [
        "You freeze and say nothing useful. The clip is awkward.",
        "A dull answer. No harm, no headline.",
        "Taking it one game at a time. They run it without comment.",
        "A neat, humble answer. Fans like it.",
      ]),
      option(
        "honest",
        "balanced",
        "charisma",
        "Answer honestly",
        [
          "You say too much about the coach. It is quoted out of context.",
          "Honest, but it comes across a little arrogant.",
          "Thoughtful and open. The piece makes you look grounded.",
          "A sharp, honest answer that goes round the club's supporters.",
        ],
        {
          disaster: [{ type: "relationship", role: "coach", amount: -10 }],
          triumph: [{ type: "relationship", role: "journalist", amount: 15 }],
        },
        "journalist",
      ),
      option(
        "bold",
        "risky",
        "charisma",
        "Say you will be the best in the world",
        [
          "It is mocked everywhere. The dressing room does not forgive it quickly.",
          "Some laugh, some wince. You wonder if you should have said it.",
          "It sticks. People start to wonder if you might actually mean it.",
          "A headline everywhere: the kid who says out loud what is going to happen.",
        ],
        {
          disaster: [{ type: "tag", tag: "mocked" }],
          success: [
            { type: "tag", tag: "bold-claim" },
            { type: "schedule", eventId: "journalist-callback", inWeeks: 5 },
          ],
          triumph: [
            { type: "tag", tag: "bold-claim" },
            { type: "schedule", eventId: "journalist-callback", inWeeks: 4 },
          ],
        },
        "journalist",
      ),
    ],
  },
  {
    id: "journalist-callback",
    title: "The headline comes back",
    roles: ["journalist", "coach"],
    weight: 0,
    followUp: true,
    lines: [
      {
        text: "Your “best in the world” line is a headline next to your photo, and {coach} has read it.",
      },
      { who: "journalist", text: "People are talking. One more quote?" },
      { who: "coach", text: "Careful. People remember a week like this one, and so do I." },
    ],
    options: [
      option(
        "double",
        "risky",
        "charisma",
        "Double down",
        [
          "You overdo it. The coach drops you from the squad for a week as a lesson.",
          "It starts to sound like a boast. Opinion turns.",
          "You back it up with a calm, confident performance. People are intrigued.",
          "You become the story of the month. Sponsors have noticed.",
        ],
        {
          disaster: [
            { type: "injury", weeks: 2 },
            { type: "relationship", role: "coach", amount: -15 },
          ],
          triumph: [{ type: "tag", tag: "known-face" }],
        },
        "journalist",
      ),
      option(
        "humble",
        "balanced",
        "composure",
        "Say you still have everything to prove",
        [
          "It reads badly, as if you were backing down.",
          "A lukewarm piece. The moment passes.",
          "You come across as mature. The coach appreciates it.",
          "A beautifully judged answer that wins over the coach and the fans.",
        ],
        { success: [{ type: "relationship", role: "coach", amount: 8 }] },
        "coach",
      ),
      option("decline", "safe", "composure", "Say you would rather let your football talk", [
        "The journalist is stung and writes something sharper.",
        "Fair enough, but a chance goes by.",
        "Respectful and quiet. Nobody minds.",
        "A line that suits you. “Let the football talk” is quoted back to you kindly.",
      ]),
    ],
  },
  {
    id: "agent-window",
    title: "Your agent has a call",
    roles: ["agent"],
    weight: 12,
    requires: { window: true, minWeek: 2 },
    lines: [
      { text: "Your phone buzzes during the transfer window. It is {agent}." },
      {
        who: "agent",
        text: "There is interest. Real interest, with a name and a telephone number. How do you want me to play it?",
      },
    ],
    options: [
      option(
        "stay",
        "safe",
        "composure",
        "Stay put and keep learning",
        [
          "You hesitate, the interest cools, and you feel you missed a door.",
          "Nothing changes. The coach hears you are happy and says nothing.",
          "Your loyalty is noticed and your playing time is protected.",
          "The coach is delighted. “That is the right attitude,” he says.",
        ],
        { triumph: [{ type: "relationship", role: "coach", amount: 10 }] },
        "agent",
      ),
      option(
        "negotiate",
        "balanced",
        "charisma",
        "Ask for a better deal here",
        [
          "The club hears you were shopping around. You lose some trust.",
          "A small raise and a bigger sense of unease.",
          "The club improves your contract and reassures you.",
          "A better contract, a promised role in the squad and your agent beaming.",
        ],
        {
          disaster: [
            { type: "tag", tag: "agent-suspicious", ifTwist: { role: "agent", twist: "skims" } },
          ],
          setback: [
            { type: "tag", tag: "agent-suspicious", ifTwist: { role: "agent", twist: "skims" } },
          ],
          triumph: [{ type: "morale", amount: 5 }],
        },
        "agent",
      ),
      option(
        "move",
        "risky",
        "charisma",
        "Push for a bigger club now",
        [
          "The move collapses and you are made to look disloyal. You end up at a smaller club.",
          "Nothing comes of it. Everyone knows you wanted out.",
          "A bigger club makes an offer. You take it.",
          "Two bigger clubs bid. You choose the better one.",
        ],
        {
          disaster: [
            { type: "transfer", direction: "down" },
            { type: "tag", tag: "agent-suspicious", ifTwist: { role: "agent", twist: "skims" } },
          ],
          setback: [{ type: "tag", tag: "seen-as-disloyal" }],
          success: [{ type: "transfer", direction: "up" }],
          triumph: [
            { type: "transfer", direction: "up" },
            { type: "reputation", amount: 4 },
          ],
        },
        "agent",
      ),
    ],
  },
  {
    id: "agent-suspicion",
    title: "Something does not add up",
    roles: ["agent"],
    weight: 14,
    requires: { tagsAll: ["agent-suspicious"], tagsNone: ["agent-resolved"] },
    lines: [
      {
        text: "A bonus you were promised never reached your account. You think of {agent}. Something does not add up.",
      },
      { who: "agent", text: "Everything all right? You have gone quiet on me." },
    ],
    options: [
      option(
        "check",
        "safe",
        "vision",
        "Quietly check the paperwork",
        [
          "You find nothing you can understand, and you get nervous.",
          "The paperwork is confusing. You file it away.",
          "You find a small discrepancy and keep a copy.",
          "You find exactly where the money went. You are not the first player {agent:he} has done this to.",
        ],
        {
          success: [{ type: "tag", tag: "agent-resolved" }],
          triumph: [
            { type: "tag", tag: "agent-resolved" },
            { type: "morale", amount: 5 },
          ],
        },
      ),
      option(
        "ask",
        "balanced",
        "charisma",
        "Ask your agent directly",
        [
          "{agent:He} turns it around and makes you feel ungrateful.",
          "{agent:He} gives a smooth answer. You are not sure whether to believe it.",
          "{agent:He} admits a mistake and puts it right.",
          "{agent:He} puts it right on the spot and promises it will never happen again.",
        ],
        { success: [{ type: "tag", tag: "agent-resolved" }] },
        "agent",
      ),
      option(
        "fire",
        "risky",
        "composure",
        "Fire your agent on the spot",
        [
          "You fire {agent:him}, {agent:he} spreads the story, and you learn how many doors {agent:he} held.",
          "A messy break. It is weeks before anyone else will take you on.",
          "A clean break. A better agent soon calls.",
          "{agent:He} folds immediately. A respected agent calls the same afternoon.",
        ],
        {
          disaster: [{ type: "new-agent" }, { type: "morale", amount: -10 }],
          setback: [{ type: "new-agent" }],
          success: [{ type: "new-agent" }],
          triumph: [{ type: "new-agent" }, { type: "reputation", amount: 3 }],
        },
      ),
    ],
  },
  {
    id: "parent-call",
    title: "A call from home",
    roles: ["parent"],
    weight: 9,
    requires: { maxAge: 23, minWeek: 3, maxWeek: 38 },
    lines: [
      { text: "{parent} calls after a long day." },
      {
        who: "parent",
        text: "I am not calling about anything. Are you eating properly? Are you happy there?",
      },
    ],
    options: [
      option(
        "fine",
        "safe",
        "composure",
        "Say everything is fine",
        [
          "You snap at them and regret it for the rest of the week.",
          "They can tell you are lying. Neither of you says so.",
          "A short, warm call. They sound relieved.",
          "They are so proud they tell the whole family.",
        ],
        { triumph: [{ type: "morale", amount: 4 }] },
        "parent",
      ),
      option(
        "open",
        "balanced",
        "charisma",
        "Tell them honestly how it has been",
        [
          "You say too much and worry them badly.",
          "They listen but cannot help. It is still a relief to say it.",
          "A real conversation. You feel lighter afterwards.",
          "They say exactly what you needed to hear.",
        ],
        {
          success: [{ type: "morale", amount: 6 }],
          triumph: [{ type: "relationship", role: "parent", amount: 15 }],
        },
        "parent",
      ),
      option(
        "promise",
        "risky",
        "composure",
        "Promise them you will make it big",
        [
          "You make a promise you cannot keep, and the pressure keeps you awake.",
          "They worry rather than celebrate. The weight stays with you.",
          "The promise gives you something to chase every day.",
          "A promise that catches fire: it becomes your reason.",
        ],
        {
          disaster: [{ type: "morale", amount: -5 }],
          success: [{ type: "xp", attribute: "composure", amount: 15 }],
          triumph: [{ type: "xp", attribute: "composure", amount: 30 }],
        },
        "parent",
      ),
    ],
  },
  {
    id: "friend-night-out",
    title: "One night out",
    roles: ["friend"],
    weight: 9,
    requires: { match: true, minWeek: 5, maxWeek: 36 },
    lines: [
      { text: "{friend} corners you at the end of training." },
      { who: "friend", text: "Party tonight. Everybody is going. It is only one night." },
      { text: "You have a match coming." },
    ],
    options: [
      option(
        "stay",
        "safe",
        "composure",
        "Stay in and rest",
        [
          "You stay in and are miserable. Your friend does not text back.",
          "A quiet night. Your friend is mildly offended.",
          "You rest and feel sharp the next day.",
          "You are in great shape and your friend respects it.",
        ],
        { triumph: [{ type: "xp", attribute: "pace", amount: 10 }] },
        "friend",
      ),
      option(
        "hour",
        "balanced",
        "composure",
        "Go for an hour, then leave",
        [
          "An hour becomes three and a photo appears.",
          "You stay too long and feel it at training.",
          "One hour, one drink of water, home by ten.",
          "You are the sensible one and the night is a hit.",
        ],
        {
          disaster: [{ type: "tag", tag: "photo-scandal" }],
          success: [{ type: "relationship", role: "friend", amount: 8 }],
        },
        "friend",
      ),
      option(
        "all",
        "risky",
        "charisma",
        "Go all out. You only live once",
        [
          "A photo of you at 4am is everywhere by morning. The coach wants a word.",
          "A great night, a bad morning. You train like you are underwater.",
          "A wild night that somehow does not show on the pitch.",
          "A legendary night. The team talks about it for weeks, and you still train well.",
        ],
        {
          disaster: [
            { type: "tag", tag: "photo-scandal" },
            { type: "relationship", role: "coach", amount: -15 },
          ],
          success: [{ type: "relationship", role: "friend", amount: 15 }],
          triumph: [
            { type: "relationship", role: "friend", amount: 25 },
            { type: "tag", tag: "dressing-room-friend" },
          ],
        },
        "friend",
      ),
    ],
  },
  {
    id: "viral-clip",
    title: "The clip",
    roles: ["journalist"],
    weight: 7,
    requires: { minWeek: 6, maxWeek: 36 },
    lines: [
      {
        text: "A clip of one of your moves from training is going round the internet. Strangers are arguing about you.",
      },
      { who: "journalist", text: "Seen it? I would love a reaction." },
    ],
    options: [
      option("silent", "safe", "composure", "Say nothing", [
        "Silence is read as arrogance. The comments turn.",
        "It fades, and you wonder if it was a chance missed.",
        "It fades with a faint buzz. No harm done.",
        "Your silence becomes part of the appeal.",
      ]),
      option(
        "thanks",
        "balanced",
        "charisma",
        "Post a humble thank you",
        [
          "You get the tone wrong and it reads as fake.",
          "A few likes. A small bump.",
          "It lands well. People like you for it.",
          "It goes further than the clip did.",
        ],
        { triumph: [{ type: "reputation", amount: 2 }] },
      ),
      option(
        "clap-back",
        "risky",
        "charisma",
        "Reply to the critics",
        [
          "You get dragged. The coach reads it before you do.",
          "A messy argument. You delete it, but it is screenshotted.",
          "You win the exchange and the crowd.",
          "A perfectly aimed reply. The critics apologise.",
        ],
        {
          disaster: [
            { type: "relationship", role: "coach", amount: -10 },
            { type: "tag", tag: "mocked" },
          ],
          triumph: [{ type: "tag", tag: "known-face" }],
        },
      ),
    ],
  },
  {
    id: "knock-in-training",
    title: "A knock in training",
    roles: ["coach"],
    weight: 8,
    requires: { fit: true, minWeek: 3, maxWeek: 36, tagsNone: ["injured-recently"] },
    lines: [
      { text: "A heavy tackle in training leaves your ankle throbbing." },
      { who: "coach", text: "You all right down there? Tell me now, not later." },
    ],
    options: [
      option(
        "physio",
        "safe",
        "composure",
        "Tell the physio straight away",
        [
          "It is worse than it looked. You will be out for a few weeks.",
          "You miss a week, but you are cleared.",
          "A quick check and a short rest. You are fine.",
          "Caught early. The staff praise you for how you handled it.",
        ],
        {
          disaster: [{ type: "injury", weeks: 3 }],
          setback: [{ type: "injury", weeks: 1 }],
          triumph: [{ type: "relationship", role: "coach", amount: 8 }],
        },
        "coach",
      ),
      option(
        "play-on",
        "balanced",
        "strength",
        "Strap it up and play on",
        [
          "You make it worse and miss weeks of football.",
          "It hurts every sprint and the physio rules you out for a week.",
          "You play through it and nobody can tell.",
          "You play through it brilliantly. Coach notes your courage.",
        ],
        {
          disaster: [
            { type: "injury", weeks: 4 },
            { type: "tag", tag: "injured-recently" },
          ],
          setback: [{ type: "injury", weeks: 1 }],
          triumph: [{ type: "relationship", role: "coach", amount: 10 }],
        },
        "coach",
      ),
      option(
        "hide",
        "risky",
        "strength",
        "Say nothing and hope it passes",
        [
          "The injury is serious, and the staff learn you hid it. A long layoff and a lost reputation.",
          "It lingers and you play poorly for weeks.",
          "It fades. You feel clever, but you know you took a chance.",
          "It disappears overnight, and you take a first-team place in a big match.",
        ],
        {
          disaster: [
            { type: "injury", weeks: 6 },
            { type: "relationship", role: "coach", amount: -15 },
            { type: "tag", tag: "injured-recently" },
          ],
          setback: [{ type: "injury", weeks: 2 }],
          triumph: [{ type: "xp", attribute: "strength", amount: 15 }],
        },
        "coach",
      ),
    ],
  },
  {
    id: "benched-talk",
    title: "Left out again",
    roles: ["coach"],
    weight: 10,
    requires: { leftOut: true, minWeek: 5, maxWeek: 36 },
    lines: [
      { text: "Your name is not on the team sheet again. {coach} passes you in the corridor." },
      { who: "coach", text: "You have seen the list. I am not going to explain it in a corridor." },
    ],
    options: [
      option(
        "accept",
        "safe",
        "composure",
        "Accept it and keep working",
        [
          "You smile and mean none of it. It shows.",
          "You nod. The months stretch ahead.",
          "You work quietly. He notices.",
          "He pulls you aside later. “Your time is coming.”",
        ],
        { triumph: [{ type: "relationship", role: "coach", amount: 8 }] },
        "coach",
      ),
      option(
        "ask",
        "balanced",
        "charisma",
        "Ask what you need to improve",
        [
          "He gives you a vague answer and walks away.",
          "A short list of things you already knew.",
          "A clear, honest list. You know what to do.",
          "A long chat. He gives you a specific target and a chance to hit it.",
        ],
        {
          success: [{ type: "xp", attribute: "technique", amount: 10 }],
          triumph: [
            { type: "xp", attribute: "technique", amount: 20 },
            { type: "tag", tag: "coach-backer" },
          ],
        },
        "coach",
      ),
      option(
        "demand",
        "risky",
        "charisma",
        "Demand to know why you are not playing",
        [
          "He tells the squad you were complaining. You are frozen out.",
          "He is cold with you for a week.",
          "He respects the backbone. “Fine. Show me.”",
          "He puts you in the squad that very weekend, and tells the others why.",
        ],
        {
          disaster: [
            { type: "relationship", role: "coach", amount: -25 },
            { type: "tag", tag: "coach-doubts" },
          ],
          setback: [{ type: "relationship", role: "coach", amount: -8 }],
          success: [{ type: "relationship", role: "coach", amount: 10 }],
          triumph: [
            { type: "relationship", role: "coach", amount: 20 },
            { type: "tag", tag: "coach-backer" },
          ],
        },
        "coach",
      ),
    ],
  },
];

/** Everything that can happen in an ordinary week. */
export const EVENTS: readonly StoryEvent[] = [
  ...FOOTBALL_EVENTS,
  ...LIFE_EVENTS,
  ...ROMANCE,
  ...STORIES,
];

/**
 * What is ordinary in a footballer's life, season after season: it may come back after some
 * years. Everything else happens once in a career.
 */
const COMMON: ReadonlySet<string> = new Set([
  "agent-window",
  "angry-supporters",
  "benched-talk",
  "best-of-the-losers",
  "christmas-morning",
  "derby-week",
  "final-week",
  "fitness-test",
  "gone-down",
  "gone-up",
  "journalist-interview",
  "knock-in-training",
  "language",
  "match-ball",
  "morning-after",
  "nought",
  "old-ground",
  "on-a-run",
  "partner-evening",
  "slump",
  "the-maths",
  "the-word",
  "through-your-hands",
  "video-session",
  "won-without-me",
]);

/** An ordinary scene that has come up stays away for this many seasons after that one. */
const REST = 4;

/** Seasons before a scene may come back, or null when it comes up once in a career. */
export const restOf = (event: StoryEvent): number | null =>
  event.rest ?? (COMMON.has(event.id) ? REST : null);

export const isCommon = (event: StoryEvent): boolean => restOf(event) !== null;

const eventById = new Map(
  [
    ...EVENTS,
    ...OPENING_SCENES,
    ...RETURNING,
    ...ALL_NATIONAL_SCENES,
    ...ALL_GALA_SCENES,
    MONTH_PRIZE,
  ].map((event) => [event.id, event]),
);

export function getEvent(id: string): StoryEvent | undefined {
  // Goodbyes and reunions are written once and cast with whoever they concern.
  const [kind, flavour, role, words = "0"] = id.split(":");
  if (kind !== "farewell" && kind !== "reunion") return eventById.get(id);
  // Ids come from saves, so anything unknown is ignored rather than trusted.
  if (!ROLES.includes(role as Role)) return undefined;
  if (kind === "reunion") {
    const tone = REUNION_TONES.find((entry) => entry === flavour);
    return tone ? reunionEvent(tone, role as Role, Number(words)) : undefined;
  }
  const reason = REASONS.find((entry) => entry === flavour);
  return reason ? farewellEvent(reason, role as Role, Number(words)) : undefined;
}

/** Short scenes for weeks with no decision to make. */
export const QUIET_WEEK_LINES: readonly string[] = [
  "A quiet week. Training, meals, sleep, repeat.",
  "Rain all week. The pitch is heavy and everyone is tired.",
  "Nothing dramatic happens. You catch up on rest and phone calls.",
  "The week passes in a blur of drills and video sessions.",
  "A normal week, which is how every career is built.",
  "You spend the week on the training ground and early nights.",
  "Two sessions a day until Thursday. On Friday you sleep for eleven hours.",
  "The washing machine finishes. That is the news of the week.",
  "The gym is being painted, so you do your weights in the corridor.",
  "You lose at cards on Tuesday and win it back on Wednesday.",
  "Set pieces, every day. By Friday you could take that corner asleep.",
  "The bus is late, the rice is cold, and nobody minds much.",
  "You get your hair cut. Nobody says a word about it, which is a bad sign.",
  "The kit man is on holiday, and all week nothing is where it should be.",
  "You watch the last match twice. It gets no better, but it gets clearer.",
  "The fog does not lift until Thursday. You train by ear.",
  "You buy new boots and spend the week breaking them in.",
  "Your phone is quiet, and so are your legs. You had forgotten what that feels like.",
  "A good week of training. Nobody will ever know, except the people who were there.",
  "You sort out a drawer. At the bottom is a ticket from a match you do not remember.",
  "The groundsman has cut the grass a finger shorter. For three days nobody can pass.",
  "You learn to cook one thing. You eat it four times.",
  "There is a new coffee machine at the training ground. It takes the staff until Friday to work it out.",
  "You run the same hill as last week, four seconds faster. Nobody is timing it but you.",
  "The team bus has a new driver. He takes a wrong turning, and you see a part of town you never knew was there.",
  "Somebody has mixed up all the socks. The week never quite recovers.",
  "You spend an hour on your weaker foot every day. It is still your weaker foot.",
  "A neighbour asks what you do for a living. You say that you work outdoors.",
  "The wind blows the goal over twice. You play the rest of the session with one goal and two jackets.",
  "Weights, video, a long bath. You are asleep before the news.",
  "The youngest one in the squad passes a driving test, and for a week nobody parks next to them.",
  "You go to bed at ten every night and tell nobody.",
];

/** For quiet weeks without training. */
export const QUIET_INJURED_LINES: readonly string[] = [
  "Ice, bicycle, ice. You can hear the others through the wall.",
  "The physio has a radio with one station. You know all the songs by now.",
  "You do your exercises, and then you do them again, because there is nothing else to do.",
  "You walk one lap of the pitch while the others run ten.",
  "The physio bends it, looks at you, and bends it a bit further. Better than last week.",
  "You watch training from a chair. Somebody has written your name on it.",
];

/** For a summer with nothing new to tell. */
export const QUIET_SUMMER_LINES: readonly string[] = [
  "Pre-season again. The hill is the same hill. You know by now where to breathe.",
  "Three weeks of running, two dull friendlies, and a peg with your name on it.",
  "The summer is over before the tan is. The first morning back is all handshakes and heart rates.",
  "New training kit, old jokes. By the second week it is as if nobody had ever been away.",
  "You come back a day early, as you always do, and find the groundsman on his own with the sprinklers.",
  "A month of ice, pasta and early nights. Nothing happens, which is how a good pre-season goes.",
];
