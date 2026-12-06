import type { Risk, Tier } from "./dice";
import type { Attribute } from "./player";
import type { Role } from "./people";

/**
 * Story events are data. A small engine (see story.ts) picks which ones can happen
 * from the player's tags, relationships, week and position, and applies their effects.
 *
 * Text can use {player}, {club}, and a role name such as {coach} for that person's name
 * or {coach:warn} for a line in their voice (praise, warn, demand, comfort).
 */

export type Effect =
  | { type: "morale" | "reputation" | "potential"; amount: number }
  | { type: "xp"; attribute: Attribute; amount: number }
  | { type: "relationship"; role: Role; amount: number }
  | { type: "tag"; tag: string; remove?: boolean; ifTwist?: { role: Role; twist: string } }
  | { type: "schedule"; eventId: string; inWeeks: number }
  | { type: "transfer"; direction: "up" | "down" }
  | { type: "injury"; weeks: number };

export interface Outcome {
  text: string;
  effects?: Effect[];
}

export interface EventOption {
  id: string;
  label: string;
  risk: Risk;
  /** The attribute added to the roll. */
  attribute: Attribute;
  /** The person whose opinion of you helps or hurts the roll. */
  role?: Role;
  outcomes: Record<Tier, Outcome>;
}

export interface Requirements {
  minWeek?: number;
  maxWeek?: number;
  /** Only while a transfer window is open. */
  window?: boolean;
  tagsAll?: string[];
  tagsNone?: string[];
  /** Only these positions. */
  positions?: string[];
}

export interface StoryEvent {
  id: string;
  title: string;
  /** The people in the scene. The first one is the main person. */
  roles: Role[];
  weight: number;
  requires?: Requirements;
  /** Follow-up events only happen when a choice scheduled them. */
  followUp?: boolean;
  text: string;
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

export const EVENTS: readonly StoryEvent[] = [
  {
    id: "coach-extra-session",
    title: "Staying behind",
    roles: ["coach"],
    weight: 10,
    requires: { minWeek: 1, maxWeek: 34 },
    text: "Training is over and the pitch is empty. {coach} waves you over and rolls a ball your way. “{coach:demand}”",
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
          "Everything clicks. “{coach:praise}” he says, almost smiling.",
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
    requires: { minWeek: 1, maxWeek: 12 },
    text: "{captain} tosses the club's kit bags at the youngest players. “{captain:demand}” The dressing room goes quiet and waits to see what you do.",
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
    text: "{rival} plays in your position and has no plans to give it up. After training he catches your eye. “{rival:warn}”",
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
    requires: { minWeek: 4, maxWeek: 33 },
    text: "{journalist} from the local press asks for five minutes. “{journalist:demand} Where do you see yourself in five years?”",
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
    text: "{journalist} is calling again. Your “best in the world” line is a headline next to a photo of you, and {coach} has read it. “{journalist:demand} One more quote?”",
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
    text: "{agent} rings during the transfer window. “{agent:demand} There is interest. How do you want me to play it?”",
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
    text: "A friend at the club mentions a payment that never reached you. You think of {agent}. Something does not add up.",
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
          "You find exactly where the money went. You are not the first player he has done this to.",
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
        "Ask him directly",
        [
          "He turns it around and makes you feel ungrateful.",
          "He gives a smooth answer. You are not sure whether to believe it.",
          "He admits a mistake and puts it right.",
          "He puts it right on the spot and promises it will never happen again.",
        ],
        { success: [{ type: "tag", tag: "agent-resolved" }] },
        "agent",
      ),
      option(
        "fire",
        "risky",
        "composure",
        "Fire him on the spot",
        [
          "You fire him, he spreads the story, and you learn how many doors he held.",
          "A messy break. You are alone, and it shows.",
          "A clean break. A better agent soon calls.",
          "He folds immediately. A respected agent calls the same afternoon.",
        ],
        {
          disaster: [{ type: "morale", amount: -10 }],
          success: [{ type: "tag", tag: "agent-resolved" }],
          triumph: [
            { type: "tag", tag: "agent-resolved" },
            { type: "reputation", amount: 3 },
          ],
        },
      ),
    ],
  },
  {
    id: "parent-call",
    title: "A call from home",
    roles: ["parent"],
    weight: 9,
    requires: { minWeek: 3, maxWeek: 38 },
    text: "{parent} calls after a long day. “{parent:comfort} Are you eating properly? Are you happy there?”",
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
    requires: { minWeek: 5, maxWeek: 36 },
    text: "{friend} wants you to come to a party. “{friend:demand} It is only one night.” You have a match in two days.",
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
          "A great night, a bad morning. You play like you are underwater.",
          "A wild night that somehow does not show on the pitch.",
          "A legendary night. The team talks about it for weeks, and you still play well.",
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
    text: "A clip of one of your moves from training is going round the internet. People you do not know are arguing about you, and {journalist} wants a reaction.",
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
    requires: { minWeek: 3, maxWeek: 36, tagsNone: ["injured-recently"] },
    text: "A heavy tackle in training leaves your ankle throbbing. {coach} is watching, and the next match is never far away.",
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
    requires: { minWeek: 5, maxWeek: 36 },
    text: "Your name is not on the team sheet again. {coach} passes you in the corridor. “{coach:warn}”",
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

const eventById = new Map(EVENTS.map((event) => [event.id, event]));

export function getEvent(id: string): StoryEvent | undefined {
  return eventById.get(id);
}

/** Short scenes for weeks with no decision to make. */
export const QUIET_WEEK_LINES: readonly string[] = [
  "A quiet week. Training, meals, sleep, repeat.",
  "Rain all week. The pitch is heavy and everyone is tired.",
  "Nothing dramatic happens. You catch up on rest and phone calls.",
  "The week passes in a blur of drills and video sessions.",
  "A normal week, which is how every career is built.",
  "You spend the week on the training ground and early nights.",
];
