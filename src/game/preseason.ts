import { SUMMERS } from "./summers";
import type { Risk, Tier } from "./dice";
import type { Effect, EventOption, StoryEvent } from "./events";
import type { Role } from "./people";
import type { Attribute } from "./player";

/**
 * Pre-season: a short build-up before the first match, in order, where the player meets
 * family, friends and the people at the club. Choices here already matter.
 */

type Texts = [disaster: string, setback: string, success: string, triumph: string];

/** A choice whose result also moves how someone feels about you. */
export function option(
  id: string,
  risk: Risk,
  attribute: Attribute,
  label: string,
  say: string,
  role: Role,
  [disaster, setback, success, triumph]: Texts,
  extras: Partial<Record<Tier, Effect[]>> = {},
): EventOption {
  const bond = (tier: Tier, amount: number): Effect[] => [
    { type: "relationship", role, amount },
    ...(extras[tier] ?? []),
  ];
  return {
    id,
    label,
    say,
    risk,
    attribute,
    role,
    outcomes: {
      disaster: { text: disaster, effects: bond("disaster", risk === "risky" ? -20 : -8) },
      setback: { text: setback, effects: bond("setback", risk === "risky" ? -8 : -3) },
      success: { text: success, effects: bond("success", risk === "risky" ? 16 : 8) },
      triumph: { text: triumph, effects: bond("triumph", risk === "risky" ? 28 : 14) },
    },
  };
}

