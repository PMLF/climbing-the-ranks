import type { EventOption, StoryEvent } from "./events";
import type { Role } from "./people";
import { option } from "./preseason";

/**
 * Scenes about people leaving, and meeting again. They are written once and cast with
 * whoever it concerns: "{R}" stands for that person's role (a captain, a team-mate, the
 * manager). All of these roles are men in this version.
 */

export const REASONS = ["choice", "wants-out", "pushed-out", "sacked", "you-go"] as const;
export type DepartureReason = (typeof REASONS)[number];

interface Template {
  title: string;
  lines: { who?: "R" | "coach"; text: string }[];
  options: (role: Role) => EventOption[];
  withCoach?: boolean;
}

const stays = (role: Role) => [{ type: "stay" as const, role }];

const FAREWELLS: Record<DepartureReason, Template> = {
  choice: {
    title: "A goodbye",
    lines: [
      { text: "{R} catches you by the lockers, a bag over one shoulder." },
      {
        who: "R",
        text: "I have agreed to go somewhere else. I wanted you to hear it from me first.",
      },
      { who: "R", text: "It is not about you. It is a chance I may not get twice." },
    ],
    options: (role) => [
      option("wish", "safe", "composure", "Wish him well", "Go and take it. You earned it.", role, [
        "It comes out flat, as if you could not care less.",
        "An awkward handshake and not much else.",
        "He hugs you and promises to keep in touch.",
        "He presses a lucky coin into your hand. “Mine ran out here.”",
      ]),
      option(
        "why",
        "balanced",
        "charisma",
        "Ask him what really decided it",
        "Why now? Truthfully.",
        role,
        [
          "It sounds like an accusation. He picks up his bag.",
          "He gives you the version he gave the press.",
          "He tells you about home, money and an offer he cannot turn down.",
          "You talk for an hour. He tells you what he wishes he had known at your age.",
        ],
        { triumph: [{ type: "xp", attribute: "composure", amount: 20 }] },
      ),
      option(
        "stay",
        "risky",
        "charisma",
        "Ask him to stay",
        "Do not go. Give it one more year.",
        role,
        [
          "“Easy for you to say.” You have never heard him so cold.",
          "He shakes his head. It is done.",
          "He sits back down, and after a long while, takes out his phone to call it off.",
          "He laughs, tears up the plan and says you owe him a season.",
        ],
        { success: stays(role), triumph: stays(role) },
      ),
    ],
  },
  "wants-out": {
    title: "Clearing the locker",
    lines: [
      { text: "{R} is emptying his locker, hard enough for the whole room to hear." },
      { who: "R", text: "I have asked to leave. I cannot do this place any more." },
      { who: "R", text: "And you know you are part of why." },
    ],
    options: (role) => [
      option(
        "silent",
        "safe",
        "composure",
        "Say nothing and let him go",
        "(You hold his eye and say nothing.)",
        role,
        [
          "He takes your silence as agreement, and tells people so.",
          "He leaves without looking back.",
          "He pauses at the door, nods once and goes.",
          "Your calm takes the heat out of it. “Maybe it was not all you,” he says.",
        ],
      ),
      option(
        "sorry",
        "balanced",
        "charisma",
        "Apologise for your part",
        "If I made it worse, I am sorry.",
        role,
        [
          "“Too late for that,” and the locker slams.",
          "He shrugs. The damage is done.",
          "He accepts it. You part on decent terms.",
          "He stops packing. “Say that again.” By the evening he has withdrawn the request.",
        ],
        { triumph: stays(role) },
      ),
      option(
        "running",
        "risky",
        "composure",
        "Tell him he is running away",
        "So that is it? You run?",
        role,
        [
          "It ends with the two of you being pulled apart.",
          "He calls you something that cannot be taken back.",
          "It stings, and he knows you are right. He still goes.",
          "He glares, then unpacks. “Fine. I am staying to beat you.”",
        ],
        { triumph: stays(role) },
      ),
    ],
  },
  "pushed-out": {
    title: "Told to find a club",
    withCoach: true,
    lines: [
      { text: "{coach} has told {R} to find another club. {R} finds you in the car park." },
      { who: "R", text: "He wants me gone. Did you know about this?" },
    ],
    options: (role) => [
      option(
        "out",
        "safe",
        "composure",
        "Say you are sorry and stay out of it",
        "I am sorry. I did not know.",
        role,
        [
          "He thinks you did know.",
          "“Everyone is sorry,” he says.",
          "He thanks you for being honest.",
          "He says you are the only one who bothered to look him in the eye.",
        ],
      ),
      option(
        "word",
        "balanced",
        "charisma",
        "Promise to put in a word, quietly",
        "Let me talk to him. No promises.",
        "coach",
        [
          "The manager does not like being lobbied, least of all by you.",
          "The manager listens and changes nothing.",
          "The manager hears you out. It is not enough, but he notes who spoke up.",
          "The manager sleeps on it and keeps him.",
        ],
        { disaster: [{ type: "tag", tag: "coach-doubts" }], triumph: stays(role) },
      ),
      option(
        "fight",
        "risky",
        "charisma",
        "Go to the manager now and fight for him",
        "Give me five minutes with the boss.",
        "coach",
        [
          "“You can go with him,” the manager says, and he is not joking.",
          "You are thrown out of the office.",
          "The manager is furious, then thoughtful. He stays.",
          "The manager says he wishes more of the squad had your nerve. He stays.",
        ],
        {
          disaster: [{ type: "tag", tag: "coach-doubts" }],
          success: stays(role),
          triumph: [...stays(role), { type: "tag", tag: "coach-backer" }],
        },
      ),
    ],
  },
  sacked: {
    title: "The manager's last morning",
    lines: [
      { text: "The whiteboard is already wiped. {R} is putting photographs into a box." },
      { who: "R", text: "They have let me go. Do not look like that, it is the job." },
    ],
    options: (role) => [
      option(
        "thanks",
        "safe",
        "composure",
        "Thank him for the chance",
        "You gave me a chance. Thank you.",
        role,
        [
          "Your voice goes, and he has to comfort you instead.",
          "He nods without really hearing it.",
          "“You were worth it,” he says.",
          "He writes a number on a card. “Wherever I end up, ring me.”",
        ],
      ),
      option(
        "advice",
        "balanced",
        "vision",
        "Ask what you still need to learn",
        "What should I work on?",
        role,
        [
          "“Reading the room, for a start.”",
          "He is too tired for it today.",
          "He draws it on the empty board.",
          "He talks you through your whole game. You will remember it for years.",
        ],
        {
          success: [{ type: "xp", attribute: "vision", amount: 15 }],
          triumph: [{ type: "xp", attribute: "vision", amount: 35 }],
        },
      ),
      option(
        "public",
        "risky",
        "charisma",
        "Say publicly that the club is wrong",
        "I will say it to anyone who asks.",
        role,
        [
          "The board hears, and your next contract talk is very short.",
          "It causes a fuss and helps nobody.",
          "He is moved that you would stick your neck out.",
          "Supporters take up your words. He leaves to applause.",
        ],
        {
          disaster: [{ type: "reputation", amount: -6 }],
          triumph: [{ type: "reputation", amount: 5 }],
        },
      ),
    ],
  },
  "you-go": {
    title: "Your turn to leave",
    lines: [
      { text: "Your boots are in a carrier bag. {R} is waiting by the gate." },
      { who: "R", text: "So it is true, then. You are going." },
    ],
    options: (role) => [
      option(
        "thank",
        "safe",
        "composure",
        "Thank him for everything",
        "I would not be going without you.",
        role,
        [
          "It sounds rehearsed.",
          "He pats your shoulder and walks off.",
          "He pretends something is in his eye.",
          "He gives you the dressing room's farewell: all of them, out of nowhere, singing.",
        ],
      ),
      option(
        "explain",
        "balanced",
        "charisma",
        "Explain why you are going",
        "I have to find out how good I am.",
        role,
        [
          "He hears that this place was never good enough for you.",
          "He does not really understand.",
          "He understands. He would have done the same.",
          "“Then go and find out. And tell me what it is like up there.”",
        ],
      ),
      option(
        "outgrown",
        "risky",
        "charisma",
        "Say you have outgrown the place",
        "Honestly? I am better than this.",
        role,
        [
          "It goes round the club in an hour. You will not be welcomed back.",
          "He looks at you for a long time and turns away.",
          "“Arrogant,” he grins. “Prove it.”",
          "He roars with laughter. “At last, some nerve. Go on.”",
        ],
        { disaster: [{ type: "reputation", amount: -4 }] },
      ),
    ],
  },
};

