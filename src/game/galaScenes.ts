import type { StoryEvent } from "./events";
import { bal, bond, chapter, morale, rep, risky, safe } from "./stories/build";

/**
 * Scenes about being one of the best players in the world. They never come up in an ordinary
 * week: the calendar of the award chooses them (see gala.ts). The winner is named right after
 * the choice in a gala scene, so none of these may say who it is.
 */

const FIRST_GALA = chapter(
  "gala-first",
  "Thirty names",
  ["agent", "parent"],
  [
    "The invitation is printed on card so thick that it does not bend. Thirty players are on the shortlist for World Player of the Year, and one of them is you.",
    ["agent", "Half of football would pay to sit in that room. How do you want to do this?"],
    "The hall is smaller than it looks on television, and much warmer.",
  ],
  [
    safe(
      "composure",
      "parent",
      "Take your family and enjoy the evening",
      "I am bringing them. They have earned it more than I have.",
      [
        "Somebody treads on a very expensive dress before you reach your seats. You spend an hour apologising.",
        "They are put four rows behind you. You keep turning round to look.",
        "They sit up straight all night, as if someone might ask them to leave. You would not swap it for anything.",
        "A legend of the game stops to shake hands with them before he shakes yours. They will tell that story for ever.",
      ],
      { triumph: [bond("parent", 6)] },
    ),
    bal(
      "charisma",
      "agent",
      "Talk to everyone in the room",
      "Introduce me to people. All of them.",
      [
        "You call a former champion by somebody else's name, twice.",
        "Most conversations end when someone more famous walks past.",
        "By the end, three people you grew up watching know what you are called.",
        "People start coming to you. Your agent stops introducing you and just stands there, smiling.",
      ],
    ),
    risky(
      "charisma",
      "agent",
      "Tell the cameras you came to win",
      "I did not come here to clap for somebody else.",
      [
        "The clip has gone round the world before you sit down, and nobody is laughing with you.",
        "A few eyebrows go up along the row in front.",
        "It is said with a smile, and they like it.",
        "The question is suddenly not why you are here, but why nobody said it before.",
      ],
    ),
  ],
);

const NEXT_GALAS: StoryEvent[] = [
  chapter(
    "gala-suit",
    "The same card, again",
    ["agent", "journalist"],
    [
      "The invitation goes on the fridge this time, next to the shopping list. You are on the shortlist for World Player of the Year again.",
      ["journalist", "You know this room by now. Does it still mean anything?"],
      "The lights go down in ten minutes.",
    ],
    [
      safe(
        "composure",
        "journalist",
        "Say it is an honour, and mean it",
        "Of course. Ask me again when nobody sends me the card.",
        [
          "It comes out flat, and it is printed flat.",
          "They nod and move on to the next name.",
          "They write it down word for word.",
          "They put the pen away. “That is the first real answer I have had tonight.”",
        ],
      ),
      bal(
        "vision",
        "agent",
        "Say which player you would vote for",
        "If it is not me, I know exactly who I would pick.",
        [
          "You pick someone who is not on the shortlist.",
          "Two others hear about it and do not say goodnight.",
          "You explain why for five minutes. It is the best interview of the evening.",
          "The player you named crosses the hall to thank you. The photo is everywhere the next day.",
        ],
      ),
      risky(
        "charisma",
        "journalist",
        "Say this award should be yours",
        "Look at my season. Then look at the others.",
        [
          "They do look, out loud, in the next day's paper. It is not kind.",
          "“Everyone here says that,” they tell you. Nobody else did.",
          "It is a strong claim, and the numbers hold up.",
          "By the time the lights go down the whole hall has heard it, and hardly anyone disagrees.",
        ],
      ),
    ],
  ),
  chapter(
    "gala-speech",
    "Two pieces of paper",
    ["agent", "parent"],
    [
      "You are on the shortlist again. In the car to the hall, your agent hands you a sheet of paper: a speech, in case.",
      ["agent", "I wrote you something. You will not need to think."],
      ["parent", "He never could read aloud. Remember the school play?"],
    ],
    [
      safe(
        "composure",
        "agent",
        "Take the speech and learn it",
        "Give me the paper. I would rather be ready.",
        [
          "You leave it on the back seat of the car.",
          "You know it by heart, and it sounds like it.",
          "Three lines, four thank-yous. It sits in your pocket and you stop worrying.",
          "You change two words and suddenly it is yours.",
        ],
      ),
      bal(
        "vision",
        "parent",
        "Write your own on the back",
        "Does anyone have a pen?",
        [
          "The pen leaks on your shirt. It is a white shirt.",
          "You get as far as “thank you”.",
          "It is about a cold pitch and a lift home. Nobody in the car says anything for a while.",
          "You read it to them once. Your agent folds up the other speech and puts it away.",
        ],
        { triumph: [bond("parent", 6)] },
      ),
      risky(
        "charisma",
        "agent",
        "Throw the paper out of the window",
        "If I win, I will know what to say.",
        [
          "It blows back in. A photographer catches the whole thing.",
          "Your agent wrote it on the only copy of the seating plan.",
          "They laugh all the way to the red carpet, and it shows in the pictures.",
          "You walk in lighter than anyone else in the building.",
        ],
        { triumph: [morale(5)] },
      ),
    ],
  ),
  chapter(
    "gala-training",
    "A match on Saturday",
    ["coach", "agent"],
    [
      "The ceremony for World Player of the Year is in the middle of the week, a flight away. You are on the shortlist, and there is a match on Saturday.",
      ["coach", "I cannot stop you going. I can tell you who I need on Saturday."],
      ["agent", "Nobody remembers who trained that Wednesday."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Fly there and back the same night",
        "I will be at training in the morning.",
        [
          "The flight is delayed until four. You train with your eyes half shut.",
          "You see the hall, a sandwich and the airport.",
          "You are the first one on the pitch the next morning. Your manager says nothing, and you notice.",
          "You walk into the dressing room straight from the airport, and they stand up.",
        ],
        { triumph: [bond("coach", 6)] },
      ),
      bal(
        "vision",
        "coach",
        "Bring your manager along",
        "Come with me. You are part of this.",
        [
          "He spends the evening arguing with another manager about a throw-in.",
          "He looks at his watch from the first minute to the last.",
          "He wears a tie. Nobody at the club has ever seen it.",
          "On the way in he tells a camera what you were like on your first day. He has never told you.",
        ],
        { success: [bond("coach", 4)], triumph: [bond("coach", 8)] },
      ),
      risky(
        "charisma",
        "agent",
        "Watch it at home with the squad",
        "I will watch it here, with the people I play with.",
        [
          "The organisers take it badly, and so does everyone who paid for your seat.",
          "The stream freezes just as the envelope comes out.",
          "Twenty-five men, one sofa, and more noise than any hall in the world.",
          "The video from the dressing room is watched more than the ceremony.",
        ],
        { triumph: [rep(4)] },
      ),
    ],
  ),
];

