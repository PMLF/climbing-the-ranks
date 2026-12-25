import type { StoryEvent } from "../events";
import { bal, bond, chapter, morale, paths, rep, risky, safe, xp } from "../stories/build";

/**
 * Scenes about playing for your country. They never come up in an ordinary week: the
 * breaks for national teams choose them (see camp.ts), or an earlier one leads to them.
 * "{nation}" is the player's country, "{selector}" its manager and "{skipper}" its captain.
 */

/** The first call-up. */
const FIRST_CALL = chapter(
  "nt-first-call",
  "A number you do not know",
  ["selector", "parent"],
  [
    "Your phone rings while you are still in your training kit. You nearly do not answer.",
    ["selector", "I have watched you for months. Pack a bag. You are in the {nation} squad."],
    "When you hang up, the whole dressing room is looking at you.",
  ],
  [
    safe(
      "composure",
      "selector",
      "Thank him and ask what he expects of you",
      "Thank you. What do you need from me this week?",
      [
        "Your voice cracks halfway through and he has to ask you to repeat it.",
        "“Listen and learn,” he says, and the line goes dead.",
        "“Train as you play for your club. That is why I rang.”",
        "“That,” he says, “is the right question.” He explains exactly how he sees you.",
      ],
    ),
    bal(
      "charisma",
      "parent",
      "Ring home before you tell anybody else",
      "Are you sitting down? No, sit down first.",
      [
        "They heard it on the radio a minute ago. They wanted to hear it from you.",
        "The line is terrible. You shout it three times.",
        "There is a long silence, and then a lot of noise from the kitchen.",
        "Nobody says anything for a while. You can hear someone crying and laughing at once.",
      ],
      { triumph: [morale(6)] },
    ),
    risky(
      "composure",
      "selector",
      "Tell him you are coming to play, not to watch",
      "I am not coming to carry the balls.",
      [
        "“Then stay humble or stay at home.” He means it.",
        "He lets the silence last. “We will see on Monday.”",
        "He laughs. “Good. The others were like that too.”",
        "“I hoped you would say that.” You have his attention before you arrive.",
      ],
      { triumph: [rep(3)] },
    ),
  ],
);

