import type { Effect, EventOption, StoryEvent } from "./events";
import { option } from "./preseason";

type Outcomes = Parameters<typeof option>[7];

export const OVER: Effect[] = [{ type: "partner", stage: "over" }];
const date = (inWeeks: number, eventId = "first-date"): Effect[] => [
  { type: "partner", stage: "dating" },
  { type: "schedule", eventId, inWeeks },
];
/** For a player who wants no more than that. */
const JUST_AN_EVENING: Outcomes = {
  disaster: OVER,
  setback: OVER,
  success: OVER,
  triumph: [...OVER, { type: "morale", amount: 4 }],
};
const DATE_SOON: Outcomes = {
  disaster: OVER,
  setback: OVER,
  success: date(2),
  triumph: date(1),
};
const DATE_OR_MORE: Outcomes = {
  disaster: OVER,
  setback: OVER,
  success: date(1),
  triumph: [{ type: "partner", stage: "together" }],
};

/** The same, with something other than dinner to look forward to. */
const WALK_SOON: Outcomes = {
  ...DATE_SOON,
  success: date(2, "first-walk"),
  triumph: date(1, "first-walk"),
};
const WALK_OR_MORE: Outcomes = { ...DATE_OR_MORE, success: date(1, "first-walk") };

/** With several ways of meeting someone, each of them is rare. */
const MEET_SHARE = 0.012;
const MEET_REST = 7;

const meeting = (
  id: string,
  title: string,
  text: string,
  says: string,
  options: EventOption[],
): StoryEvent => ({
  id,
  title,
  roles: ["partner"],
  weight: 9,
  share: MEET_SHARE,
  rest: MEET_REST,
  requires: { minAge: 18, tagsNone: ["has-partner", "dating-someone"] },
  lines: [{ text }, { who: "partner", text: says }],
  options,
});

