import type { StoryEvent } from "../events";
import {
  bal,
  bond,
  chapter,
  injury,
  later,
  moment,
  money,
  morale,
  opening,
  paths,
  rep,
  risky,
  safe,
  tag,
  xp,
} from "./build";

/** A parent who begins to forget. It takes years, and football is what stays the longest. */
const FORGETTING: readonly StoryEvent[] = [
  opening(
    "forget-same-story",
    "The same story twice",
    ["parent", "sibling"],
    { minAge: 29, minWeek: 4, careers: 0.4 },
    [
      "{parent} rings after the match and tells you about the neighbour's fence. It is a good story. It was a good story yesterday as well.",
      [
        "sibling",
        "So it is not only me who has noticed. I was hoping that you would say it was only me.",
      ],
    ],
    [
      safe(
        "composure",
        "sibling",
        "Laugh in the same places, and go home on Monday",
        "I am coming on Monday. No, nothing is wrong. I miss the soup.",
        [
          "There is no soup. The pan is on the stove, and the stove has been on since morning.",
          "It is a normal Monday, and you look for something all day.",
          "You are there for a whole day. You see it, and you are glad that you came to see it.",
          "You are there for a whole day. In the evening {parent} says: “I know why you came.” Then you can talk about it, all of you.",
        ],
        paths([later("forget-lost", 24)], [later("forget-notebook", 20)]),
      ),
      bal(
        "vision",
        "sibling",
        "Find a doctor who has time",
        "Not a famous one. One who listens.",
        [
          "The first one looks at his watch, and {parent} does not want to go to a second.",
          "There is a waiting list, even for you.",
          "She has time. She has a name for it, and it helps that it has one.",
          "She has time. She has a name for it, and a list of things that make it slower. On the list there is singing, and walking, and football.",
        ],
        paths([later("forget-lost", 20)], [later("forget-notebook", 16), xp("composure", 25)]),
      ),
      risky(
        "charisma",
        "parent",
        "Say it",
        "You told me that yesterday. Do you know that you did?",
        [
          "It goes quiet at the other end, and then there is only the tone.",
          "“Did I? Well, it is a good story.”",
          "“Yes,” says {parent}. “I think so too. I did not want to be the first to say it.”",
          "“Yes,” says {parent}. You talk for two hours. It is the best conversation the two of you have ever had, and only one of you is sure to keep it.",
        ],
        {
          disaster: [bond("parent", -8), morale(-6), later("forget-lost", 18)],
          setback: [later("forget-lost", 24)],
          success: [bond("parent", 8), later("forget-notebook", 16)],
          triumph: [bond("parent", 14), later("forget-notebook", 12)],
        },
      ),
    ],
    4,
  ),
  chapter(
    "forget-lost",
    "On the wrong platform",
    ["parent", "sibling"],
    [
      "A stationmaster rings you, two hundred kilometres away. {parent} is sitting in his office with a scarf in the colours of a club you left years ago, waiting for the train to your match.",
      "“{parent:He} says that you are seventeen,” says the stationmaster. “I said I would ring.”",
    ],
    [
      safe(
        "composure",
        "sibling",
        "Drive there, and home by the small roads",
        "I am on my way. Is there any tea? Two sugars.",
        [
          "It is a long drive, and you spend it being angry with the wrong people.",
          "{parent} sleeps the whole way back.",
          "You drive home by the small roads. {parent:He} knows every one of them.",
          "You drive home by the small roads. {parent:He} knows every one of them, and tells you what happened at each corner. You did not know half of it.",
        ],
        paths(
          [morale(-6), tag("parent-forgets"), later("forget-song", 40)],
          [morale(4), later("forget-notebook", 12)],
        ),
      ),
      bal(
        "charisma",
        "parent",
        "Come to the telephone, and be seventeen for a moment",
        "I am here. We won. I played well. I will see you at home.",
        [
          "“Who is this?” says {parent}.",
          "“You sound tired,” says {parent}. “Do they give you enough to eat?”",
          "“I knew it,” says {parent}. “I told the man here. I told him that you would win.”",
          "“I knew it,” says {parent}. You tell {parent:him} the whole match, and you find that you still know it as well.",
        ],
        {
          disaster: [morale(-8), tag("parent-forgets"), later("forget-song", 40)],
          setback: [later("forget-notebook", 16)],
          success: [morale(6), bond("parent", 6), later("forget-notebook", 12)],
          triumph: [morale(10), bond("parent", 10), later("forget-notebook", 10)],
        },
      ),
      risky(
        "vision",
        "sibling",
        "Arrange the journey to the match after all",
        "Put {parent:him} on the train. I will find somebody at every station.",
        [
          "Somebody is late at the third station. It is the longest hour of your life.",
          "{parent:He} arrives when everybody has gone.",
          "{parent:He} is there for the second half, in the wrong scarf, and shouts at the right moments.",
          "Four stationmasters and a ticket inspector pass {parent:him} along. {parent:He} is there for the second half, in the wrong scarf, and your supporters give {parent:him} the right one.",
        ],
        {
          disaster: [morale(-10), tag("parent-forgets"), later("forget-song", 36)],
          setback: [morale(-3), tag("parent-forgets"), later("forget-song", 40)],
          success: [morale(9), later("forget-notebook", 14)],
          triumph: [morale(13), rep(3), later("forget-notebook", 12)],
        },
      ),
    ],
    { same: ["parent"] },
  ),
  chapter(
    "forget-notebook",
    "Everything I still know",
    ["parent", "sibling"],
    [
      "{parent} has bought a notebook and is writing things down, for later. On the first page there are names. On the second there is the way to the shop. From the third page on it is only your matches.",
      [
        "parent",
        "What was that one in the rain? You had mud up to here. Was that you, or was it me?",
      ],
    ],
    [
      safe(
        "composure",
        "parent",
        "Fill in what is missing, together",
        "It was me. You lost your hat. We never found it.",
        [
          "You remember it differently, and that hurts more than a gap would.",
          "You get as far as your second season, and then it is time for the news.",
          "Every Sunday you do one match, by telephone. Some weeks {parent} knows more than you do.",
          "Every Sunday you do one match, by telephone. When the notebook is full you buy another, and neither of you says what for.",
        ],
        paths(
          [tag("parent-forgets"), later("forget-song", 44)],
          [bond("parent", 8), morale(5), tag("parent-forgets"), later("forget-song", 48)],
        ),
      ),
      bal(
        "vision",
        "sibling",
        "Record all of it, voice and all",
        "Just talk. The little light means that it is listening.",
        [
          "The little light meant that the battery was empty.",
          "{parent:He} talks to the little light, very politely, about the weather.",
          "Nine hours. You keep it in three places.",
          "Nine hours. You listen to it before matches. Nobody knows what you have in your ears.",
        ],
        paths(
          [tag("parent-forgets"), later("forget-song", 44)],
          [morale(6), xp("composure", 30), tag("parent-forgets"), later("forget-song", 48)],
        ),
      ),
      risky(
        "charisma",
        "parent",
        "Ask what to do when it is worse",
        "Tell me now. Then I will know, and you do not have to.",
        [
          "“Then you can go,” says {parent}, and shuts the notebook.",
          "“Play,” says {parent}. “What else?”",
          "{parent:He} tells you, and you write it on the last page. It is one sentence.",
          "{parent:He} tells you, and you write it on the last page. It is one sentence. You will keep to it.",
        ],
        {
          disaster: [
            morale(-7),
            bond("parent", -4),
            tag("parent-forgets"),
            later("forget-song", 40),
          ],
          setback: [tag("parent-forgets"), later("forget-song", 44)],
          success: [
            morale(5),
            xp("composure", 35),
            tag("parent-forgets"),
            later("forget-song", 48),
          ],
          triumph: [
            morale(8),
            xp("composure", 55),
            tag("parent-forgets"),
            later("forget-song", 48),
          ],
        },
      ),
    ],
    { same: ["parent"] },
  ),
  chapter(
    "forget-song",
    "All four verses",
    ["parent", "sibling"],
    [
      "{parent} calls you by your grandfather's name now, and is glad every time you come. Today there is football on the television in the day room. The supporters begin to sing, and {parent} sings along. All four verses, without a mistake.",
      ["sibling", "Three weeks without a whole sentence. And now that. What do we do with that?"],
    ],
    [
      safe(
        "composure",
        "parent",
        "Sit down and sing too",
        "Move over. I only know the first two.",
        [
          "You cannot. There is something in your throat.",
          "The match is over, and so is the song.",
          "You sing. The nurse turns off the light in the corridor and leaves you to it.",
          "You sing. At the end {parent} looks at you and says your name. The right one.",
        ],
        paths([morale(-4)], [morale(9), xp("composure", 30)]),
      ),
      bal(
        "vision",
        "sibling",
        "Go to the ground together once more",
        "Row F, on the aisle. With a blanket.",
        [
          "It is too loud. You go home after ten minutes.",
          "{parent:He} sleeps through your goal, and through everybody else's.",
          "{parent:He} does not know who is playing. {parent:He} knows exactly when to stand up.",
          "{parent:He} does not know who is playing. After the whistle you go up to {parent:him}, and {parent:he} says: “That number {number} was good.”",
        ],
        {
          disaster: [morale(-6)],
          success: [morale(9)],
          triumph: [morale(14), rep(2)],
        },
      ),
      risky(
        "charisma",
        "sibling",
        "Start a choir in the day room",
        "Who knows this one? Everybody. I thought so.",
        [
          "Two of them support the other lot. A cup is thrown.",
          "They sing something else, and it lasts all afternoon.",
          "Thursdays at four. Eleven people, and not one of them needs the words.",
          "Thursdays at four. The club hears of it, and so do other clubs, and soon there are thirty day rooms that sing.",
        ],
        {
          disaster: [morale(-3)],
          success: [morale(9), rep(4)],
          triumph: [morale(12), rep(9)],
        },
      ),
    ],
    { same: ["parent"] },
  ),
];