/** Called up again: one of these opens the break. */
const RETURNS: StoryEvent[] = [
  chapter(
    "nt-return-room",
    "The same room",
    ["skipper", "selector"],
    [
      "The same hotel, the same long table. This time you know which chair is nobody's.",
      ["skipper", "Look who is back. Sit here, there is space."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Sit down and listen",
        "Thanks. What did I miss?",
        [
          "You sit in the kit man's chair. He stands there until you notice.",
          "They talk about a match you were not part of.",
          "You laugh at the right moments and feel less like a guest.",
          "He tells you what the manager will ask for before the manager does.",
        ],
        { triumph: [xp("vision", 12)] },
      ),
      bal(
        "charisma",
        "skipper",
        "Bring something from your town for the table",
        "My mum sent this. There is enough for everyone.",
        [
          "It leaked in the bag. The smell stays in the lift for days.",
          "Two of them try it out of politeness.",
          "It is gone in ten minutes.",
          "By the second day people you have never spoken to ask if there is any left.",
        ],
        { triumph: [morale(5)] },
      ),
      risky(
        "strength",
        "selector",
        "Go straight to the gym and make a point",
        "I want to be the first one down every morning.",
        [
          "You overdo it and spend the first session on the massage table.",
          "Nobody sees you there.",
          "{selector} passes the glass door, stops and writes something down.",
          "By Wednesday half the squad is down there with you.",
        ],
        { triumph: [xp("strength", 20)] },
      ),
    ],
  ),
  chapter(
    "nt-heavy-legs",
    "Heavy legs",
    ["selector"],
    [
      "You arrive straight from a club match. The physio presses your thigh and you do not hide it in time.",
      ["selector", "Tell me the truth. How are the legs?"],
    ],
    [
      safe(
        "composure",
        "selector",
        "Tell him exactly how you feel",
        "Heavy. A day off the grass and I am ready.",
        [
          "He nods and gives your place in training to someone else.",
          "“Fine. A day.” He sounds as if it is a favour.",
          "He gives you the day and thanks you for not wasting his time.",
          "“Most of them lie to me,” he says. He remembers that you did not.",
        ],
      ),
      bal(
        "vision",
        "selector",
        "Offer to manage the week around the match",
        "Let me do less today and more on the day it matters.",
        [
          "He hears someone who wants to choose his sessions.",
          "He says the plan is the plan.",
          "The two of you work out a week that suits both.",
          "He changes the session for everyone. Your team-mates owe you one.",
        ],
        { triumph: [bond("selector", 6)] },
      ),
      risky(
        "strength",
        "selector",
        "Say you have never felt better",
        "Never better. Put me anywhere.",
        [
          "You pull up in the first sprint, and he looks at you for a long time.",
          "You get through it, half a yard late to everything.",
          "You get through it, and by the evening it is almost true.",
          "Something in your legs wakes up. You finish the session in front.",
        ],
        { triumph: [morale(5)] },
      ),
    ],
  ),
  chapter(
    "nt-same-position",
    "Two for one shirt",
    ["selector", "skipper"],
    [
      "There is one place left in the team, and the other man who wants it has been called up for six years.",
      ["selector", "I have not decided. You have two sessions to help me."],
    ],
    [
      safe(
        "technique",
        "selector",
        "Do the simple things well",
        "You will get what you always get from me.",
        [
          "The simple things go wrong too. It is that kind of day.",
          "You do nothing wrong and nothing he will remember.",
          "Every pass goes where it should. He notices that you do not need reminding.",
          "He stops the session to show the others how you just did it.",
        ],
      ),
      bal(
        "charisma",
        "skipper",
        "Ask {skipper} how to win the place",
        "You have seen him pick teams for years. What does he look at?",
        [
          "“He looks at people who ask me questions like that.”",
          "He says he has never understood it himself.",
          "“He looks at what you do after you lose the ball.” You make sure he sees it.",
          "He tells you, then plays every pass in training to your feet.",
        ],
        { triumph: [xp("vision", 15)] },
      ),
      risky(
        "pace",
        "selector",
        "Go at your rival from the first minute",
        "(You take the other colour of bib and stand right in front of him.)",
        [
          "He has seen it all before. He makes you look seventeen.",
          "It is even, and he is the one with the caps.",
          "You win more than you lose, and everyone on the touchline counts.",
          "By the end he shakes your hand and says it out loud: “He is ready.”",
        ],
        { triumph: [bond("selector", 10)] },
      ),
    ],
  ),
];