/** The ways of meeting someone. What comes of it is up to the player, and to her. */
export const MEETINGS: readonly StoryEvent[] = [
  {
    id: "meet-someone",
    title: "A seat at the end of the table",
    roles: ["partner"],
    weight: 9,
    share: MEET_SHARE,
    rest: MEET_REST,
    requires: { minAge: 18, tagsNone: ["has-partner", "dating-someone"] },
    lines: [
      {
        text: "At a quiet birthday dinner you end up next to {partner}, who has no idea who you are. It is a relief.",
      },
      { who: "partner", text: "So what do you do? No, wait. Let me guess." },
    ],
    options: [
      option(
        "chat",
        "safe",
        "composure",
        "Enjoy the evening and leave it there",
        "Guess away.",
        "partner",
        [
          "You talk about yourself all night, and she is glad to leave.",
          "A pleasant hour. You never learn each other's number.",
          "A good evening, and a wave goodbye.",
          "The best conversation you have had in months, and neither of you tries to make it more than that.",
        ],
        {
          disaster: [{ type: "partner", stage: "over" }],
          setback: [{ type: "partner", stage: "over" }],
          success: [{ type: "partner", stage: "over" }],
          triumph: [
            { type: "partner", stage: "over" },
            { type: "morale", amount: 4 },
          ],
        },
      ),
      option(
        "number",
        "balanced",
        "charisma",
        "Ask for her number",
        "Can I see you again?",
        "partner",
        [
          "You ask in front of everyone and she is mortified.",
          "“Maybe,” she says, which you both know means no.",
          "She types it into your phone herself.",
          "She had hers ready. “Took you long enough.”",
        ],
        {
          disaster: [{ type: "partner", stage: "over" }],
          setback: [{ type: "partner", stage: "over" }],
          success: [
            { type: "partner", stage: "dating" },
            { type: "schedule", eventId: "first-date", inWeeks: 2 },
          ],
          triumph: [
            { type: "partner", stage: "dating" },
            { type: "schedule", eventId: "first-date", inWeeks: 1 },
          ],
        },
      ),
      option(
        "ask-out",
        "risky",
        "charisma",
        "Ask her out on the spot",
        "Dinner. Just us. Tomorrow.",
        "partner",
        [
          "She says no, clearly, and the whole table hears.",
          "“You are very sure of yourself,” she says, and turns away.",
          "She laughs, thinks about it, and says yes.",
          "“I was going to ask you,” she says.",
        ],
        {
          disaster: [{ type: "partner", stage: "over" }],
          setback: [{ type: "partner", stage: "over" }],
          success: [
            { type: "partner", stage: "dating" },
            { type: "schedule", eventId: "first-date", inWeeks: 1 },
          ],
          triumph: [{ type: "partner", stage: "together" }],
        },
      ),
    ],
  },

  {
    id: "meet-laundrette",
    title: "Somebody else's socks",
    roles: ["partner"],
    weight: 9,
    share: MEET_SHARE,
    rest: MEET_REST,
    requires: { minAge: 18, tagsNone: ["has-partner", "dating-someone"] },
    lines: [
      {
        text: "The washing machine at home is broken, so you are in a launderette at nine in the evening. Somebody has taken your washing out and folded it. {partner} is still holding one of your socks.",
      },
      { who: "partner", text: "I needed the machine. I am sorry. You have a lot of socks." },
    ],
    options: [
      option(
        "thanks",
        "safe",
        "composure",
        "Thank her, and leave it at that",
        "It is the job. I go through them.",
        "partner",
        [
          "You turn all of hers pink with your red shirt.",
          "She nods and goes back to her book.",
          "You fold next to each other in silence, and it is a good silence.",
          "You find her book on the machine a week later, with a note: “You looked as if you needed one.” It is a good book.",
        ],
        JUST_AN_EVENING,
      ),
      option(
        "coffee",
        "balanced",
        "charisma",
        "Offer her a coffee from the machine",
        "It is terrible. That is the point of it.",
        "partner",
        [
          "The machine takes your money and pours it on her washing.",
          "“I do not drink coffee,” she says, kindly.",
          "You drink two each, and her washing has been dry for an hour.",
          "She misses her last bus and does not seem to mind.",
        ],
        DATE_SOON,
      ),
      option(
        "sock",
        "risky",
        "charisma",
        "Tell her to keep the sock",
        "Then you have to give it back some time.",
        "partner",
        [
          "She drops it on the floor and changes machines.",
          "“I have socks,” she says.",
          "She writes her number on the label of your shirt.",
          "She has it on when she opens the door to you on Friday. It is far too big.",
        ],
        DATE_OR_MORE,
      ),
    ],
  },

  {
    id: "meet-train",
    title: "Coach fourteen",
    roles: ["partner"],
    weight: 9,
    share: MEET_SHARE,
    rest: MEET_REST,
    requires: { minAge: 18, tagsNone: ["has-partner", "dating-someone"] },
    lines: [
      {
        text: "The train has been standing in a field for two hours. The only free seat is opposite {partner}, who has a pack of cards and nobody to play with.",
      },
      {
        who: "partner",
        text: "Two hours, and nobody in here has said a word. Can you play anything?",
      },
    ],
    options: [
      option(
        "play",
        "safe",
        "composure",
        "Play until the train moves, and no more than that",
        "Deal. What are we playing for?",
        "partner",
        [
          "You are a bad loser. It turns out that she had wondered about that.",
          "The train moves after five minutes.",
          "You owe her eleven euros and have not laughed so much for months.",
          "The train arrives, and neither of you gets up. You finish the hand, shake hands like two old men in a park, and never learn her surname.",
        ],
        JUST_AN_EVENING,
      ),
      option(
        "swap",
        "balanced",
        "charisma",
        "Tell her that you want a rematch",
        "Not here. Somewhere that does not smell of brakes.",
        "partner",
        [
          "Her stop comes, and so does the person who is meeting her.",
          "“Maybe the next time we break down,” she says.",
          "She writes a place and a time on the ace of hearts.",
          "“You will lose again,” she says. She has already put it in her diary.",
        ],
        DATE_SOON,
      ),
      option(
        "walk",
        "risky",
        "charisma",
        "Suggest walking to the next town",
        "It is five kilometres. How bad can it be?",
        "partner",
        [
          "The train passes you after ten minutes. She waves from it.",
          "She looks at the rain, and then at you, and picks up her book.",
          "It is nine kilometres. You know everything about each other by the sixth.",
          "It is nine kilometres, and there is a bakery at the end that opens at five. You both still talk about that bread.",
        ],
        DATE_OR_MORE,
      ),
    ],
  },
  meeting(
    "meet-vet",
    "Number forty-one",
    "The waiting room at the vet's is full. You are looking after a neighbour's parrot. {partner} has a cat in a shopping bag, and the cat has seen the parrot.",
    "Please tell me that it does not talk. Mine is already upset enough.",
    [
      option(
        "safe",
        "safe",
        "composure",
        "Swap seats and keep the peace",
        "I will sit by the door. He says awful things.",
        "partner",
        [
          "He says one of them, very clearly, to her.",
          "Your number comes up.",
          "The cat falls asleep. You both whisper until it is your turn.",
          "She sends the vet a card for you: the cat is well, and says hello to the bird.",
        ],
        JUST_AN_EVENING,
      ),
      option(
        "balanced",
        "balanced",
        "charisma",
        "Ask what is wrong with the cat",
        "What has he got? Mine has only got a bad character.",
        "partner",
        [
          "It is serious, and it was the wrong moment for a joke.",
          "“He ate a sock,” she says, and her number comes up.",
          "He ate a sock. You talk about socks for an hour, and she writes her number on the appointment card.",
          "The parrot learns her name in one afternoon. That makes it easy to ring her.",
        ],
        WALK_SOON,
      ),
      option(
        "risky",
        "risky",
        "charisma",
        "Let the parrot do the talking",
        "Go on, say something nice to the lady.",
        "partner",
        [
          "You did not know that he knew that word.",
          "He says nothing, for the first time in his life.",
          "“Coffee,” he says. It is the only useful thing that he has ever said.",
          "“Coffee,” he says. The four of you go, and the café has never had a day like it.",
        ],
        WALK_OR_MORE,
      ),
    ],
  ),
  meeting(
    "meet-physio-course",
    "The wrong classroom",
    "You are at the college to sign a photo for the club, and you have walked into the wrong room. Twenty people are practising bandages. {partner} has nobody to practise on.",
    "You are late. Sit down. Which ankle would you like to have broken?",
    [
      option(
        "safe",
        "safe",
        "composure",
        "Sit down and keep still",
        "The left one. It has had an easy life.",
        "partner",
        [
          "It is the one that is really injured. You shout.",
          "The lesson ends, and you hop out.",
          "It is the best bandage you have ever had, and you tell her so.",
          "She passes the exam with a photo of your ankle. She sends you the mark: nineteen out of twenty.",
        ],
        JUST_AN_EVENING,
      ),
      option(
        "balanced",
        "balanced",
        "vision",
        "Correct her bandage, politely",
        "Tighter at the heel. I have had a lot of these.",
        "partner",
        [
          "“Who is the teacher here?” asks the teacher.",
          "She does it again, without a word, very tight.",
          "“How do you know all this?” she asks. She does not follow football. You tell her over lunch.",
          "She works it out halfway through lunch, and laughs so much that people turn round.",
        ],
        WALK_SOON,
      ),
      option(
        "risky",
        "risky",
        "charisma",
        "Stay for the whole course",
        "I have nothing on until four. What else can I break?",
        "partner",
        [
          "You get a neck brace, and it will not come off.",
          "The next ones are arms, and she gets another partner.",
          "By four you are a mummy, and you have a date.",
          "By four you cannot move, and she has to take you home. She drives like a madwoman.",
        ],
        WALK_OR_MORE,
      ),
    ],
  ),
  meeting(
    "meet-rain-shelter",
    "The last umbrella",
    "The market packs up in thirty seconds when the rain comes. There is one umbrella left on the stall, and {partner} has her hand on it at the same time as you.",
    "I saw it first. I will fight you for it, and I am wearing sensible shoes.",
    [
      option(
        "safe",
        "safe",
        "composure",
        "Let her have it",
        "It is yours. I am used to the rain.",
        "partner",
        [
          "She takes it, and a bus drives through a puddle.",
          "She thanks you, and she is gone.",
          "She walks you to your car. It takes four minutes, and neither of you hurries.",
          "She leaves it for you at the stall the next day, with a ribbon round it.",
        ],
        JUST_AN_EVENING,
      ),
      option(
        "balanced",
        "balanced",
        "charisma",
        "Suggest sharing it",
        "Which way are you going? Then so am I.",
        "partner",
        [
          "You are not going that way. It is obvious, and it is a long way.",
          "The wind turns it inside out at the first corner.",
          "You go the wrong way, twice, on purpose. She notices the second time.",
          "It has long stopped raining. Neither of you has put the umbrella down.",
        ],
        WALK_SOON,
      ),
      option(
        "risky",
        "risky",
        "pace",
        "Race her to the café on the corner",
        "The first one there gets it. Ready?",
        "partner",
        [
          "You slip on a cabbage leaf.",
          "You win, and find out that nobody likes a man who wins.",
          "She wins. She started early, and you do not care.",
          "It is a dead heat, straight through a crate of oranges. You pay for the oranges, and she pays for dinner.",
        ],
        WALK_OR_MORE,
      ),
    ],
  ),
  meeting(
    "meet-piano",
    "The neighbour upstairs",
    "For three weeks somebody above you has been playing the same eight bars on the piano, always with the same mistake. This evening you go upstairs. {partner} opens the door, and she knows exactly why you have come.",
    "It is the fourth finger. I know. I am as tired of it as you are.",
    [
      option(
        "safe",
        "safe",
        "composure",
        "Tell her that it does not bother you",
        "I only wanted to know how it goes on.",
        "partner",
        [
          "She has heard that before, and closes the door.",
          "“So do I,” she says, and goes back to practising.",
          "She plays you the rest. It is worth three weeks.",
          "The next evening the mistake is gone. You miss it a little.",
        ],
        JUST_AN_EVENING,
      ),
      option(
        "balanced",
        "balanced",
        "vision",
        "Ask her how one practises something like that",
        "What do you do when it goes wrong a hundred times?",
        "partner",
        [
          "“I get neighbours,” she says.",
          "She has a lesson, and he is standing behind you.",
          "“I play it slowly,” she says. You talk about free kicks and fingers until midnight.",
          "You sit next to her on the stool and turn the pages. You cannot read music. She nods when it is time.",
        ],
        WALK_SOON,
      ),
      option(
        "risky",
        "risky",
        "charisma",
        "Ask to play the left hand",
        "Give me the easy half. How hard can it be?",
        "partner",
        [
          "Now the neighbours downstairs come up as well.",
          "It is harder than it looks. She shows you out kindly.",
          "You play one note, again and again, and she plays everything else. It sounds like something.",
          "You play one note for an hour. When you get it wrong, she laughs, and for the first time she gets it right.",
        ],
        WALK_OR_MORE,
      ),
    ],
  ),
  meeting(
    "meet-library",
    "Overdue",
    "There is a fine on a library book that you borrowed at school. {partner} is behind the desk. She has worked it out twice, because she did not believe it.",
    "It is eleven years late. I have never had one of these. May I take a photo of you?",
    [
      option(
        "safe",
        "safe",
        "composure",
        "Pay the fine and say sorry",
        "It was a very good book. I am a slow reader.",
        "partner",
        [
          "You have no cash, and there is a queue.",
          "She stamps it, and you are free.",
          "She waives half of it, and tells you what to read next. It is a good choice.",
          "You read what she recommends, one after the other. By the summer you have read nine.",
        ],
        JUST_AN_EVENING,
      ),
      option(
        "balanced",
        "balanced",
        "charisma",
        "Ask her what she would borrow for eleven years",
        "What is worth a fine like that?",
        "partner",
        [
          "“Is that supposed to be a line?” she asks.",
          "She has to help an old man with the printer.",
          "She takes you to the third shelf from the left, and forgets the desk for half an hour.",
          "She closes the library for the day. That is not allowed, and you go and eat something.",
        ],
        WALK_SOON,
      ),
      option(
        "risky",
        "risky",
        "charisma",
        "Admit that you never finished it",
        "I know how it starts. You will have to tell me how it ends.",
        "partner",
        [
          "She tells you the ending, in one sentence. Everybody dies.",
          "“Then you had better borrow it again,” she says, and does it.",
          "She will only tell you over dinner. It is a long book.",
          "She reads you the last chapter on the library steps, until it is too dark to see.",
        ],
        WALK_OR_MORE,
      ),
    ],
  ),
];