export const REUNION_TONES = ["warm", "cold", "warm-again", "cold-again"] as const;
export type ReunionTone = (typeof REUNION_TONES)[number];

/** How a meeting begins. "{R}" is the person. */
type Meeting = [title: string, text: string, says: string];

const REUNIONS: Record<ReunionTone, readonly Meeting[]> = {
  warm: [
    [
      "A familiar face",
      "In the tunnel, in the other colours, is {R}.",
      "Look at you. You have grown. Still lacing your boots like that?",
    ],
    [
      "The voice behind you",
      "You know the voice before you turn round. {R} is here with this week's opponents.",
      "I told them everything about you. I left out the thing with the bus.",
    ],
    [
      "Two coffees",
      "The hotel is full of people in tracksuits. One of them, {R}, has already ordered for you.",
      "No sugar. You see? I remember the important things.",
    ],
    [
      "On the wrong side",
      "{R} walks out to warm up at the other end, stops halfway, and comes over.",
      "It is strange to see you from here. You looked smaller next to me.",
    ],
    [
      "The same old laugh",
      "Somebody laughs in the corridor, and you would know that laugh anywhere. {R} has two children by the hand.",
      "This is the one I told you about. No, not the funny one. The other one.",
    ],
  ],
  cold: [
    [
      "Unfinished business",
      "In the tunnel, in the other colours, is {R}, and he has seen you.",
      "I wondered whether you would have the nerve to look at me.",
    ],
    [
      "A hand that does not come out",
      "The teams are shaking hands. {R} is the last one in the row, with both hands behind his back.",
      "You have not changed. I was hoping that you had.",
    ],
    [
      "Across the car park",
      "{R} gets off the other bus and stands there until you have seen him.",
      "They asked me what you were like. I took my time over that answer.",
    ],
  ],
  "warm-again": [
    [
      "Him again",
      "You see {R} before he sees you. It has been a few years.",
      "They told me you were still going. I said, of course he is.",
    ],
    [
      "Older, both of you",
      "{R} is in the other camp again. He looks at your hair, and you look at his.",
      "Not one word. You first, then me, and then we stop.",
    ],
    [
      "A habit by now",
      "Every few years it happens: a fixture list, a tunnel, and {R}.",
      "We should do this on purpose some day. With food.",
    ],
  ],
  "cold-again": [
    [
      "Still not forgotten",
      "{R} is with the other team again. The years have not made him any friendlier.",
      "I had hoped you would have stopped by now.",
    ],
    [
      "The same look",
      "It has been years, and {R} still looks at you as if it had been yesterday.",
      "Do you know, I cannot even remember how it started. I only remember that it was you.",
    ],
  ],
};

