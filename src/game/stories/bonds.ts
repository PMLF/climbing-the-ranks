import type { StoryEvent } from "../events";
import {
  bal,
  bond,
  chapter,
  later,
  morale,
  opening,
  paths,
  rep,
  risky,
  safe,
  tag,
  untag,
  xp,
} from "./build";

/** Storylines about the people a footballer owes something to. */

/** The house where a young player is lodging. */
const LODGINGS: readonly StoryEvent[] = [
  opening(
    "the-landlady",
    "A house with rules",
    ["parent", "friend"],
    { maxAge: 19, minWeek: 2, maxWeek: 16 },
    [
      "The club has found you a room with a widow who has taken in young players for thirty years. There is a list on the fridge. Shoes, dinner, lights, and at the bottom: “Do not tell me that you are fine.”",
      ["parent", "I spoke to her for an hour. I like her. I am a bit afraid of her."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Keep to the list",
        "Shoes off. Dinner at seven. Lights at eleven.",
        [
          "You keep to it, and still manage to break the only good bowl.",
          "It is like living in a museum.",
          "After a month you stop reading it, because you know it.",
          "One evening the list has gone. “You do not need it,” she says.",
        ],
        paths([later("landlady-quarrel", 12)], [later("landlady-kitchen", 14)]),
      ),
      bal(
        "charisma",
        "friend",
        "Offer to cook once a week",
        "Thursdays. I can do two things, and one of them is toast.",
        [
          "The fire brigade is very understanding.",
          "She eats all of it. It costs her something.",
          "By the winter you can do five things.",
          "She teaches you her husband's fish stew. She has not made it since he died.",
        ],
        {
          disaster: [later("landlady-quarrel", 10)],
          setback: [later("landlady-kitchen", 16)],
          success: [later("landlady-kitchen", 12)],
          triumph: [later("landlady-kitchen", 10), morale(5)],
        },
      ),
      risky(
        "charisma",
        "friend",
        "Have the others round while she is out",
        "She is at her sister's until ten. Bring crisps.",
        [
          "She is back at eight.",
          "You hoover until midnight, and she finds a crisp in the piano.",
          "She comes home, looks at all of you and says that there is soup.",
          "She sits down at the cards table and takes forty euros off the reserve goalkeeper.",
        ],
        {
          disaster: [later("landlady-quarrel", 6)],
          setback: [later("landlady-quarrel", 10)],
          success: [later("landlady-kitchen", 12)],
          triumph: [later("landlady-kitchen", 8), bond("friend", 6)],
        },
      ),
    ],
  ),
  chapter(
    "landlady-quarrel",
    "Dinner at seven",
    ["parent"],
    [
      "It is ten past nine. There is a plate on the table with another plate on top of it. Your landlady is sitting next to it in the dark, with her coat on.",
      "“I was about to go and look for you,” she says. “I have looked for boys before.”",
    ],
    [
      safe(
        "composure",
        "parent",
        "Sit down and eat it cold",
        "I am sorry. I should have rung.",
        [
          "She takes the plate away before you have finished the sentence.",
          "You eat, and she does not say anything.",
          "She takes her coat off.",
          "She tells you about the one she had to look for. He was seventeen as well. You never come home late without ringing again.",
        ],
        paths([later("landlady-letter", 90)], [later("landlady-kitchen", 10)]),
      ),
      bal(
        "charisma",
        "parent",
        "Ring home and let them talk to each other",
        "There is someone here who wants a word with both of us.",
        [
          "They agree about everything, and all of it is about you.",
          "They talk for an hour, and you go to bed.",
          "“She is right,” says the phone. “So is she,” says your landlady.",
          "They ring each other every Sunday after that. It is not always about you.",
        ],
        {
          disaster: [later("landlady-letter", 90)],
          setback: [later("landlady-kitchen", 14)],
          success: [later("landlady-kitchen", 10)],
          triumph: [later("landlady-kitchen", 8), bond("parent", 6)],
        },
      ),
      risky(
        "charisma",
        "parent",
        "Say that you are not a child",
        "I am a professional footballer. I can come home when I like.",
        [
          "“Then live where you like,” she says. Your bag is by the door in the morning.",
          "She nods and turns the light off.",
          "“Yes,” she says. “That is what they are, the ones I worry about.” You both laugh, late.",
          "She gives you a key. “A grown man has a key,” she says. “And a grown man rings.”",
        ],
        {
          disaster: [morale(-8), later("landlady-letter", 90)],
          setback: [later("landlady-letter", 100)],
          success: [later("landlady-kitchen", 10)],
          triumph: [later("landlady-kitchen", 8), xp("composure", 30)],
        },
      ),
    ],
  ),
  chapter(
    "landlady-kitchen",
    "The wall in the kitchen",
    ["parent", "friend"],
    [
      "There are nineteen photographs on the kitchen wall, one for each boy who has lived there. Two of them made it. Your landlady is holding a hammer and an empty frame.",
      "“Do not look at me like that,” she says. “Everybody gets one. Even the ones who never wrote.”",
    ],
    [
      safe(
        "composure",
        "friend",
        "Give her a photo in your club shirt",
        "This is the first one they took of me.",
        [
          "“You look frightened,” she says. You were.",
          "She hangs it a bit crooked.",
          "She hangs it next to the window, where there is light.",
          "She puts you in the middle. “I am not saying anything,” she says. “It was the only nail.”",
        ],
        paths([later("landlady-letter", 100)], [later("landlady-letter", 100), morale(6)]),
      ),
      bal(
        "vision",
        "parent",
        "Ask her about the seventeen others",
        "Where are they now? All of them.",
        [
          "There are three she does not want to talk about.",
          "She has to get up early.",
          "One is a baker. One drives trains. One sends her a cheese every Christmas.",
          "It takes until two in the morning. You will never again think that there are only two ways for it to end.",
        ],
        {
          disaster: [later("landlady-letter", 90)],
          setback: [later("landlady-letter", 100)],
          success: [later("landlady-letter", 100), morale(6)],
          triumph: [later("landlady-letter", 95), morale(10), xp("vision", 30)],
        },
      ),
      risky(
        "charisma",
        "friend",
        "Say there should be a photo of her",
        "Nineteen boys and not one of you. Come here. Stand still.",
        [
          "She does not like photos. She goes to bed.",
          "She blinks in all of them.",
          "She takes her apron off first. It is a good one.",
          "You find the other boys, and every one of them sends you a line about her. It takes her a week to read it all.",
        ],
        {
          disaster: [later("landlady-letter", 90)],
          setback: [later("landlady-letter", 100)],
          success: [later("landlady-letter", 95), morale(8)],
          triumph: [later("landlady-letter", 90), morale(14)],
        },
      ),
    ],
  ),
  chapter(
    "landlady-letter",
    "The house is for sale",
    ["parent", "agent"],
    [
      "A letter arrives in handwriting you know from a fridge. Your old landlady is seventy-nine. She is selling the house and going to live with her sister. “You are not to worry,” she writes. “I am only telling you because of the photograph.”",
      [
        "parent",
        "She rang me. She told me that she is fine. She wrote it on that list herself, and now she says it.",
      ],
    ],
    [
      safe(
        "composure",
        "parent",
        "Drive there and help her pack",
        "Tell her that I am bringing boxes. Dinner at seven.",
        [
          "You arrive a day late. The house is empty, and there is a mark on the wall for every frame.",
          "Her sister has already done it all.",
          "You carry the piano down with two of the others. There is still a crisp in it.",
          "Eleven of the nineteen are there when you arrive. Nobody had told anybody. She counts you twice.",
        ],
        { success: [morale(9)], triumph: [morale(15)] },
      ),
      bal(
        "vision",
        "agent",
        "Ask the club to buy the house",
        "Thirty years she did their work for them. They can spend a bit.",
        [
          "The club has a policy, and the policy is no.",
          "They send her flowers.",
          "They buy it. The next boys will have the same kitchen.",
          "They buy it, put her name over the door and ask her to interview whoever comes next. She turns down four people.",
        ],
        { disaster: [morale(-4)], success: [morale(9), rep(3)], triumph: [morale(13), rep(6)] },
      ),
      risky(
        "charisma",
        "agent",
        "Buy it yourself and let her stay",
        "She is not going anywhere. How much are they asking?",
        [
          "She is furious. “I am not one of your charities,” she says.",
          "She thanks you, and goes to her sister all the same. You own a house with nineteen nails in the wall.",
          "She stays, on one condition: that she pays rent. It is not much, and she is never late.",
          "She stays. In the autumn there is a boy in your old room. He rings you once, whispering, to ask if the list is serious.",
        ],
        { disaster: [morale(-6)], success: [morale(11)], triumph: [morale(16), rep(4)] },
      ),
    ],
  ),
];