/** Forged shirts on a market stall, and the man who sews them. */
const FORGER: readonly StoryEvent[] = [
  opening(
    "fake-ten-euros",
    "Ten euros, with your name on",
    ["buddy", "agent"],
    { minAge: 23, minWeek: 5, minYearsHere: 1, careers: 0.6 },
    [
      "At the market somebody is selling your shirt for ten euros. The colour is nearly right. Your name is spelt differently on every one. There is a queue.",
      ["agent", "I have a lawyer who eats people like that for breakfast. Say the word."],
    ],
    [
      safe(
        "composure",
        "agent",
        "Leave it to the club",
        "They have people for that.",
        [
          "The people for that send you a form. It has forty pages.",
          "The people for that will look into it.",
          "The stall is gone the next week, and you wonder a little about the man.",
          "The stall is gone the next week. The club gives you one of the shirts, as evidence. It is better sewn than yours.",
        ],
        paths([later("fake-the-stall", 8)], [later("fake-the-stall", 6), morale(2)]),
      ),
      bal(
        "charisma",
        "buddy",
        "Queue up and buy one",
        "One, please. Medium. No, I am not related to him.",
        [
          "He charges you fifteen. He says that you look as if you had money.",
          "There are none left in your size.",
          "He looks at you, and at the shirt, and at you. “It suits you,” he says.",
          "He looks at you, and gives you your ten euros back. He says that his daughter will never believe it.",
        ],
        paths([later("fake-the-stall", 6)], [later("fake-the-stall", 4), morale(5)]),
      ),
      risky(
        "vision",
        "buddy",
        "Follow him home",
        "You drive. Not so close. This is not a film.",
        [
          "It is not his home. It is a police station. He is reporting the two of you.",
          "You lose him at the first roundabout.",
          "A garage, one light, and one sewing machine. He does all of it himself, at night.",
          "A garage, one light, and one sewing machine. He opens the door before you can knock. “There is coffee,” he says. “I have been waiting for somebody.”",
        ],
        {
          disaster: [rep(-3), later("fake-the-stall", 6)],
          setback: [later("fake-the-stall", 8)],
          success: [later("fake-the-stall", 3)],
          triumph: [morale(5), later("fake-the-stall", 2)],
        },
      ),
    ],
    4,
  ),
  chapter(
    "fake-the-stall",
    "The man with the sewing machine",
    ["agent", "buddy"],
    [
      "He used to sew the real ones. Twenty-six years, in the factory at the end of the line, until they moved it somewhere cheaper. He kept the machine. Now the club wants him in court.",
      [
        "agent",
        "He is a thief with a sad story. They all have a sad story. It is a very good one, though.",
      ],
    ],
    [
      safe(
        "composure",
        "agent",
        "Ask the club to let it go with a warning",
        "He stops, and you stop. Everybody goes home.",
        [
          "They do not stop. You see his picture in the paper, holding a folder over his face.",
          "They think about it for months.",
          "They stop. He writes to you. The letter has been sewn.",
          "They stop. He writes to you. The letter has been sewn, and the club has it framed in the shop without asking who it is from.",
        ],
        paths([morale(-4), later("fake-label", 30)], [morale(4), later("fake-label", 26)]),
      ),
      bal(
        "charisma",
        "buddy",
        "Take him along to the director",
        "Feel that seam. No, with your fingers. Now feel ours.",
        [
          "The director calls security, and they both have to leave by the back stairs.",
          "The director feels the seam, and says that there are procedures.",
          "The director feels the seam for a long time.",
          "The director feels the seam, takes off his own jacket and asks if that can be saved.",
        ],
        {
          disaster: [rep(-3), later("fake-label", 34)],
          setback: [later("fake-label", 30)],
          success: [rep(2), later("fake-label", 24)],
          triumph: [rep(4), morale(5), later("fake-label", 20)],
        },
      ),
      risky(
        "vision",
        "buddy",
        "Put your own money into a workshop",
        "What does a second machine cost? And a third?",
        [
          "He takes the money and the third machine, and is never seen again. The second was yours to begin with.",
          "It costs more than you were told. Things with a roof always do.",
          "Four people who were in the factory with him come back. It smells of oil and coffee.",
          "Nine people who were in the factory with him come back. In the window it says: “Spelt correctly.”",
        ],
        {
          disaster: [money(-10), morale(-6), later("fake-label", 40)],
          setback: [money(-8), later("fake-label", 30)],
          success: [money(-5), morale(6), later("fake-label", 24)],
          triumph: [money(-4), morale(9), rep(4), later("fake-label", 20)],
        },
      ),
    ],
    { atClub: true },
  ),
  chapter(
    "fake-label",
    "Made at the end of the line",
    ["agent", "buddy"],
    [
      "The man with the sewing machine is sitting in your kitchen with a cardboard box. In it there is one shirt, in the colours the club wore the year it was founded. No name on it, and no price. He has done it from a photograph.",
      ["buddy", "That is not a shirt. That is what a shirt wants to be when it grows up."],
    ],
    [
      safe(
        "composure",
        "buddy",
        "Say that you would like to buy it",
        "How much? And do not say ten euros.",
        [
          "“It is not for sale,” he says, and you have spoiled something.",
          "“Ten euros,” he says.",
          "“It is not for sale,” he says. “It is for you.”",
          "“It is not for sale,” he says. “It is for you.” Inside the collar, very small, he has put his name next to yours.",
        ],
        paths([morale(-2)], [morale(7)]),
      ),
      bal(
        "vision",
        "agent",
        "Have the team wear it, for one match",
        "The anniversary. Eleven of these. Can he do eleven?",
        [
          "He can do nine. Two of you look like substitutes for a circus.",
          "He can, but the league has a rule about collars.",
          "He can. It rains, and they look better by the minute.",
          "He can do three thousand as well, with help. They are gone in a morning, and people cry in the queue.",
        ],
        {
          disaster: [morale(-3), rep(-1)],
          success: [morale(6), rep(4)],
          triumph: [morale(9), rep(7), money(4)],
        },
      ),
      risky(
        "charisma",
        "agent",
        "Tell his story to somebody with a camera",
        "Twenty-six years. Ask him about the last day.",
        [
          "They call him the king of the forgers. He does not go to the market any more.",
          "It is on at half past midnight, after the weather.",
          "It is on in the evening. The next day there is a queue at the garage, with buttons.",
          "It is on in the evening. The firm that moved the factory rings him up. He lets it ring.",
        ],
        {
          disaster: [morale(-6), rep(-3)],
          success: [rep(5), morale(4)],
          triumph: [rep(8), morale(8)],
        },
      ),
    ],
  ),
];