/** The week after becoming the best in the world for the first time. */
const BEST = chapter(
  "world-best",
  "The best in the world",
  ["parent", "journalist"],
  [
    "The trophy is on the kitchen table, between the bread and the keys. It is heavier than it looks.",
    ["parent", "So that is it. The best in the world, and still leaving your boots in the hall."],
    ["journalist", "There is nobody above you now. What do you do with that?"],
  ],
  [
    safe(
      "composure",
      "parent",
      "Go to training as you always do",
      "Training is at ten. That has not changed.",
      [
        "You are late. Of all the days.",
        "There are cameras at the gate, and it is not a normal morning at all.",
        "The first pass you misplace gets the loudest cheer of the year.",
        "Everyone trains harder that day. You realise that they are watching how you do it.",
      ],
    ),
    bal(
      "charisma",
      "parent",
      "Take the trophy to where you started",
      "There is a pitch I want it to see.",
      [
        "The gate is locked. You take a photo through the fence.",
        "Hardly anyone knew that you were coming.",
        "Two hundred children get their hands on it. It will never be clean again.",
        "Your first coach holds it for a long time and then hands it back. “Your left foot is still lazy.”",
      ],
      { triumph: [morale(8), bond("parent", 6)] },
    ),
    risky(
      "composure",
      "journalist",
      "Say that you want to win it again",
      "Win it again. One year can be luck.",
      [
        "It sounds as if this one is not enough for you. People notice.",
        "“Enjoy the first one,” they say, and close the notebook.",
        "It is the headline, and nobody finds it arrogant.",
        "They look at you for a moment. “You really mean that.” So does everyone who reads it.",
      ],
    ),
  ],
);

/** The week after finishing in the top three without winning, once in a career. */
const SO_CLOSE = chapter(
  "world-podium",
  "So close",
  ["parent", "captain"],
  [
    "You finished in the top three in the world. All week, people have congratulated you in the voice they use at funerals.",
    ["captain", "Do you know how many have ever stood on that stage? No sulking."],
  ],
  [
    safe(
      "composure",
      "captain",
      "Agree that it was a good year",
      "You are right. I would have signed for this at sixteen.",
      [
        "You say it, and nobody at the table believes you.",
        "It is true. It still hurts a bit.",
        "Said out loud, it sounds better than it did in your head.",
        "He grins. “Good. Now pass me the salt, third best player in the world, or whatever you are.”",
      ],
    ),
    bal(
      "vision",
      "captain",
      "Ask what the winner has that you do not",
      "Tell me honestly. What is missing?",
      [
        "He tells you honestly. It takes twenty minutes.",
        "“Luck,” he says. It is not much to work with.",
        "He gives you two things to work on. You had already thought of one of them.",
        "“Nothing,” he says at last. “You just need to believe that when it is nil-nil.”",
      ],
    ),
    risky(
      "composure",
      "parent",
      "Keep the photo where you will see it every day",
      "I am putting it on the wall. The one where I am clapping.",
      [
        "You look at it every morning, and every morning it makes you angry.",
        "It falls off the wall twice.",
        "It works. You are out of the house before the alarm.",
        "It stays there all winter. You stop needing it long before you take it down.",
      ],
    ),
  ],
);

export const GALA_SCENES = {
  first: FIRST_GALA,
  next: NEXT_GALAS,
  best: BEST,
  soClose: SO_CLOSE,
} as const;

export const ALL_GALA_SCENES: readonly StoryEvent[] = [FIRST_GALA, ...NEXT_GALAS, BEST, SO_CLOSE];