/** Your manager is ill, and does not want anybody to know. */
const LAST_SEASON: readonly StoryEvent[] = [
  opening(
    "coach-cough",
    "The pills in the drawer",
    ["coach", "captain"],
    { minAge: 21, minWeek: 5, maxWeek: 18 },
    [
      "You go to {coach}'s office to get a pen, and the drawer is full of medicine. He is standing behind you when you turn round.",
      [
        "coach",
        "You have not seen that. I am going to finish this season. After that they can do what they like with me.",
      ],
    ],
    [
      safe(
        "composure",
        "coach",
        "Promise to keep quiet",
        "I came for a pen.",
        [
          "He never quite trusts that you will. It gets in between you.",
          "He gives you the pen.",
          "He nods, and that is all, and it is a lot.",
          "“If I ever stop in the middle of a sentence,” he says, “finish it for me.”",
        ],
        {
          disaster: [bond("coach", -4), later("coach-bench", 10)],
          setback: [later("coach-bench", 10)],
          success: [bond("coach", 6), later("coach-bench", 12)],
          triumph: [bond("coach", 12), later("coach-bench", 12)],
        },
      ),
      bal(
        "charisma",
        "coach",
        "Ask him to tell one other person",
        "Not me. Somebody who can drive you to the hospital.",
        [
          "“Get out,” he says.",
          "He says that he will think about it.",
          "He tells the captain. You see it in how the captain carries his bag for him.",
          "He tells his wife. She had not known. She rings you to say thank you, and cannot get to the end of it.",
        ],
        {
          disaster: [bond("coach", -8), later("coach-bench", 8)],
          setback: [later("coach-bench", 10)],
          success: [bond("captain", 5), later("coach-bench", 12)],
          triumph: [bond("coach", 10), later("coach-bench", 14)],
        },
      ),
      risky(
        "vision",
        "captain",
        "Tell the captain yourself",
        "I should not be telling you this.",
        [
          "It is in the newspaper by Friday. He knows that it came from you.",
          "The captain wishes that you had not told him.",
          "The captain has known for a month. Now there are two of you to watch over him.",
          "The two of you make a plan. For weeks your manager wonders why somebody is always there to hold the door.",
        ],
        {
          disaster: [bond("coach", -20), tag("coach-doubts"), later("coach-bench", 6)],
          setback: [later("coach-bench", 10)],
          success: [bond("captain", 6), later("coach-bench", 12)],
          triumph: [bond("captain", 10), morale(5), later("coach-bench", 14)],
        },
      ),
    ],
  ),
  chapter(
    "coach-bench",
    "He sits down",
    ["coach", "captain"],
    [
      "In the middle of the match {coach} sits down. He never sits down. From the pitch you can see him holding on to the bench with both hands.",
      ["captain", "Do not look at him. If you look, everybody will look."],
    ],
    [
      safe(
        "composure",
        "captain",
        "Play on, and win it for him",
        "Then let us get this over with.",
        [
          "Nobody can think of anything else. It shows.",
          "You play on. You hear nothing from the bench, and that is the loudest part.",
          "At the end he is still there, and he puts up a thumb.",
          "You go over to him at the end, all eleven of you, and stand around him so that nobody can see him being helped up.",
        ],
        paths([later("coach-visit", 8)], [later("coach-visit", 10), bond("coach", 7)]),
      ),
      bal(
        "vision",
        "coach",
        "Put the ball out and call the doctor over",
        "Me. I have got cramp. Send someone on. Quickly.",
        [
          "The doctor runs to you instead of to him.",
          "He waves the doctor away.",
          "The doctor understands, and goes past you to the bench.",
          "It gives him three minutes. The hospital says later that they were the right three minutes.",
        ],
        {
          disaster: [later("coach-visit", 6)],
          setback: [later("coach-visit", 8)],
          success: [later("coach-visit", 10), bond("coach", 9)],
          triumph: [later("coach-visit", 12), bond("coach", 16), morale(6)],
        },
      ),
      risky(
        "charisma",
        "coach",
        "Run over and finish his sentence",
        "Push up on the left! He says push up on the left!",
        [
          "It was not what he wanted at all. They score from it, and he laughs until he coughs. It is written off as your idea.",
          "The fourth official sends you back.",
          "It is what he would have said. You can see it from his face.",
          "You shout, and the team moves, and it works. “I could not have put it better,” he says in the ambulance.",
        ],
        {
          disaster: [later("coach-visit", 6)],
          setback: [later("coach-visit", 8)],
          success: [later("coach-visit", 10), bond("coach", 9), xp("vision", 25)],
          triumph: [later("coach-visit", 10), bond("coach", 16), xp("vision", 45)],
        },
      ),
    ],
    { atClub: true, same: ["coach"] },
  ),
  chapter(
    "coach-visit",
    "Visiting hours",
    ["coach", "captain"],
    [
      "{coach} is in a hospital bed with a tactics board on his knees. The magnets keep falling off onto the blanket. The operation is tomorrow.",
      [
        "coach",
        "They say I will be fine. I said that to players for thirty years, so I know what it is worth.",
      ],
    ],
    [
      safe(
        "composure",
        "coach",
        "Pick up the magnets and talk football",
        "Who is this one? He is miles out of position.",
        [
          "He falls asleep in the middle, and you cannot find the way out.",
          "The nurse sends you home after ten minutes.",
          "You put a team together for Saturday. It is a good one.",
          "He is back within two months, eleven kilos lighter. He still has one of the magnets in his pocket, and it is yours.",
        ],
        {
          success: [morale(7), bond("coach", 7)],
          triumph: [morale(12), bond("coach", 12), untag("coach-doubts")],
        },
      ),
      bal(
        "charisma",
        "captain",
        "Bring the whole squad, in the car park",
        "Get him to the window. We are eleven floors down, so shout.",
        [
          "It is the wrong side of the building. A man with a broken leg enjoys it very much.",
          "It rains, and you can hardly see him.",
          "He is at the window, with one hand up.",
          "He directs you from the window with both arms for a quarter of an hour. The whole ward is watching. The operation goes well.",
        ],
        {
          success: [morale(8), bond("coach", 7)],
          triumph: [morale(13), rep(4), bond("coach", 12)],
        },
      ),
      risky(
        "vision",
        "coach",
        "Ask him what he would do differently",
        "If you had it all again. What would you leave out?",
        [
          "He turns his face to the wall. It was too early to ask.",
          "“The tracksuits,” he says.",
          "“I would have gone home for dinner more,” he says. “Football would have managed.”",
          "He tells you all of it. When he is well again, he does it. He stops at five every day, and you win more.",
        ],
        {
          disaster: [morale(-6)],
          success: [morale(7), xp("composure", 35)],
          triumph: [morale(12), xp("composure", 60), bond("coach", 10)],
        },
      ),
    ],
    { same: ["coach"] },
  ),
];