/** A knock on the head, which nobody can see. */
const HEAD: readonly StoryEvent[] = [
  opening(
    "head-light",
    "The light is too loud",
    ["coach", "captain"],
    { minAge: 22, fit: true, minWeek: 6, maxWeek: 30, match: true, careers: 0.5 },
    [
      "It was only a header in training, his head and yours. You got up, you said “fine”. Now the light in the corridor is too loud, and you have asked what day it is twice.",
      [
        "coach",
        "Tell me that you are all right. I need you on Saturday, and I need it to be true.",
      ],
    ],
    [
      safe(
        "composure",
        "coach",
        "Say that you are not all right",
        "No. I am not fine. I do not know what I had for lunch.",
        [
          "It was soup. You are out for three weeks, and it takes all three.",
          "He says a word that is not meant for you, and writes somebody else's name down.",
          "“Thank you,” he says. “The last one lied to me.” You are out for two weeks.",
          "“Thank you,” he says, and drives you to the hospital himself, with the radio off.",
        ],
        {
          disaster: [injury(3), later("head-dark-room", 1)],
          setback: [injury(2), later("head-dark-room", 1)],
          success: [injury(2), bond("coach", 6), later("head-dark-room", 1)],
          triumph: [injury(1), bond("coach", 10), later("head-helps", 24)],
        },
      ),
      bal(
        "vision",
        "captain",
        "Ask the captain to look at you",
        "Look at my eyes. What do you see?",
        [
          "He sees two of them, he says, and does not know how many he should.",
          "He sees somebody who wants to play. He has seen it before.",
          "He takes the keys out of your hand and rings the doctor.",
          "He takes the keys out of your hand and rings the doctor. He sits with you until it is dark, because dark is what you need.",
        ],
        {
          disaster: [injury(4), later("head-dark-room", 1)],
          setback: [injury(3), later("head-dark-room", 1)],
          success: [injury(2), bond("captain", 5), later("head-dark-room", 1)],
          triumph: [injury(1), bond("captain", 9), later("head-helps", 24)],
        },
      ),
      risky(
        "charisma",
        "coach",
        "Say that you are fine",
        "It is Thursday. See? I am fine.",
        [
          "It is Tuesday. On Saturday you fall over without anybody near you, and the whole ground goes quiet.",
          "He believes you. You train on Friday, and on Saturday you are in bed with the curtains shut.",
          "It is Thursday, in fact. It goes away by itself. You were lucky, and the doctor tells you so, for half an hour.",
          "It is Thursday, in fact, and it goes away by itself. You lie awake and think about what it would have cost.",
        ],
        {
          disaster: [injury(8), morale(-10), later("head-dark-room", 2)],
          setback: [injury(5), morale(-5), later("head-dark-room", 1)],
          success: [later("head-helps", 26)],
          triumph: [xp("composure", 25), later("head-helps", 26)],
        },
      ),
    ],
    3,
  ),
  chapter(
    "head-dark-room",
    "Curtains",
    ["friend", "sibling"],
    [
      "No television, no telephone, no reading, no running. The doctor has written it all down, and you are not allowed to read it. You lie in the dark and listen to the neighbours' washing machine. It has a very clear idea of the game.",
      ["friend", "I am whispering. Is this too loud? Everybody says hello. They said it louder."],
    ],
    [
      safe(
        "composure",
        "sibling",
        "Do exactly what it says on the paper",
        "Read it to me again. Slowly.",
        [
          "You do it for a week, and then you look at one goal. Only one.",
          "It is boring. The doctor says that boring is the medicine.",
          "One morning the light is only light.",
          "One morning the light is only light. The doctor would like to show you to all her other patients.",
        ],
        paths([injury(2), later("head-helps", 26)], [morale(5), later("head-helps", 24)]),
      ),
      bal(
        "vision",
        "friend",
        "Have somebody tell you the matches",
        "Start at the kick-off. Who has the ball?",
        [
          "He leaves out the end, and you can hear why.",
          "He is a good left back, and a very poor storyteller.",
          "You see it all behind your eyes, slower than it was, and there is more room in it than you ever noticed.",
          "You see it all behind your eyes, and there is more room in it than you ever noticed. When you come back it is still there.",
        ],
        {
          disaster: [morale(-3), later("head-helps", 26)],
          setback: [later("head-helps", 26)],
          success: [xp("vision", 30), later("head-helps", 24)],
          triumph: [xp("vision", 55), later("head-helps", 24)],
        },
      ),
      risky(
        "strength",
        "friend",
        "Try a run, very early, very slowly",
        "Just to the bakery. It is downhill.",
        [
          "It is uphill on the way back. You have to begin again from the beginning.",
          "You get as far as the corner and hold on to a bin.",
          "To the bakery and back. You eat the evidence.",
          "To the bakery and back, and nothing hurts. The doctor finds out, and is angry for exactly as long as she has to be.",
        ],
        {
          disaster: [injury(5), morale(-7), later("head-helps", 28)],
          setback: [injury(2), later("head-helps", 26)],
          success: [morale(5), later("head-helps", 24)],
          triumph: [morale(8), later("head-helps", 24)],
        },
      ),
    ],
  ),
  chapter(
    "head-helps",
    "What day is it?",
    ["captain", "coach"],
    [
      "A boy from the academy goes down in training, gets up and says “fine”. Nobody thinks anything of it. But you know that word, and you know the way he is looking at the lamps.",
      ["captain", "He said he is fine. He is up. Let us get on."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Stop the training",
        "Nobody touches the ball. Get the doctor.",
        [
          "He was fine. You are called “Doctor” for a month. You would do it again.",
          "The boy is angry with you. He wanted this so much.",
          "He was not fine. He is now.",
          "He was not fine. From then on there is a rule at the club, and it has your name.",
        ],
        {
          disaster: [morale(1)],
          success: [morale(7), rep(3)],
          triumph: [morale(10), rep(6)],
        },
      ),
      bal(
        "charisma",
        "captain",
        "Go over to him and ask him yourself",
        "What did you have for lunch? Not what you think I want to hear.",
        [
          "“Fine,” he says, and runs off, not quite straight. You go after him.",
          "He looks at you, and then for the exit.",
          "“I do not know,” he says. He holds on to your sleeve until the doctor comes.",
          "“I do not know,” he says. You go with him, and sit in the dark, and tell him who has the ball.",
        ],
        { success: [morale(8)], triumph: [morale(12), rep(3)] },
      ),
      risky(
        "vision",
        "coach",
        "Tell the whole room what happened to you",
        "I said “fine” as well. I want to tell you about the washing machine.",
        [
          "Somebody makes the noise of a washing machine. It is a very good one.",
          "They look at the floor. One of them looks at you.",
          "Nobody says anything. In the evening three of them ring you up.",
          "Nobody says anything. In the evening three of them ring you up, and one of them has had headaches since August.",
        ],
        {
          disaster: [morale(-4)],
          success: [morale(8), rep(3)],
          triumph: [morale(11), rep(6)],
        },
      ),
    ],
  ),
];

