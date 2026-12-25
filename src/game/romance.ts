import type { Effect, StoryEvent } from "./events";
import { option } from "./preseason";

type Outcomes = Parameters<typeof option>[7];

const OVER: Effect[] = [{ type: "partner", stage: "over" }];
const date = (inWeeks: number): Effect[] => [
  { type: "partner", stage: "dating" },
  { type: "schedule", eventId: "first-date", inWeeks },
];
/** Nothing comes of a first meeting unless both of them want it to. */
const UNLESS_LUCKY: Outcomes = {
  disaster: OVER,
  setback: OVER,
  success: OVER,
  triumph: date(2),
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

/**
 * A life outside football: meeting someone, being together, and perhaps marrying. It
 * starts from 18, and each step depends on how the ones before it went.
 */
export const ROMANCE: readonly StoryEvent[] = [
  {
    id: "meet-someone",
    title: "A seat at the end of the table",
    roles: ["partner"],
    weight: 9,
    share: 0.05,
    again: true,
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
          "As you leave, she writes her number on your hand.",
        ],
        {
          disaster: [{ type: "partner", stage: "over" }],
          setback: [{ type: "partner", stage: "over" }],
          success: [{ type: "partner", stage: "over" }],
          triumph: [
            { type: "partner", stage: "dating" },
            { type: "schedule", eventId: "first-date", inWeeks: 2 },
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
    share: 0.05,
    again: true,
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
        "Thank her and fold the rest yourself",
        "It is the job. I go through them.",
        "partner",
        [
          "You turn all of hers pink with your red shirt.",
          "She nods and goes back to her book.",
          "You fold next to each other in silence, and it is a good silence.",
          "At the door she turns round. “Same time next week?” she says.",
        ],
        UNLESS_LUCKY,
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
    share: 0.05,
    again: true,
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
        "Play until the train moves",
        "Deal. What are we playing for?",
        "partner",
        [
          "You are a bad loser. It turns out that she had wondered about that.",
          "The train moves after five minutes.",
          "You owe her eleven euros and have not laughed so much for months.",
          "The train arrives, and neither of you gets up. She finishes the hand first, and then asks for your number.",
        ],
        UNLESS_LUCKY,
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
  {
    id: "first-date",
    title: "First date",
    roles: ["partner"],
    weight: 0,
    followUp: true,
    lines: [
      { text: "Dinner with {partner}. Your phone will not stop buzzing about football." },
      { who: "partner", text: "Do you need to get that?" },
    ],
    options: [
      option(
        "phone",
        "safe",
        "composure",
        "Put the phone away and listen",
        "Not tonight.",
        "partner",
        [
          "You hide the phone and then keep looking at it.",
          "A polite evening that goes nowhere much.",
          "You hear about her whole week, and want to hear the next one.",
          "The restaurant closes around you.",
        ],
        {
          disaster: [{ type: "partner", stage: "over" }],
          success: [{ type: "partner", stage: "together" }],
          triumph: [{ type: "partner", stage: "together" }],
          setback: [{ type: "partner", stage: "over" }],
        },
      ),
      option(
        "truth",
        "balanced",
        "charisma",
        "Tell her what the life is really like",
        "It is not what people think.",
        "partner",
        [
          "It sounds like a complaint, and a long one.",
          "She listens, but it is a lot for a first night.",
          "She likes that you did not show off.",
          "She says nobody has been that honest with her.",
        ],
        {
          disaster: [{ type: "partner", stage: "over" }],
          setback: [{ type: "partner", stage: "over" }],
          success: [{ type: "partner", stage: "together" }],
          triumph: [{ type: "partner", stage: "together" }],
        },
      ),
      option(
        "impress",
        "risky",
        "charisma",
        "Take her somewhere you cannot afford",
        "Order anything.",
        "partner",
        [
          "Your card is declined.",
          "She hates it there, and says so kindly.",
          "It is silly and lovely, and she knows what it cost you.",
          "The best night either of you can remember.",
        ],
        {
          disaster: [{ type: "partner", stage: "over" }],
          setback: [{ type: "partner", stage: "over" }],
          success: [{ type: "partner", stage: "together" }],
          triumph: [{ type: "partner", stage: "together" }],
        },
      ),
    ],
  },
  {
    id: "partner-evening",
    title: "Two places at once",
    roles: ["partner", "coach"],
    weight: 7,
    requires: { tagsAll: ["has-partner"] },
    lines: [
      {
        text: "{coach} has added an evening session. It is the same night as the dinner you promised {partner}.",
      },
      { who: "partner", text: "You said you would be there." },
    ],
    options: [
      option(
        "go",
        "safe",
        "composure",
        "Keep your promise and tell the coach early",
        "I will be there.",
        "partner",
        [
          "You go, check your phone all night and please nobody.",
          "The coach is cool with you for a few days.",
          "You make the dinner, and the coach shrugs.",
          "The coach says there is more to life, and means it.",
        ],
      ),
      option(
        "both",
        "balanced",
        "strength",
        "Try to do both",
        "I will be late, not absent.",
        "partner",
        [
          "You arrive as the plates are cleared.",
          "You are late and exhausted at both.",
          "You make it for dessert, still in your tracksuit.",
          "Somehow you manage both, and she is impressed.",
        ],
      ),
      option(
        "train",
        "risky",
        "charisma",
        "Train, and ask her to understand",
        "This week it has to be football.",
        "partner",
        [
          "She is gone when you get home. So are her things.",
          "A long silence that lasts most of the week.",
          "She does not love it, but she understands.",
          "She turns up at the training ground with food for both of you.",
        ],
        { disaster: [{ type: "partner", stage: "over" }] },
      ),
    ],
  },
  {
    id: "move-in",
    again: true,
    title: "A spare key",
    roles: ["partner"],
    weight: 9,
    share: 0.05,
    requires: { minAge: 20, tagsAll: ["has-partner"], tagsNone: ["living-together"] },
    lines: [
      { text: "Half of {partner}'s things are already in your flat." },
      { who: "partner", text: "I pay rent on a room I never sleep in. Just saying." },
    ],
    options: [
      option(
        "wait",
        "safe",
        "composure",
        "Say you want to be sure first",
        "Soon. I want to get it right.",
        "partner",
        [
          "She hears that you are not sure about her.",
          "She nods and does not bring it up again.",
          "She is fine to wait a little.",
          "She says that is exactly why she trusts you.",
        ],
      ),
      option(
        "key",
        "balanced",
        "charisma",
        "Give her a key",
        "Move in. Properly.",
        "partner",
        [
          "You make it sound like a favour, and she walks out.",
          "She takes the key and says she will think.",
          "She moves in that weekend.",
          "She had already measured the windows for curtains.",
        ],
        {
          success: [{ type: "tag", tag: "living-together" }],
          triumph: [
            { type: "tag", tag: "living-together" },
            { type: "morale", amount: 5 },
          ],
        },
      ),
      option(
        "house",
        "risky",
        "charisma",
        "Surprise her with a new place",
        "Pack. I have a surprise.",
        "partner",
        [
          "You chose without asking her. It is a very bad evening.",
          "She hates the kitchen and the commute.",
          "She is stunned, and then delighted.",
          "She cries on the doorstep.",
        ],
        {
          success: [{ type: "tag", tag: "living-together" }],
          triumph: [
            { type: "tag", tag: "living-together" },
            { type: "morale", amount: 8 },
          ],
        },
      ),
    ],
  },
  {
    id: "proposal",
    again: true,
    title: "The question",
    roles: ["partner"],
    weight: 11,
    share: 0.08,
    requires: { minAge: 22, tagsAll: ["living-together"], tagsNone: ["engaged", "married"] },
    lines: [
      { text: "You have had a ring in your boot bag for a week. {partner} is making tea." },
      { who: "partner", text: "Why are you being so weird?" },
    ],
    options: [
      option(
        "quiet",
        "safe",
        "composure",
        "Ask her at home, just the two of you",
        "Sit down a second. Marry me?",
        "partner",
        [
          "You lose your nerve halfway and she thinks you are leaving.",
          "“Not yet,” she says, gently.",
          "“Yes,” she says, before you finish.",
          "“Yes,” and the tea goes cold for an hour.",
        ],
        {
          success: [{ type: "partner", stage: "engaged" }],
          triumph: [{ type: "partner", stage: "engaged" }],
        },
      ),
      option(
        "trip",
        "balanced",
        "charisma",
        "Take her somewhere special",
        "I have booked us a weekend.",
        "partner",
        [
          "It rains, you argue, and the ring stays in the bag.",
          "She asks for more time.",
          "By the sea, she says yes.",
          "Yes, and a stranger takes the photo you will keep for life.",
        ],
        {
          success: [{ type: "partner", stage: "engaged" }],
          triumph: [{ type: "partner", stage: "engaged" }],
        },
      ),
      option(
        "pitch",
        "risky",
        "charisma",
        "Ask her on the pitch after a match",
        "Come down here a minute.",
        "partner",
        [
          "She says no, in front of everyone.",
          "She says yes for the cameras and no in the car.",
          "The stand roars as she says yes.",
          "It is the most watched clip of the month.",
        ],
        {
          success: [{ type: "partner", stage: "engaged" }],
          triumph: [
            { type: "partner", stage: "engaged" },
            { type: "tag", tag: "known-face" },
          ],
          disaster: [{ type: "partner", stage: "over" }],
        },
      ),
    ],
  },
  {
    id: "wedding",
    again: true,
    title: "The wedding",
    roles: ["partner", "buddy"],
    weight: 60,
    share: 0.6,
    requires: { tagsAll: ["engaged"], tagsNone: ["married"], maxWeek: 6 },
    lines: [
      { text: "A summer date, a borrowed suit and {partner} an hour from walking in." },
      { who: "buddy", text: "I have the rings. I had the rings. I have them." },
    ],
    options: [
      option(
        "small",
        "safe",
        "composure",
        "Keep it small and calm",
        "Just the people we love.",
        "partner",
        [
          "It rains and the food is late, but you are married.",
          "A quiet, slightly awkward, perfectly legal day.",
          "A warm, small day. Exactly right.",
          "Everyone says it is the nicest wedding they have been to.",
        ],
        {
          disaster: [{ type: "partner", stage: "married" }],
          setback: [{ type: "partner", stage: "married" }],
          success: [{ type: "partner", stage: "married" }],
          triumph: [{ type: "partner", stage: "married" }],
        },
      ),
      option(
        "family",
        "balanced",
        "charisma",
        "Give both families a big day",
        "Invite everyone.",
        "partner",
        [
          "Two uncles fight, but you are married.",
          "Long speeches, tired feet, and a ring on your finger.",
          "A loud, happy day.",
          "Your two families leave as one.",
        ],
        {
          disaster: [{ type: "partner", stage: "married" }],
          setback: [{ type: "partner", stage: "married" }],
          success: [{ type: "partner", stage: "married" }],
          triumph: [
            { type: "partner", stage: "married" },
            { type: "morale", amount: 8 },
          ],
        },
      ),
      option(
        "squad",
        "risky",
        "charisma",
        "Invite the whole squad and the press",
        "Let them all come.",
        "partner",
        [
          "The photos are of the squad in the fountain. You are married, just.",
          "It is more a team night out than a wedding.",
          "A famous day that is still yours.",
          "The wedding of the year, and she loved every minute.",
        ],
        {
          disaster: [
            { type: "partner", stage: "married" },
            { type: "tag", tag: "photo-scandal" },
          ],
          setback: [{ type: "partner", stage: "married" }],
          success: [{ type: "partner", stage: "married" }],
          triumph: [
            { type: "partner", stage: "married" },
            { type: "reputation", amount: 6 },
          ],
        },
      ),
    ],
  },
];