/** Someone at home who can play too. */
const OTHER_ONE: readonly StoryEvent[] = [
  opening(
    "sibling-trial",
    "Your surname on another shirt",
    ["sibling", "parent"],
    { minAge: 18, minWeek: 4, maxWeek: 30 },
    [
      "{sibling} has been offered a trial. Not at your club, and not because of you: nobody there had noticed the surname until it was on the form.",
      ["sibling", "I did not want to tell you. You would have said something helpful."],
    ],
    [
      safe(
        "composure",
        "sibling",
        "Say that you are happy, and leave it there",
        "Good. That is all. I am not going to say anything helpful.",
        [
          "“You could at least pretend to care,” is the answer.",
          "There is a silence that you both notice.",
          "“Thanks,” they say. “That was the right amount.”",
          "You drive there, park two streets away and watch through the fence. You are never found out.",
        ],
        paths([later("sibling-verdict", 8)], [later("sibling-verdict", 8), bond("sibling", 6)]),
      ),
      bal(
        "technique",
        "sibling",
        "Train together the week before",
        "Six o'clock, behind the school. Bring your own water.",
        [
          "You are a terrible teacher. It ends with a ball in the river.",
          "You both play too hard. Neither of you will say why.",
          "By Friday there is something there that was not there on Monday.",
          "You lose to them, one against one, for the first time in your life. You have not pretended.",
        ],
        {
          disaster: [bond("sibling", -6), later("sibling-verdict", 6)],
          setback: [later("sibling-verdict", 6)],
          success: [bond("sibling", 6), later("sibling-verdict", 6)],
          triumph: [bond("sibling", 10), morale(5), later("sibling-verdict", 6)],
        },
      ),
      risky(
        "charisma",
        "parent",
        "Ring somebody you know there",
        "I know their coach. One word from me cannot hurt.",
        [
          "It hurts. “I will never know now,” they say when it comes out.",
          "The coach says that he does not work like that.",
          "“We were going to take a good look anyway,” they say. “Now we will take two.”",
          "The coach never mentions your call to anybody. He writes “better than the other one” on his sheet.",
        ],
        {
          disaster: [bond("sibling", -16), later("sibling-verdict", 8)],
          setback: [later("sibling-verdict", 8)],
          success: [later("sibling-verdict", 6)],
          triumph: [later("sibling-verdict", 6), morale(4)],
        },
      ),
    ],
  ),
  chapter(
    "sibling-verdict",
    "Two lines from the academy",
    ["sibling", "parent"],
    [
      "The letter is two lines long. It says thank you, and it says no. {sibling} has put it on the fridge at home, next to a photo of you.",
      ["parent", "Eating fine. Sleeping fine. Has not gone near a ball for a month."],
    ],
    [
      safe(
        "composure",
        "sibling",
        "Take the photo of you off the fridge",
        "There. That was in the way.",
        [
          "“It is not about you,” they say. “Why is it always about you?”",
          "Your parents put it back up the next day.",
          "They look at the empty place for a while. “It was, a bit,” they say.",
          "You both end up laughing on the kitchen floor. The letter comes down as well.",
        ],
        paths([later("sibling-own-way", 60)], [later("sibling-own-way", 50), bond("sibling", 8)]),
      ),
      bal(
        "vision",
        "sibling",
        "Ask what else there is",
        "If it is not that, what is it? You are good at things.",
        [
          "“Everyone keeps asking me that,” they say, and shut the door.",
          "“I do not know,” they say.",
          "“I liked the bit where I worked out why we were losing,” they say in the end.",
          "There is a notebook under the bed, full of drawings of matches. All of them yours. All of them right.",
        ],
        {
          disaster: [bond("sibling", -5), later("sibling-own-way", 60)],
          setback: [later("sibling-own-way", 60)],
          success: [bond("sibling", 6), later("sibling-own-way", 50)],
          triumph: [bond("sibling", 10), xp("vision", 30), later("sibling-own-way", 45)],
        },
      ),
      risky(
        "charisma",
        "parent",
        "Offer to pay for another try somewhere else",
        "There are twenty other academies. I will drive.",
        [
          "“Leave it,” they say. “Leave it. Leave it.”",
          "They go, for your sake, and it is another two lines.",
          "They go once more, on their own, and come back with a clear head. That was the last one.",
          "They say no thank you, to you and to football. You have never heard anybody sound so relieved.",
        ],
        {
          disaster: [bond("sibling", -10), later("sibling-own-way", 60)],
          setback: [later("sibling-own-way", 60)],
          success: [later("sibling-own-way", 50)],
          triumph: [bond("sibling", 8), later("sibling-own-way", 45), morale(5)],
        },
      ),
    ],
  ),
  chapter(
    "sibling-own-way",
    "Somebody else's big day",
    ["sibling", "parent2"],
    [
      "{sibling} is starting a first proper job today, and it has nothing to do with you. There is a new bag in the hall and nobody at home can sit still.",
      ["parent2", "You had better not turn up in that car."],
    ],
    [
      safe(
        "composure",
        "sibling",
        "Send one message and stay away",
        "Good luck. I am not coming. This one is yours.",
        [
          "You send it to the wrong person.",
          "There is a thumb by way of an answer.",
          "“Best present you have ever given me,” comes back in the evening.",
          "In the evening your phone rings, and for an hour you do nothing but ask questions. You had not known how good that feels.",
        ],
        { success: [morale(7), bond("sibling", 6)], triumph: [morale(12), bond("sibling", 12)] },
      ),
      bal(
        "vision",
        "sibling",
        "Give them something small to take along",
        "It is only a pen. It was in my pocket when I signed.",
        [
          "It leaks, all over the new bag.",
          "“I have a pen,” they say.",
          "It goes into the inside pocket.",
          "Years later you see it on a desk, in a cup, with the others. They still know which one it is.",
        ],
        { success: [morale(7), bond("sibling", 6)], triumph: [morale(12), bond("sibling", 11)] },
      ),
      risky(
        "charisma",
        "parent2",
        "Turn up in that car",
        "I am going to embarrass somebody the way I have been embarrassed for years.",
        [
          "Half the office comes out for a photo with you. Nobody asks what the new one is called.",
          "You are told to park round the corner.",
          "They get out, bang on the roof twice and do not look back.",
          "“Who was that?” somebody asks at the door. “Just my driver,” they say. It is the best joke in the family for years.",
        ],
        {
          disaster: [bond("sibling", -9), morale(-5)],
          success: [morale(8), bond("sibling", 5)],
          triumph: [morale(14), bond("sibling", 12)],
        },
      ),
    ],
  ),
];