export const PRESEASON: readonly StoryEvent[] = [
  {
    id: "pre-home",
    title: "The night before you leave",
    roles: ["parent", "parent2", "sibling", "buddy"],
    weight: 0,
    lines: [
      {
        text: "Your bag is packed by the door. Dinner is your favourite, which means everyone is trying not to be sad.",
      },
      { who: "parent", text: "I have put soup in your bag. You will call, won't you?" },
      { who: "parent2", text: "Ring us if you need money. Ring us if you don't." },
      { who: "sibling", text: "So can I have your room?" },
      { who: "buddy", text: "Do not forget who taught you to take a corner." },
    ],
    options: [
      option(
        "call",
        "safe",
        "composure",
        "Promise to call every week",
        "Every Sunday. Promise.",
        "parent",
        [
          "Your voice cracks and the table goes silent.",
          "They nod, knowing how promises like that go.",
          "It is a small promise, and it is exactly the one they needed.",
          "They write “Sunday” on the calendar in thick pen. Everyone laughs.",
        ],
      ),
      option(
        "honest",
        "balanced",
        "charisma",
        "Admit you are scared and excited",
        "Honestly? I am terrified.",
        "parent",
        [
          "Saying it makes it worse. Nobody sleeps much.",
          "It comes out muddled, and they worry.",
          "They tell you everyone is scared the first time. It helps.",
          "You talk until two in the morning. You leave feeling braver than ever.",
        ],
      ),
      option(
        "vow",
        "risky",
        "charisma",
        "Say you will come back as somebody",
        "Next time you see me, I will be somebody.",
        "buddy",
        [
          "It sounds like you think this house is nothing. It stings, and they show it.",
          "An awkward silence. Your friend studies the floor.",
          "Your friend grins. “I will hold you to that.”",
          "Your friend shakes on it like a contract. You will think of this on hard days.",
        ],
        { triumph: [{ type: "potential", amount: 1 }] },
      ),
    ],
  },
  {
    id: "pre-office",
    title: "The manager's office",
    roles: ["coach"],
    weight: 0,
    lines: [
      {
        text: "The office at {club} is small, with a whiteboard full of crossed-out names. {coach} does not stand up.",
      },
      { who: "coach", text: "So you are the kid. Tell me why you are here." },
    ],
    options: [
      option(
        "learn",
        "safe",
        "composure",
        "Say you are here to learn",
        "To learn. Whatever it takes.",
        "coach",
        [
          "You mumble it. He has already looked back at the whiteboard.",
          "“Everyone says that,” he says.",
          "“Good. Start by listening.”",
          "He pulls out a chair. For ten minutes he teaches you something.",
        ],
      ),
      option(
        "explain",
        "balanced",
        "vision",
        "Explain how you see your game",
        "I read the game early. Let me show you.",
        "coach",
        [
          "You get lost halfway through your own explanation.",
          "He lets you finish, and says nothing useful back.",
          "He raises an eyebrow and moves a magnet on the board.",
          "He hands you the magnet. “Show me.” You do, and he writes something down.",
        ],
      ),
      option(
        "start",
        "risky",
        "charisma",
        "Say you are here to start",
        "To start. Not to watch.",
        "coach",
        [
          "“Then you are in the wrong building.” The door is held open for you.",
          "A long, cold look. “We will see.”",
          "The corner of his mouth moves. “Earn it.”",
          "He laughs for the first time. “I like that. Do not make me regret it.”",
        ],
        {
          triumph: [{ type: "tag", tag: "coach-backer" }],
          disaster: [{ type: "tag", tag: "coach-doubts" }],
        },
      ),
    ],
  },
  {
    id: "pre-dressing-room",
    title: "The dressing room",
    roles: ["captain", "friend"],
    weight: 0,
    lines: [
      {
        text: "Every peg is taken but one. {captain} points at it without looking up, and a player about your age shuffles along the bench.",
      },
      { who: "friend", text: "Sit here. I was the new one last year." },
      { who: "captain", text: "That one. It has a nail in it, so mind your shirt." },
    ],
    options: [
      option(
        "listen",
        "safe",
        "composure",
        "Sit down and listen",
        "(You nod and take the peg.)",
        "friend",
        [
          "You sit on someone's boots. It follows you for a week.",
          "You stay silent so long they forget you are there.",
          "Your neighbour talks you through who is who.",
          "By the end you know every nickname and have been given one.",
        ],
      ),
      option(
        "introduce",
        "balanced",
        "charisma",
        "Introduce yourself to everyone",
        "Hello, all. I am {player}.",
        "captain",
        [
          "Nobody looks up. You finish your sentence to a closing shower door.",
          "A few polite nods.",
          "The captain gets up and shakes your hand.",
          "A round of applause, half mocking and half real.",
        ],
      ),
      option(
        "boots",
        "risky",
        "charisma",
        "Make a joke about the captain's boots",
        "Nice boots, skipper. Were they new in 1998?",
        "captain",
        [
          "Silence. He stares at you until you look away.",
          "One nervous laugh, quickly swallowed.",
          "The room howls and he throws a sock at you.",
          "He laughs so hard he has to sit down. You are in.",
        ],
        { triumph: [{ type: "tag", tag: "dressing-room-friend" }] },
      ),
    ],
  },
  {
    id: "pre-rival",
    title: "First training",
    roles: ["rival", "coach"],
    weight: 0,
    lines: [
      {
        text: "The squad is split in two. You find yourself opposite {rival}, whose shirt is the one you want.",
      },
      { who: "rival", text: "They said we signed someone. I expected someone bigger." },
    ],
    options: [
      option(
        "football",
        "safe",
        "composure",
        "Let your football answer",
        "(You say nothing and ask for the ball.)",
        "coach",
        [
          "Your first touch goes out for a throw. He claps, slowly.",
          "A quiet session. Neither of you stands out.",
          "You keep it simple and do not lose it once.",
          "You are the best player on the pitch for ten minutes, and the coach saw all of them.",
        ],
      ),
      option(
        "skill",
        "balanced",
        "technique",
        "Beat him with a bit of skill",
        "Watch your ankles.",
        "coach",
        [
          "You trip over the ball. The whole pitch enjoys it.",
          "He reads it and takes the ball off you.",
          "You slip past him, and a few people notice.",
          "He ends up on the grass. Somebody filmed it.",
        ],
      ),
      option(
        "tackle",
        "risky",
        "strength",
        "Go in hard on the first tackle",
        "Welcome yourself.",
        "rival",
        [
          "You hurt him and your own ankle. Training stops.",
          "A foul, a shove and an early shower for both of you.",
          "You win the ball cleanly. He gets up looking at you differently.",
          "A perfect tackle. He holds out his hand and says nothing, which says plenty.",
        ],
        { disaster: [{ type: "injury", weeks: 1 }] },
      ),
    ],
  },
  {
    id: "pre-agent",
    title: "A card outside the ground",
    roles: ["agent", "parent"],
    weight: 0,
    lines: [
      {
        text: "Outside the ground someone in a good coat is waiting. It is {agent}, card already out.",
      },
      { who: "agent", text: "I look after young players. Let me look after you." },
      { who: "parent", text: "(a message) Be careful who you trust." },
    ],
    options: [
      option(
        "family",
        "safe",
        "composure",
        "Say you will talk to your family first",
        "Let me talk to my family first.",
        "parent",
        [
          "He takes offence and says so to people who matter.",
          "He shrugs and walks off, and you wonder if that was your chance.",
          "Your family are relieved you asked.",
          "You go through the contract together at the kitchen table, by video.",
        ],
      ),
      option(
        "ask",
        "balanced",
        "vision",
        "Ask who else he represents",
        "Who else do you look after?",
        "agent",
        [
          "He talks for twenty minutes and you understand nothing.",
          "He names players you have never heard of.",
          "He answers straight, and you respect that.",
          "He is impressed you asked, and offers better terms.",
        ],
      ),
      option(
        "shake",
        "risky",
        "charisma",
        "Shake hands on it now",
        "Done. Do not make me regret it.",
        "agent",
        [
          "You have agreed to something you did not read. It will cost you.",
          "Home is not happy, and he already wants a fee.",
          "He gets to work that same afternoon.",
          "By evening a boot company has called. He is good at this.",
        ],
        {
          disaster: [
            { type: "tag", tag: "agent-suspicious", ifTwist: { role: "agent", twist: "skims" } },
          ],
          triumph: [{ type: "reputation", amount: 4 }],
        },
      ),
    ],
  },
  {
    id: "pre-eve",
    title: "The night before the season",
    roles: ["buddy", "friend"],
    weight: 0,
    lines: [
      { text: "Tomorrow it counts. Your phone lights up twice at once." },
      { who: "buddy", text: "Big day. Remember the pitch behind the school?" },
      { who: "friend", text: "Can't sleep either? A few of us are getting food." },
    ],
    options: [
      option(
        "sleep",
        "safe",
        "composure",
        "Turn the phone over and sleep",
        "(You turn the phone face down.)",
        "friend",
        [
          "You stare at the ceiling until four.",
          "You sleep badly and feel you let someone down.",
          "A full night. You wake up ready.",
          "The best sleep in months. You feel unstoppable.",
        ],
      ),
      option(
        "home",
        "balanced",
        "charisma",
        "Call your friend from home",
        "I remember. You cheated every time.",
        "buddy",
        [
          "The call turns into an old argument.",
          "A short call, both of you distracted.",
          "Ten minutes of nonsense and your nerves are gone.",
          "You laugh until your stomach hurts, and remember why you started.",
        ],
      ),
      option(
        "food",
        "risky",
        "charisma",
        "Go out with your teammate",
        "Ten minutes. Where?",
        "friend",
        [
          "Ten minutes becomes three hours, and the coach hears about it.",
          "Heavy food and a late night. You feel it in the morning.",
          "Good company, early enough, no harm done.",
          "The best night yet. You walk out tomorrow as one of them.",
        ],
        {
          disaster: [
            { type: "relationship", role: "friend", amount: -5 },
            { type: "tag", tag: "photo-scandal" },
          ],
        },
      ),
    ],
  },
];

