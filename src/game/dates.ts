import type { StoryEvent } from "./events";
import { OVER } from "./meetings";
import { option } from "./preseason";

type Outcomes = Parameters<typeof option>[7];

/** It takes going well for there to be a second one. */
const DATE: Outcomes = {
  disaster: OVER,
  setback: OVER,
  success: [{ type: "partner", stage: "together" }],
  triumph: [{ type: "partner", stage: "together" }],
};

/** First evenings with somebody new. Each is told once, so a second first date is another one. */
export const DATES: readonly StoryEvent[] = [
  {
    id: "first-wardrobe",
    title: "Third floor, no lift",
    roles: ["partner"],
    weight: 0,
    followUp: true,
    lines: [
      {
        text: "You had said Saturday at seven. At five {partner} rings: her wardrobe has arrived, the men have left it in the street, and it looks like rain.",
      },
      {
        who: "partner",
        text: "I know that this is not dinner. There will be pizza. If we live.",
      },
    ],
    options: [
      option(
        "carry",
        "safe",
        "strength",
        "Take the heavy end, and go up slowly",
        "You say left, I go left. That is all I need.",
        "partner",
        [
          "It is stuck between the first floor and the second until Sunday, and so are you two.",
          "It gets there. You eat the pizza standing up, and she yawns.",
          "It takes an hour and a half. On the last landing you both sit down inside it.",
          "The pizza is cold, the door hangs crooked, and at midnight you are still on the floor, talking.",
        ],
        DATE,
      ),
      option(
        "neighbours",
        "balanced",
        "charisma",
        "Ring every bell in the building",
        "Good evening. Do you like wardrobes?",
        "partner",
        [
          "It turns out that she had fallen out with most of them.",
          "Four neighbours come, and four neighbours stay. You hardly speak to her.",
          "There are six of you on the stairs, and somebody's grandmother is in charge.",
          "By nine it is a party. She says that she has lived here for three years and never known their names.",
        ],
        DATE,
      ),
      option(
        "apart",
        "risky",
        "vision",
        "Take it apart in the street",
        "Four screws. How hard can it be?",
        "partner",
        [
          "It was not four screws. It was never a wardrobe again.",
          "You have it in pieces when the rain starts.",
          "Upstairs there is one piece left over. You both decide not to mention it.",
          "It goes back together in ten minutes. “Marry me,” she says to the wardrobe. Then she looks at you.",
        ],
        DATE,
      ),
    ],
  },
  {
    id: "first-rink",
    title: "Something you cannot do",
    roles: ["partner"],
    weight: 0,
    followUp: true,
    lines: [
      {
        text: "{partner} has chosen the ice rink. She used to skate as a child. You have not been on ice in your life, and there is a line in your contract about that sort of thing.",
      },
      {
        who: "partner",
        text: "I wanted to see you do something that you are bad at. Is that awful of me?",
      },
    ],
    options: [
      option(
        "stand",
        "safe",
        "composure",
        "Stay off the ice, and hold the hot chocolate",
        "I would love to. I am not allowed to. Go on, show me.",
        "partner",
        [
          "She skates for an hour. You drink both of them.",
          "She waves each time she comes past, and each time a little less.",
          "She does one jump, for you, and nearly lands it.",
          "She comes to the barrier after two laps and stays there. The ice is only an excuse by then.",
        ],
        DATE,
      ),
      option(
        "penguin",
        "balanced",
        "charisma",
        "Go round once with the plastic penguin for children",
        "He is called Fernando. He knows what he is doing.",
        "partner",
        [
          "A child wants the penguin back, and says so to the whole rink.",
          "It is funny for one lap. She had booked for two hours.",
          "She laughs until she has to hold on to the penguin too.",
          "Somewhere in the second lap she lets go of the penguin and takes your hand.",
        ],
        DATE,
      ),
      option(
        "skate",
        "risky",
        "pace",
        "Let go of the side",
        "How do you stop? You do not? All right.",
        "partner",
        [
          "You take three teenagers and a rubbish bin with you.",
          "You stay on your feet, and you do not say one word for an hour.",
          "You fall eleven times. She counts, and holds up her fingers.",
          "For half a lap you have it, both of you, side by side. Then you fall, both of you, side by side.",
        ],
        DATE,
      ),
    ],
  },
  {
    id: "first-kitchen",
    title: "It says a pinch",
    roles: ["partner"],
    weight: 0,
    followUp: true,
    lines: [
      {
        text: "You had said that you would cook. It is ten past eight, there is flour on the ceiling, and {partner} is in the doorway with a bottle and her eyebrows up.",
      },
      { who: "partner", text: "It smells of something. I would not like to say of what." },
    ],
    options: [
      option(
        "order",
        "safe",
        "composure",
        "Switch it all off and ring for food",
        "Plan B has always been the better plan.",
        "partner",
        [
          "It comes after an hour and ten minutes, to the wrong door.",
          "It is all right. The evening is all right too. That is the trouble with it.",
          "You eat out of the boxes, and she asks to see the pan.",
          "She keeps the menu. She says that it is for next time, and goes red.",
        ],
        DATE,
      ),
      option(
        "together",
        "balanced",
        "vision",
        "Give her an apron, and start again",
        "You read, I stir. How much is a pinch?",
        "partner",
        [
          "She takes over the kitchen, and you stand in your own way.",
          "It takes until eleven. You are both too hungry to be nice.",
          "It is edible. You are both much too proud of it.",
          "She writes on the recipe in pencil: “more salt, less talking”. You keep it.",
        ],
        DATE,
      ),
      option(
        "serve",
        "risky",
        "charisma",
        "Serve it anyway, and say that it is a speciality from home",
        "It has to look like that.",
        "partner",
        [
          "She is ill until Tuesday.",
          "She eats four forkfuls, out of kindness. You count them.",
          "She asks for the recipe with a straight face. You last about a minute.",
          "She rings your mother from the table to ask. Your mother laughs so much that all three of you have to stop.",
        ],
        DATE,
      ),
    ],
  },
];

export const FIRST_DATES: readonly string[] = [
  "first-date",
  "first-walk",
  ...DATES.map(({ id }) => id),
];