/** A question from an old friend that is not as innocent as it sounds. */
const TIP: readonly StoryEvent[] = [
  opening(
    "the-tip",
    "Are you playing on Saturday?",
    ["buddy", "captain"],
    { minAge: 19, minWeek: 6, maxWeek: 30, match: true, fit: true },
    [
      "{buddy} rings to ask how you are. Then how the captain's knee is. Then, as if it did not matter, who is playing on Saturday.",
      ["buddy", "Just interested. You know me. I am always interested."],
    ],
    [
      safe(
        "composure",
        "buddy",
        "Say that you cannot talk about that",
        "You will see it an hour before, like everybody else.",
        [
          "“Suit yourself,” comes the answer. There is something in the voice.",
          "There is a pause, and then the weather.",
          "“Of course,” you hear. “Forget that I asked.”",
          "Another pause, a longer one. “I owe some people money,” your friend says. “I am glad that you said no.”",
        ],
        {
          disaster: [later("tip-doorstep", 8), bond("buddy", -6)],
          setback: [later("tip-doorstep", 10)],
          success: [later("tip-doorstep", 14)],
          triumph: [later("tip-doorstep", 5), bond("buddy", 8)],
        },
      ),
      bal(
        "vision",
        "buddy",
        "Ask why your friend wants to know",
        "You have never once asked about his knee. What is this?",
        [
          "“So now I am a suspect,” your friend says, and hangs up.",
          "“No reason,” you hear. It is said too quickly.",
          "The truth comes out: there is an app, and it has got out of hand.",
          "It all comes out at once, and you are on the train there within the hour.",
        ],
        {
          disaster: [later("tip-letter", 8), bond("buddy", -8)],
          setback: [later("tip-letter", 10)],
          success: [later("tip-doorstep", 5)],
          triumph: [later("tip-doorstep", 3), bond("buddy", 9)],
        },
      ),
      risky(
        "composure",
        "captain",
        "Tell your friend about the captain's knee",
        "He is not fit. But you did not get that from me.",
        [
          "On Friday somebody bets eleven thousand euros on it.",
          "You put the phone down and feel a little sick.",
          "Nothing happens. You think about it for weeks.",
          "“Never tell me that kind of thing,” your friend says after a silence. “I mean it. You do not know what I would do with it.”",
        ],
        {
          disaster: [later("tip-letter", 4)],
          setback: [later("tip-letter", 7)],
          success: [later("tip-letter", 14)],
          triumph: [later("tip-doorstep", 6)],
        },
      ),
    ],
  ),
  chapter(
    "tip-letter",
    "Integrity unit",
    ["journalist", "captain", "buddy"],
    [
      "The envelope has the federation's stamp on it. Somebody placed a very large bet two days before your captain was ruled out, and the name on the form is {buddy}'s.",
      [
        "journalist",
        "I have got the same letter in front of me. I am not going to print it until I have heard you.",
      ],
    ],
    [
      safe(
        "composure",
        "captain",
        "Go in and tell them everything",
        "I will tell you exactly what was said, and by whom.",
        [
          "You are banned for a month. It would have been a year if you had waited.",
          "They write it all down and look at you as if you had left something out.",
          "They check your phone, and it is as you said. You get a warning.",
          "“You are the first one who has come in without being fetched,” they say. You leave by the front door.",
        ],
        {
          disaster: [rep(-7), morale(-8), later("tip-doorstep", 10)],
          setback: [rep(-3), later("tip-doorstep", 10)],
          success: [later("tip-doorstep", 8)],
          triumph: [rep(5), later("tip-doorstep", 6)],
        },
      ),
      bal(
        "charisma",
        "buddy",
        "Get your friend to come forward first",
        "It has to come from you. I will sit next to you.",
        [
          "Your friend does not come. You sit there next to an empty chair.",
          "It comes out in pieces, and you are in most of them.",
          "The two of you sit there for four hours. In the end it is over.",
          "Your friend says it all, without stopping, and keeps you out of it. It is the bravest thing you have ever seen anybody do.",
        ],
        {
          disaster: [rep(-6), bond("buddy", -14), morale(-7)],
          setback: [rep(-3), later("tip-doorstep", 8)],
          success: [later("tip-doorstep", 6), bond("buddy", 6)],
          triumph: [later("tip-doorstep", 4), bond("buddy", 13)],
        },
      ),
      risky(
        "charisma",
        "journalist",
        "Say that you know nothing",
        "I have hundreds of old school friends. Ask them.",
        [
          "They play you the call.",
          "They thank you for your time. They write that down as well.",
          "It goes away. You wait for it to come back, every single day.",
          "It goes away. A week later you go in anyway and tell them. You had not slept.",
        ],
        {
          disaster: [rep(-14), morale(-12), tag("mocked")],
          setback: [rep(-4), later("tip-doorstep", 12)],
          success: [morale(-5), later("tip-doorstep", 12)],
          triumph: [rep(3), later("tip-doorstep", 8)],
        },
      ),
    ],
  ),
  chapter(
    "tip-doorstep",
    "On the front step",
    ["buddy", "parent"],
    [
      "{buddy} is sitting on your front step with a sports bag. It is raining. The flat is gone, and so is the car, and so is most of what was in the bank.",
      ["buddy", "I had it under control. That is what I tell people. I have run out of people."],
    ],
    [
      safe(
        "composure",
        "buddy",
        "Open the door and put the kettle on",
        "Come in. You are dripping on my neighbour's mat.",
        [
          "In the morning your friend is gone, and so is your watch.",
          "Your friend sleeps for two days and does not want to talk.",
          "You drink tea until it is light. There is an appointment on Tuesday, and you are both going.",
          "It takes a year of Tuesdays. You miss one of them, for a cup final, and get told that it was a poor excuse.",
        ],
        {
          disaster: [morale(-9), bond("buddy", -10)],
          success: [morale(7), bond("buddy", 10)],
          triumph: [morale(12), bond("buddy", 18)],
        },
      ),
      bal(
        "vision",
        "buddy",
        "Take over the bank card, not the debts",
        "I will not give you money. I will do the sums with you, every Friday.",
        [
          "“You sound like my father,” your friend says, and picks up the bag.",
          "It works for a month.",
          "Every Friday there is a bit less to be frightened of.",
          "On the last Friday there is a nought at the bottom of the page. You have it framed.",
        ],
        {
          disaster: [bond("buddy", -9), morale(-5)],
          success: [morale(8), bond("buddy", 9)],
          triumph: [morale(13), bond("buddy", 16), xp("composure", 30)],
        },
      ),
      risky(
        "charisma",
        "parent",
        "Pay off all of it tonight",
        "How much? No. How much really?",
        [
          "It is back within half a year, and it is twice as much.",
          "The debts are gone. The two of you do not know how to talk to each other any more.",
          "It is a fresh start, and this time it holds.",
          "You get it back, every cent, in envelopes, over six years. You never open the last one.",
        ],
        {
          disaster: [morale(-10), bond("buddy", -12)],
          setback: [bond("buddy", -6)],
          success: [morale(8), bond("buddy", 8)],
          triumph: [morale(14), bond("buddy", 16)],
        },
      ),
    ],
  ),
];

export const BONDS: readonly StoryEvent[] = [...LODGINGS, ...LAST_SEASON, ...OTHER_ONE, ...TIP];