/** Before one of the later matches of a break. */
const DURING: StoryEvent[] = [
  chapter(
    "nt-song",
    "New players sing",
    ["skipper"],
    [
      "After dinner somebody taps a glass with a spoon. The tables start to drum.",
      ["skipper", "House rule. New players stand on the chair and sing."],
    ],
    [
      safe("charisma", "skipper", "Sing something everyone knows", "Fine. But you all join in.", [
        "You start too high and there is no way back down.",
        "They join in mostly to make it stop.",
        "They join in by the second line and it carries you home.",
        "They will not let you sit down until you have sung it twice.",
      ]),
      bal(
        "composure",
        "skipper",
        "Sing the song your parents sang at home",
        "This is an old one. Be kind.",
        [
          "You forget the words you have known all your life.",
          "They clap politely. Nobody knew it.",
          "The room goes quiet, and then it does not.",
          "One of the cooks comes out to sing the last verse with you.",
        ],
        { triumph: [morale(6)] },
      ),
      risky(
        "charisma",
        "skipper",
        "Do an impression of the manager instead",
        "I do not sing. But I do voices.",
        [
          "He is standing behind you.",
          "Three people laugh. The manager's assistant is not one of them.",
          "{skipper} is crying with laughter, and you are one of them now.",
          "The manager asks for an encore at breakfast, and corrects your accent.",
        ],
        { triumph: [bond("skipper", 8)] },
      ),
    ],
  ),
  chapter(
    "nt-schoolyard",
    "The gate",
    ["skipper"],
    [
      "There are two hundred children at the gate after training. One of them has your name on his back, in tape.",
      ["skipper", "Bus leaves in five. They will wait for you, though. They always do."],
    ],
    [
      safe(
        "charisma",
        "skipper",
        "Sign what you can and get on the bus",
        "Quickly, then. Pens this way.",
        [
          "You miss the boy with the shirt. You think about it all evening.",
          "You sign twenty things without looking up.",
          "You find the boy with the tape and sign that.",
          "You sign the tape, and take his photo instead of him taking yours.",
        ],
      ),
      bal(
        "composure",
        "skipper",
        "Stay until the last one has gone",
        "Go without me. I will find a way back.",
        [
          "You miss dinner and the team meeting. The fine is posted on the door.",
          "It rains. Most of them have gone by the time you get to the end.",
          "A father drives you back. He has nothing to say and says it four times.",
          "The bus waited. All of them got off to help.",
        ],
        { triumph: [rep(4)] },
      ),
      risky(
        "technique",
        "skipper",
        "Play five minutes with them on the road",
        "Two jackets for a goal. You and me against everybody.",
        [
          "You go over on the kerb. The physio does not find it funny.",
          "Security ends it after a minute.",
          "You lose four–one. There is a video, and you do not mind.",
          "A girl of nine puts it through your legs. It is the best-known goal of the week.",
        ],
        { triumph: [rep(6)] },
      ),
    ],
  ),
  chapter(
    "nt-quiet-corridor",
    "The night before",
    ["skipper", "selector"],
    [
      "You cannot sleep. There is light under one door and a chair in the corridor.",
      ["skipper", "Nobody sleeps before these. Sit down if you like."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Sit with him and talk about anything else",
        "Tell me about your kids.",
        [
          "He talks until three. You are the only one of the two who is young enough to feel it.",
          "Neither of you is good at it, but the time passes.",
          "Half an hour later you are asleep in the chair.",
          "He tells you about his own first night here. You sleep like a child.",
        ],
      ),
      bal(
        "vision",
        "skipper",
        "Go through the other team with him",
        "Their full-back. What does he hate?",
        [
          "He names so many dangers that you lie awake with all of them.",
          "You already knew most of it.",
          "He knows them all. You go to bed with two good ideas.",
          "You find something neither of you had seen, and he takes it to the manager at breakfast.",
        ],
        { triumph: [xp("vision", 20)] },
      ),
      risky(
        "charisma",
        "selector",
        "Knock on the manager's door and ask about the team",
        "I cannot sleep. Am I playing?",
        [
          "“Now I am awake too,” he says. It is not a yes.",
          "“You will know when the others know.”",
          "He puts the kettle on. He does not tell you, but you leave calmer.",
          "He turns the sheet of paper round so that you can read it.",
        ],
        { triumph: [bond("selector", 8)] },
      ),
    ],
  ),
];