/** Scenes on their own, for whoever has been at it for a while. */
const ALONG_THE_ROAD: readonly StoryEvent[] = [
  moment(
    "road-thirty-questions",
    "Thirty questions",
    ["sibling", "friend"],
    { abroad: true, minYearsHere: 4, minAge: 24, minWeek: 4 },
    [
      "You have been here so long that you may become a citizen. There is a test with thirty questions. Number eleven asks how high the highest mountain is. Number twelve asks what one does when a neighbour is too loud.",
      [
        "sibling",
        "Would you still be one of us? I am asking for someone. The someone is all of us.",
      ],
    ],
    [
      safe(
        "composure",
        "friend",
        "Learn it all by heart",
        "Four thousand and something. Ring the bell, and be polite.",
        [
          "You ring the mountain and are polite to four thousand neighbours. You fail.",
          "You pass, with a mistake in your own address.",
          "Thirty out of thirty. The official gets up to shake your hand.",
          "Thirty out of thirty. The dressing room takes the test as well, for fun. None of them passes, and all of them were born here.",
        ],
        { disaster: [morale(-3)], success: [morale(6)], triumph: [morale(8), bond("friend", 4)] },
      ),
      bal(
        "charisma",
        "sibling",
        "Do it, and bring the family to the ceremony",
        "You stand there. No, you do not have to sing. You may.",
        [
          "They sing the wrong anthem, with all their hearts.",
          "Two of them miss the flight.",
          "They sing along, without knowing a word of it, louder than anybody.",
          "They sing along, louder than anybody. Afterwards there are two flags on the kitchen table, and food for forty.",
        ],
        {
          disaster: [morale(1)],
          success: [morale(7), bond("sibling", 6)],
          triumph: [morale(10), bond("sibling", 9), rep(2)],
        },
      ),
      risky(
        "vision",
        "sibling",
        "Say no, and say why in the local paper",
        "I live here. I know where I am from. I can do both without a paper.",
        [
          "The headline is only the word “No”.",
          "People write in. Half of them are about the parking.",
          "You find the right words. A baker cuts it out and hangs it up next to the prices.",
          "You find the right words. They are read out at the next ceremony, to forty people who said yes.",
        ],
        { disaster: [rep(-5), morale(-3)], success: [rep(3)], triumph: [rep(6), morale(5)] },
      ),
    ],
  ),
  moment(
    "road-statue",
    "It is meant to be you",
    ["captain", "journalist"],
    { minAge: 30, minYearsHere: 5, minWeek: 6 },
    [
      "They pull the cloth away, and there you are, in bronze. It has your boots. It has somebody else's face. The sculptor is standing next to you, close to tears with happiness.",
      ["captain", "It is very like. Not like you. But very like."],
    ],
    [
      safe(
        "composure",
        "journalist",
        "Look at it for a long time, and say thank you",
        "I have never seen anything like it.",
        [
          "The photograph of your face looking at your face goes round the world.",
          "You are asked what you feel. Bronze, you say.",
          "The sculptor hugs you. It is worth it for that alone.",
          "The sculptor hugs you. After a year you have got used to it, and people say that you are growing to look like it.",
        ],
        { disaster: [rep(-1), morale(-2)], success: [morale(4)], triumph: [morale(7), rep(3)] },
      ),
      bal(
        "charisma",
        "captain",
        "Stand next to it and pull the same face",
        "Take it now. I cannot hold this for long.",
        [
          "Your face stays like that until the evening.",
          "Everybody has their eyes shut in the picture, apart from the statue.",
          "It is the picture of the year, and the sculptor laughs the loudest.",
          "It is the picture of the year. Every child who comes past pulls that face now, and there is a queue on Saturdays.",
        ],
        { disaster: [morale(-1)], success: [morale(6), rep(3)], triumph: [morale(8), rep(6)] },
      ),
      risky(
        "vision",
        "journalist",
        "Ask for somebody else's name on it",
        "It looks like the kit man. Has nobody noticed? Give it to the kit man.",
        [
          "The kit man is insulted.",
          "The council will discuss it, under “other business”.",
          "They change the plate. The kit man goes past it every morning, and polishes the boots.",
          "They change the plate. On the first day somebody puts a scarf round its neck, and there has been one there ever since.",
        ],
        {
          disaster: [morale(-3), rep(-2)],
          success: [morale(7), rep(3)],
          triumph: [morale(10), rep(6)],
        },
      ),
    ],
  ),
  moment(
    "road-the-drawer",
    "Two hundred shirts",
    ["sibling", "friend"],
    { minAge: 29, minWeek: 3 },
    [
      "The drawer does not shut any more. It is full of shirts that you have swapped: two hundred of them, never washed, from people you ran after for ninety minutes. Some you would know anywhere. With some you have no idea.",
      ["sibling", "It is alive. I heard it move. Open a window before you open the drawer."],
    ],
    [
      safe(
        "composure",
        "sibling",
        "Wash them, and put a label on each",
        "Who was that? Long arms. Never spoke. The left back? No, not the left back.",
        [
          "There was one red one among them. Now there are two hundred pink ones.",
          "You get as far as thirty, and there you sit, reading the collars.",
          "It takes a whole week. You had forgotten how many people you have been up against.",
          "It takes a whole week. You ring up some of them. All of them have a drawer, and in it there is yours.",
        ],
        { disaster: [morale(-3)], success: [morale(5)], triumph: [morale(8)] },
      ),
      bal(
        "charisma",
        "friend",
        "Send them back to where they came from",
        "“Dear left back. You will not remember me.”",
        [
          "Four come back as undeliverable. So do two people.",
          "The post office asks you to come through the back door from now on.",
          "Letters come from fourteen countries. One of them has a photograph of a grandson in it, wearing it.",
          "Letters come from fourteen countries. One man had sold everything he had. Yours is the only shirt of his there is.",
        ],
        {
          disaster: [morale(-1)],
          success: [morale(7), rep(2)],
          triumph: [morale(10), rep(5)],
        },
      ),
      risky(
        "vision",
        "sibling",
        "Have one blanket made out of all of them",
        "All of them. Even that one. Above all that one.",
        [
          "It weighs eleven kilos, and it still smells.",
          "It is so ugly that the dog moves out from under it.",
          "It is ugly and heavy, and you have never slept so well.",
          "It is ugly and heavy. A museum asks for it. You say that they can have it when you are cold.",
        ],
        { disaster: [morale(-2)], success: [morale(6)], triumph: [morale(8), rep(2)] },
      ),
    ],
  ),
  moment(
    "road-last-whistle",
    "His last whistle",
    ["captain", "friend"],
    { minAge: 30, minWeek: 28, match: true, fit: true },
    [
      "The referee on Saturday showed you the first card of your life. You were a boy, and you called him something. He is stopping at the end of the season. This is the last time that the two of you will be on the same pitch.",
      [
        "captain",
        "He never forgets a face. I asked him about mine once. He had it in his notebook.",
      ],
    ],
    [
      safe(
        "composure",
        "captain",
        "Shake his hand before the match",
        "I was wrong, back then. It was a yellow.",
        [
          "“It was a red,” he says. “I was being kind.”",
          "He nods. He has a match to referee.",
          "“I know,” he says. “I have been waiting for you to know.”",
          "“I know,” he says, and shows you the page. Next to your name there is one word: “Promising.”",
        ],
        { success: [morale(5)], triumph: [morale(8), xp("composure", 25)] },
      ),
      bal(
        "charisma",
        "friend",
        "Have both teams line up for him at the end",
        "Two rows. Yes, you as well. He booked you for that.",
        [
          "He blows for a foul in the second minute of added time, and half of you go straight home.",
          "One of the two rows is missing. It lost.",
          "He walks through it with the ball under his arm and does not know where to look.",
          "He walks through it with the ball under his arm. At the end of it he takes out the yellow card, looks at it, and gives it to a child.",
        ],
        { success: [morale(6), rep(4)], triumph: [morale(8), rep(7)] },
      ),
      risky(
        "vision",
        "friend",
        "Tell him the same word as back then, and grin",
        "You remember that one, do you not?",
        [
          "He remembers it. He has not lost the arm for it either. Yellow.",
          "“Pardon?” he says. His hearing is not what it was.",
          "He bites his lip, and keeps running with his back to you for a very long time.",
          "He takes out the card, writes on it, and shows it to you: “For old times' sake.” It does not go in the report.",
        ],
        { disaster: [rep(-3), morale(-2)], success: [morale(7)], triumph: [morale(10), rep(2)] },
      ),
    ],
  ),
  moment(
    "road-your-name",
    "Fifty-one centimetres, and your name",
    ["buddy", "parent2"],
    { minAge: 27, minYearsHere: 3, minWeek: 5 },
    [
      "A letter from two supporters. Their son was born on the night you scored, or on the night you should have, it is not quite clear. They have given him your name. All of it, with the surname as his second one.",
      ["parent2", "Poor child. I mean: how lovely. It took me nine months to think of that name."],
    ],
    [
      safe(
        "composure",
        "parent2",
        "Send him a shirt he can grow into",
        "Size twelve years. So he has got time.",
        [
          "It arrives in size fifty-four. So he has got a lot of time.",
          "The parcel comes back. They have moved, all three of you.",
          "Every year on his birthday you get a photograph. Every year it fits a little better.",
          "Every year on his birthday you get a photograph. One day he will write to you himself, and ask if you mind that he prefers handball.",
        ],
        { success: [morale(6)], triumph: [morale(8), rep(2)] },
      ),
      bal(
        "charisma",
        "buddy",
        "Go and see him",
        "I have come to see myself.",
        [
          "He screams. So did you, says your mother, for a year.",
          "He is asleep. You whisper hello to each other's name.",
          "He takes hold of your finger and does not let go for the whole visit.",
          "He takes hold of your finger. In the hall there is a list with the other names they thought of. You were first on it, by a long way.",
        ],
        { disaster: [morale(1)], success: [morale(8), rep(2)], triumph: [morale(11), rep(3)] },
      ),
      risky(
        "vision",
        "buddy",
        "Write him a letter for his eighteenth birthday",
        "To be opened when you are older than I was.",
        [
          "You find that you have nothing to say to him that you would have listened to.",
          "It gets too long, and then too short.",
          "Two pages. You put down what you would do again, and what you would not. It is more for you than for him.",
          "Two pages. You keep a copy, and you read it before big matches.",
        ],
        {
          disaster: [morale(-3)],
          success: [morale(5), xp("composure", 30)],
          triumph: [morale(7), xp("composure", 50)],
        },
      ),
    ],
  ),
  moment(
    "road-you-have-stopped",
    "According to this, you have stopped",
    ["journalist", "parent"],
    { minAge: 33, minWeek: 6, maxWeek: 34, fit: true },
    [
      "According to the internet you ended your career this morning. You were very dignified about it. There are tributes already. You read them on the way to training.",
      [
        "parent",
        "I had to hear it from the hairdresser. She was crying. I said: he has not even rung me.",
      ],
    ],
    [
      safe(
        "composure",
        "parent",
        "Send a picture from training",
        "Me, this morning, tired but in work.",
        [
          "They think that it is an old picture.",
          "“So brave,” somebody writes underneath.",
          "It takes until the evening, and then everybody has always known.",
          "It takes until the evening. The hairdresser sends you a voucher.",
        ],
        { success: [morale(4)], triumph: [morale(6), rep(2)] },
      ),
      bal(
        "vision",
        "journalist",
        "Read all the tributes first",
        "One moment. I am very touched. I want to see who has not written.",
        [
          "One of them says that you should have done it years ago. You know who it is.",
          "Most of them are about somebody with a similar name.",
          "People say things that you normally only get to say about the dead. You are glad to have been there.",
          "People say things that you normally do not get to hear. You write some of them down, for when it is true.",
        ],
        {
          disaster: [morale(-5)],
          success: [morale(7)],
          triumph: [morale(10), xp("composure", 25)],
        },
      ),
      risky(
        "charisma",
        "journalist",
        "Announce your comeback",
        "After a long break of four hours I feel ready again.",
        [
          "They believe that as well. You are asked about your fitness for weeks.",
          "Somebody has already registered it as a joke of his own.",
          "On Saturday the whole ground sings as if you had been away for years.",
          "On Saturday the whole ground sings as if you had been away for years. In the first minute the captain lets you have the ball, “for the occasion”.",
        ],
        {
          disaster: [morale(-3), rep(-2)],
          success: [morale(7), rep(4)],
          triumph: [morale(9), rep(7)],
        },
      ),
    ],
  ),
  moment(
    "road-takers-notebook",
    "Nineteen years of penalties",
    ["captain", "coach"],
    { minAge: 30, positions: ["GK"], minWeek: 5 },
    [
      "You have written down every penalty that was ever taken against you. Who, where, how many steps, whether he looked at you. It is an exercise book with a squirrel on it. This morning the man with the laptop asked if he could borrow it.",
      [
        "coach",
        "He wants to put it into the machine. I told him to ask nicely. He has brought gloves.",
      ],
    ],
    [
      safe(
        "composure",
        "coach",
        "Let him copy it, page by page, while you watch",
        "Do not bend the squirrel.",
        [
          "The machine says that you should always have stayed in the middle.",
          "The machine cannot read your handwriting. Neither can you.",
          "The machine finds something on page forty that you have half known for years.",
          "The machine finds something on page forty that you have half known for years. The two of you look at each other like people who have found a room in their own house.",
        ],
        {
          disaster: [morale(-3)],
          success: [xp("vision", 35)],
          triumph: [xp("vision", 55), morale(4)],
        },
      ),
      bal(
        "charisma",
        "captain",
        "Give it to the youngest goalkeeper",
        "It is not in there which way they go. It is in there what they are like.",
        [
          "He leaves it on the bus.",
          "He looks for himself in it, and is not there yet.",
          "He reads it like a novel, and asks who the man on page twelve was in love with.",
          "He reads it like a novel. When it is full, he says, he will buy one with a squirrel on it as well.",
        ],
        { disaster: [morale(-6)], success: [morale(6)], triumph: [morale(9), rep(3)] },
      ),
      risky(
        "vision",
        "captain",
        "Say that there is nothing in it",
        "It is a shopping list. Eggs, mostly.",
        [
          "He has already read the first page. “Eggs, low, to the left,” he says.",
          "He does not believe you, and starts a book about you.",
          "It gets about, and gets bigger. At the next penalty the taker looks at your bag instead of the ball.",
          "It gets about, and gets bigger. There are strikers now who send you greetings, and ask what it says about them.",
        ],
        {
          disaster: [bond("coach", -5)],
          success: [morale(5), xp("composure", 30)],
          triumph: [morale(7), xp("composure", 45), rep(3)],
        },
      ),
    ],
    8,
  ),
];

/** What takes years, and what only happens to somebody who has stayed long enough. */
export const LONG_ROAD: readonly StoryEvent[] = [
  ...FORGETTING,
  ...FORGER,
  ...HEAD,
  ...ALONG_THE_ROAD,
];
