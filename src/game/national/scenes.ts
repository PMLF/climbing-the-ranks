import type { StoryEvent } from "../events";
import { LATER_DURING, LATER_FINALS, LATER_KNOCKOUTS, LATER_RETURNS } from "./years";
import { MORE_DURING, MORE_FINALS, MORE_KNOCKOUTS, MORE_RETURNS } from "./camps";
import { bal, bond, chapter, morale, paths, rep, risky, safe, tag, xp } from "../stories/build";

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
    "nt-return-list",
    "The players who are not here",
    ["selector", "skipper"],
    [
      "There are three new faces at dinner, and three chairs where other people used to sit. Nobody mentions them.",
      ["selector", "I made eleven phone calls yesterday. Yours was the short one."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Sit down with the new ones",
        "Is this your first time? The soup is safe. Avoid the fish.",
        [
          "You frighten them. You had meant to help.",
          "They are too nervous to talk.",
          "By dessert one of them has laughed.",
          "The next morning all three of them follow you to the bus like ducklings.",
        ],
        { triumph: [morale(6)] },
      ),
      bal(
        "charisma",
        "skipper",
        "Ring one of those who were left out",
        "I am not ringing about anything. How are you?",
        [
          "He hangs up on you.",
          "He says that he is fine, and he is not.",
          "He is glad that somebody rang.",
          "He gives you a message for the squad, and you read it out. You could hear a fork drop.",
        ],
        { triumph: [morale(7), bond("skipper", 6)] },
      ),
      risky(
        "vision",
        "selector",
        "Ask him why yours was the short one",
        "What does a short one mean?",
        [
          "“That I had nothing to explain,” he says. “Yet.”",
          "He smiles and moves on to the next table.",
          "“That I did not have to think about it,” he says.",
          "“It means that I wrote your name first,” he says, “and then I went looking for ten others.”",
        ],
        { disaster: [morale(-4)], triumph: [morale(9), bond("selector", 6)] },
      ),
    ],
  ),
  chapter(
    "nt-return-club-row",
    "A letter from your club",
    ["selector", "coach"],
    [
      "Your club has sent a letter with you: forty-five minutes a match, no more. It is typed, and it is underlined.",
      ["selector", "I have a drawer for these. Tell me what you want, not what they want."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Ask the two of them to talk to each other",
        "He is at his desk until six. This is the number.",
        [
          "They talk, loudly, and they both ring you afterwards.",
          "They agree on sixty, and neither of them is happy.",
          "They find that they both had the same youth coach. It takes an hour to get to you.",
          "They agree, and each of them tells you that it was his idea.",
        ],
        { triumph: [bond("coach", 5), bond("selector", 5)] },
      ),
      bal(
        "strength",
        "selector",
        "Say your legs are fine",
        "Put me through the tests. Then decide.",
        [
          "The tests say forty-five.",
          "The tests say that you are tired. You could have told them.",
          "The tests say that you can play.",
          "The doctor checks the machine, because nobody has numbers like that in the autumn.",
        ],
        { success: [bond("selector", 4)], triumph: [bond("selector", 8), morale(5)] },
      ),
      risky(
        "charisma",
        "selector",
        "Tear up the letter",
        "I never got a letter. Did you?",
        [
          "Your club has a copy. So does the newspaper.",
          "He tells you to pick up the pieces.",
          "He puts the pieces in his drawer.",
          "He laughs so much that he has to sit down. You play every minute, and nothing hurts.",
        ],
        { disaster: [bond("coach", -10)], triumph: [bond("selector", 10), morale(6)] },
      ),
    ],
  ),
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
    "nt-anthem",
    "The second verse",
    ["skipper", "selector"],
    [
      "The day before the match you all stand in a line and practise the anthem. Someone has noticed that you do not know the second verse.",
      ["skipper", "There is always one. It used to be me."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Learn it before bed",
        "Write it down for me. All of it.",
        [
          "You learn it, and mix up two lines in front of sixty thousand people.",
          "You fall asleep on the third line.",
          "You know it the next day, and it feels different to sing it.",
          "The man next to you had never known it either. You learn it together, in the bathroom, for the echo.",
        ],
        { triumph: [morale(7)] },
      ),
      bal(
        "vision",
        "selector",
        "Ask what the words mean",
        "Who are the brave ones in line four?",
        [
          "It turns into a lecture, and dinner goes cold.",
          "Nobody knows.",
          "One of the kitchen staff knows, and tells all of you.",
          "Your manager finds an old man who knows the whole story. He is invited to the match.",
        ],
        { triumph: [morale(8), rep(2)] },
      ),
      risky(
        "charisma",
        "skipper",
        "Sing what you know, very loudly",
        "Then I will do the first one twice.",
        [
          "The camera stops on you exactly then.",
          "You are a line ahead of the band.",
          "Loud is what they remember.",
          "The whole stadium sings the first verse again with you. The band has to catch up.",
        ],
        { disaster: [morale(-5)], triumph: [rep(5), morale(8)] },
      ),
    ],
  ),
  chapter(
    "nt-club-rivals",
    "The man who kicked you in March",
    ["skipper"],
    [
      "You share a table with a man who kicked you all over the pitch in March. He passes you the bread without looking at you.",
      ["skipper", "Here you all have the same shirt on. Sort it out before pudding."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Pass him the butter",
        "Here. Salted.",
        [
          "He is allergic. It takes some explaining.",
          "He says thank you. That is all.",
          "“It was a yellow,” he says. “It was a red,” you say. Then you both eat.",
          "He pushes his pudding over to you. In this team that is as good as a signed apology.",
        ],
        { triumph: [morale(7)] },
      ),
      bal(
        "charisma",
        "skipper",
        "Show him the scar",
        "This one is yours. I have given it your name.",
        [
          "He shows you his, and it was you.",
          "He looks at it and says that he has seen bigger.",
          "He goes red. The others want to see it as well.",
          "It ends with eleven grown men with their socks down, comparing. He wins, and he is very pleased.",
        ],
        { triumph: [morale(8), bond("skipper", 4)] },
      ),
      risky(
        "strength",
        "skipper",
        "Have it out with him in training",
        "Pair us up tomorrow. Please.",
        [
          "You both miss the match.",
          "Your captain pulls you apart after a minute.",
          "It is hard, and it is fair, and then it is over.",
          "You both go down laughing in the same puddle. On match day he goes through walls for you.",
        ],
        { disaster: [bond("skipper", -6), morale(-6)], triumph: [morale(9), xp("strength", 25)] },
      ),
    ],
  ),
  chapter(
    "nt-old-shirt",
    "A shirt from another time",
    ["selector", "skipper"],
    [
      "An old man in the hotel lobby is wearing the {nation} shirt of another time, made of wool. It has a number on the back and no name. He played once, for eleven minutes, a very long time ago.",
      ["skipper", "He comes to every camp. Nobody has ever asked him about the eleven minutes."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Sit down and ask him",
        "What do you remember?",
        [
          "He remembers everything, and it is a sad story.",
          "The bus is waiting, and he has only just got to the anthem.",
          "“The noise,” he says. “I still hear it when it rains.”",
          "He touched the ball four times, and he can draw you every one of them. You keep the drawing.",
        ],
        { success: [morale(5)], triumph: [morale(9)] },
      ),
      bal(
        "charisma",
        "selector",
        "Get him into the dressing room",
        "He has a cap. He is one of us. Let him in.",
        [
          "The rules do not allow it, and you have got his hopes up.",
          "He says he would only be in the way.",
          "He shakes hands with every one of you and does not say a word.",
          "Your manager asks him to read out the team. His voice holds until the last name.",
        ],
        {
          disaster: [morale(-4)],
          success: [morale(6)],
          triumph: [morale(12), bond("selector", 6)],
        },
      ),
      risky(
        "vision",
        "skipper",
        "Promise him your shirt from the match",
        "Wait for me tomorrow. Do not go home before I come.",
        [
          "You forget. You think of it on the plane.",
          "He has already gone when you come out.",
          "He folds it up very small and puts it inside his own.",
          "He gives you his in exchange. You say that you cannot take it. He is already walking away, in yours.",
        ],
        { disaster: [morale(-8)], success: [morale(7)], triumph: [morale(13), rep(3)] },
      ),
    ],
  ),
  chapter(
    "nt-cards",
    "The card game",
    ["skipper"],
    [
      "There is a card game in room 214 that has been going on, they say, for nineteen years. Players come and go. The score is kept on the inside of the wardrobe door, which travels with the team.",
      ["skipper", "Somebody has retired. There is a chair free. Do you know the rules?"],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Watch for one evening first",
        "I will just sit here. Go on.",
        [
          "You are told off for breathing on somebody's cards.",
          "You do not understand it at all.",
          "You work out that there is only one rule, and that they all break it.",
          "At midnight they hand you the pen. It is an honour to keep the score. It has been wrong since the beginning.",
        ],
        { triumph: [morale(7)] },
      ),
      bal(
        "vision",
        "skipper",
        "Sit down and play",
        "How hard can it be?",
        [
          "You owe three people dinner, and you do not know why.",
          "You lose slowly.",
          "You win a round, and everyone looks at you with suspicion.",
          "Your name goes up on the wardrobe door, under names you had on posters when you were a child.",
        ],
        { success: [morale(5)], triumph: [morale(10), bond("skipper", 5)] },
      ),
      risky(
        "charisma",
        "skipper",
        "Bluff all of them",
        "I am in. All of it. The watch as well.",
        [
          "It was a present, that watch.",
          "Your captain looks at you for ten seconds, and you fold.",
          "You win with nothing at all, and show them.",
          "They talk about it for the rest of the camp. On match day your captain winks at you before the free-kick: another bluff.",
        ],
        { disaster: [morale(-6)], triumph: [morale(11), bond("skipper", 7)] },
      ),
    ],
  ),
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
      paths([], [tag("nt-penalties")]),
    ),
    bal(
      "technique",
      "selector",
      "Take ten in front of everybody",
      "Count them.",
      [
        "You miss the first two and everyone finds something else to look at.",
        "Six out of ten.",
        "Eight out of ten, and the other two hit the post. He writes your name down.",
        "Ten out of ten. The goalkeeper asks you to stop.",
      ],
      { success: [tag("nt-penalties")], triumph: [xp("composure", 20), tag("nt-penalties")] },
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
      { success: [tag("nt-penalties")], triumph: [rep(3), morale(4), tag("nt-penalties")] },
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
  returns: [...RETURNS, ...MORE_RETURNS, ...LATER_RETURNS],
  during: [...DURING, ...MORE_DURING, ...LATER_DURING],
  /** In this order: one for each of the summers with a finals in it. */
  finals: [FINALS_CALL, ...MORE_FINALS, ...LATER_FINALS],
  knockouts: [KNOCKOUT, ...MORE_KNOCKOUTS, ...LATER_KNOCKOUTS],
  afterDebut: AFTER_DEBUT,
  leftOut: LEFT_OUT,
  watched: WATCHED,
} as const;

export const ALL_NATIONAL_SCENES: readonly StoryEvent[] = Object.values(NATIONAL_SCENES).flat();