/** Named in the squad for a summer tournament. */
const FINALS_CALL = chapter(
  "nt-finals-call",
  "The list",
  ["selector", "parent"],
  [
    "The squad for the summer is read out live. The whole family is squeezed onto one sofa, and nobody is allowed to speak.",
    "He reads out yours last, or so it feels.",
    ["selector", "You know why you are here. So do they."],
  ],
  [
    safe("composure", "parent", "Sit there and take it in", "Did he say it? He said it.", [
      "Your phone rings a hundred times and you miss the moment itself.",
      "Someone has to turn off the television for you.",
      "Nobody moves. Then everybody does.",
      "You will remember this sofa longer than most of the matches.",
    ]),
    bal(
      "charisma",
      "selector",
      "Ring one of those who were left out",
      "I am sorry. It should have been both of us.",
      [
        "He does not pick up, and then he does, and that is worse.",
        "It is a short call.",
        "He wishes you luck and nearly means it.",
        "“Win it for me, then.” You carry that with you.",
      ],
      { triumph: [morale(6)] },
    ),
    risky(
      "composure",
      "selector",
      "Say on camera that you are going there to win it",
      "We are not going to take photos.",
      [
        "The clip is played before every bad result for weeks.",
        "{selector} asks you to leave the talking to him.",
        "The country likes it. So does the dressing room.",
        "It is painted on a wall in your home town by the weekend.",
      ],
      { triumph: [rep(6)] },
    ),
  ],
);

/** Before a match that somebody has to win. */
const KNOCKOUT = chapter(
  "nt-penalty-list",
  "Five names",
  ["selector"],
  [
    "The last session before a match that somebody has to win. {selector} has a sheet of paper with five empty lines.",
    ["selector", "If it goes to penalties, who wants one?"],
  ],
  [
    safe(
      "composure",
      "selector",
      "Say you will take one if he needs you",
      "If you are short of one, write my name.",
      [
        "He writes nothing. That was not a yes, and he knows it.",
        "You are written in pencil, sixth.",
        "He writes your name on the fourth line.",
        "“Fourth,” he says. “That is the one that decides things.”",
      ],
    ),
    bal(
      "technique",
      "selector",
      "Take ten in front of everybody",
      "Count them.",
      [
        "You miss the first two and everyone finds something else to look at.",
        "Six out of ten.",
        "Eight out of ten, and the other two hit the post.",
        "Ten out of ten. The goalkeeper asks you to stop.",
      ],
      { triumph: [xp("composure", 20)] },
    ),
    risky(
      "composure",
      "selector",
      "Ask for the fifth",
      "The last one. I want the last one.",
      [
        "“Then tell me why your hands are shaking.”",
        "He gives it to someone with more caps.",
        "He looks at you, and writes it down.",
        "Nobody argues. {selector} hands you the pen and lets you write it yourself.",
      ],
      { triumph: [rep(3), morale(4)] },
    ),
  ],
);

/** The weeks after: at home again. */
const AFTER_DEBUT = chapter(
  "nt-first-cap-home",
  "The shirt",
  ["parent", "parent2"],
  [
    "You bring the shirt home, unwashed, in a plastic bag. A place on the wall has already been cleared.",
    ["parent2", "You are not to give this one away. Not to anyone."],
    ["parent", "What was it like, when they played the anthem?"],
  ],
  [
    safe(
      "composure",
      "parent",
      "Tell them all of it, from the bus to the end",
      "I will start at the beginning.",
      [
        "You are too tired and tell it badly. They want more.",
        "You leave out how frightened you were. They notice.",
        "They ask you to tell it again, more slowly.",
        "Nobody touches the food. It is the best evening in that kitchen for years.",
      ],
    ),
    bal(
      "charisma",
      "parent",
      "Say you were looking for them in the stand",
      "I did not hear it. I was looking for you two.",
      [
        "They were in the other stand. You all pretend that it does not matter.",
        "“We saw you looking,” they say. “Wrong side.”",
        "They tell you where they were sitting, and what they were shouting.",
        "“We know,” they say. “You found us.” There is a photo of that moment. Now it is on the wall.",
      ],
      { triumph: [morale(8)] },
    ),
    risky(
      "composure",
      "parent2",
      "Tell them it is only the first of many",
      "Clear the whole wall.",
      [
        "“Let us enjoy this one first,” they say, and you feel silly.",
        "They laugh. You were not joking.",
        "They measure the wall, just in case.",
        "On Sunday the whole wall has been painted, with nothing else on it.",
      ],
      { triumph: [morale(5), rep(2)] },
    ),
  ],
);