/** Later pre-seasons: a short word before it all starts again. */
export const RETURNING: readonly StoryEvent[] = [
  {
    id: "pre-return",
    title: "Back for pre-season",
    roles: ["coach"],
    weight: 0,
    lines: [
      { text: "The grass is new, the kit still smells of the packet, and {coach} wants a word." },
      { who: "coach", text: "Sit down. What do you want from this season?" },
    ],
    options: [
      option(
        "steady",
        "safe",
        "composure",
        "Say you want to keep improving",
        "To be better than last year.",
        "coach",
        [
          "It comes out flat, and he moves on to someone else.",
          "“Everyone says that,” he tells you.",
          "“Good. We will hold you to it.”",
          "He shows you the notes he made on you all summer. He has plans.",
        ],
      ),
      option(
        "role",
        "balanced",
        "charisma",
        "Ask for a bigger role",
        "I want more of the team to go through me.",
        "coach",
        [
          "He reminds you, loudly, of every mistake you made last year.",
          "“Show me first,” he says.",
          "“Then take it,” he says, and means it.",
          "He tells you he was about to ask you the same thing.",
        ],
        { triumph: [{ type: "tag", tag: "coach-backer" }] },
      ),
      option(
        "trophy",
        "risky",
        "charisma",
        "Say you want to win everything",
        "Every trophy we enter.",
        "coach",
        [
          "He laughs in front of the squad. It follows you for weeks.",
          "A raised eyebrow. “Walk before you run.”",
          "He likes the nerve. “Then train like it.”",
          "He repeats it to the whole squad, and they believe it.",
        ],
        { disaster: [{ type: "tag", tag: "coach-doubts" }] },
      ),
    ],
  },
  ...SUMMERS,
];