/** How many ways there are of meeting someone again in this mood. */
export const reunionWords = (tone: ReunionTone): number => REUNIONS[tone].length;

const reunionOptions = (tone: ReunionTone, role: Role): EventOption[] => [
  option(
    "shake",
    "safe",
    "composure",
    "Shake hands and get your head right",
    "Good to see you. After the match.",
    role,
    [
      "You are still thinking about it at half-time.",
      "A stiff handshake that stays with you.",
      "A quick, decent moment, and your mind is on the game.",
      tone.startsWith("warm")
        ? "He pulls you into a hug in front of both teams."
        : "He holds on to your hand a second longer. It is as close to peace as you will get.",
    ],
  ),
  option(
    "talk",
    "balanced",
    "charisma",
    "Take a minute to clear the air",
    "Have you got a minute? Properly.",
    role,
    [
      "An old argument starts again and the referee has to wait.",
      "Neither of you finds the words.",
      "Whatever it was, it matters less now.",
      "By the time the teams walk out, it is as if you never parted.",
    ],
  ),
  option(
    "needle",
    "risky",
    "composure",
    "Promise him an afternoon to forget",
    "Hope you slept well. You will need it.",
    role,
    [
      "He says he will make you pay for that, and he means it.",
      "He is not amused, and neither is your manager.",
      "He grins. It is on, and you are sharper for it.",
      "You see it in his face: you are already inside his head.",
    ],
    { triumph: [{ type: "xp", attribute: "composure", amount: 20 }] },
  ),
];

/** Puts a role into the "{R}" places of a template. */
function cast(role: Role, lines: Template["lines"]): StoryEvent["lines"] {
  return lines.map((line) => ({
    who: line.who === "R" ? role : line.who,
    text: line.text.replaceAll("{R}", `{${role}}`),
  }));
}

export function farewellEvent(reason: DepartureReason, role: Role): StoryEvent {
  const template = FAREWELLS[reason];
  return {
    id: `farewell:${reason}:${role}`,
    title: template.title,
    roles: template.withCoach ? [role, "coach"] : [role],
    weight: 0,
    followUp: true,
    lines: cast(role, template.lines),
    options: template.options(role),
  };
}

export function reunionEvent(tone: ReunionTone, role: Role, words = 0): StoryEvent | undefined {
  const meeting = REUNIONS[tone][words];
  if (!meeting) return undefined;
  const [title, text, says] = meeting;
  return {
    id: `reunion:${tone}:${role}:${words}`,
    title,
    roles: [role],
    weight: 0,
    followUp: true,
    lines: cast(role, [{ text }, { who: "R", text: says }]),
    options: reunionOptions(tone, role),
  };
}