/** Left out after having been in the squad. */
const LEFT_OUT = chapter(
  "nt-left-out",
  "Not this time",
  ["selector"],
  [
    "You read the squad twice. Your name is in neither the middle nor the end. An hour later the phone rings.",
    ["selector", "I ring everyone I leave out. The door is open. What happens now is up to you."],
  ],
  [
    safe(
      "composure",
      "selector",
      "Thank him for ringing",
      "I would rather hear it from you. Thank you.",
      [
        "It comes out like ice, and he hears it.",
        "“Good,” he says, and has eleven more calls to make.",
        "He says most people do not manage that.",
        "“Remember this call,” he says. “I will.”",
      ],
    ),
    bal(
      "vision",
      "selector",
      "Ask what he needs to see",
      "What is missing? Tell me straight.",
      [
        "He tells you straight. It takes a while.",
        "“More,” he says. Of what, he does not say.",
        "He gives you two things to work on, both fair.",
        "He gives you two things to work on, and sends a video of each that night.",
      ],
      paths([morale(-3)], [xp("technique", 15), xp("composure", 15)]),
    ),
    risky(
      "composure",
      "selector",
      "Tell him he has made a mistake",
      "You are wrong about me, and I will prove it.",
      [
        "“Players who are right do not say it on the phone.”",
        "He wishes you a good week.",
        "“I hope so,” he says. He sounds as if he means it.",
        "“That is why I still ring you,” he says.",
      ],
      { triumph: [morale(8)] },
    ),
  ],
);

/** Never called up, but not far away. */
const WATCHED = chapter(
  "nt-watched",
  "A seat in the stand",
  ["agent"],
  [
    "Your agent has a photo on his phone: the main stand at your last match, and a man in a grey coat with a notebook.",
    ["agent", "He works for the national team. He did not come for the pies."],
  ],
  [
    safe(
      "composure",
      "agent",
      "Forget about it and play your game",
      "Do not tell me when he comes back.",
      [
        "You look for the grey coat all through the next warm-up.",
        "It is hard to forget something you have been told to forget.",
        "By Saturday you have put it away.",
        "You play as if nobody were watching, which is exactly what he came to see.",
      ],
      { triumph: [xp("composure", 20)] },
    ),
    bal(
      "vision",
      "agent",
      "Ask him to find out what they want to see",
      "What did he write down?",
      [
        "He asks the wrong person, and they now think you are nervous.",
        "He hears three different things from three people.",
        "He comes back with an honest answer. It is about what you do without the ball.",
        "He comes back with the page itself. Most of it is good. You learn the rest by heart.",
      ],
      { triumph: [xp("vision", 25)] },
    ),
    risky(
      "charisma",
      "agent",
      "Say in an interview that you are ready",
      "If they call, I am ready. If they do not, I am still ready.",
      [
        "It is read as arrogance in the one office that matters.",
        "Nobody prints it.",
        "It is picked up everywhere, and people start to ask the question for you.",
        "By Monday it is the first question {nation}'s manager has to answer.",
      ],
      { triumph: [rep(8)] },
    ),
  ],
);

export const NATIONAL_SCENES = {
  firstCall: FIRST_CALL,
  returns: RETURNS,
  during: DURING,
  finalsCall: FINALS_CALL,
  knockout: KNOCKOUT,
  afterDebut: AFTER_DEBUT,
  leftOut: LEFT_OUT,
  watched: WATCHED,
} as const;

export const ALL_NATIONAL_SCENES: readonly StoryEvent[] = [
  FIRST_CALL,
  ...RETURNS,
  ...DURING,
  FINALS_CALL,
  KNOCKOUT,
  AFTER_DEBUT,
  LEFT_OUT,
  WATCHED,
];
