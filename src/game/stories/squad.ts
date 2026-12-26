import type { StoryEvent } from "../events";
import {
  bal,
  bond,
  chapter,
  depart,
  injury,
  later,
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

/** A team-mate is losing money faster than he earns it. */
const BETTING: StoryEvent[] = [
  opening(
    "friend-loan",
    "Until payday",
    ["friend"],
    { minWeek: 5, maxWeek: 30, minAge: 18 },
    [
      "{friend} asks to borrow money for the third time. His phone lights up with an odds app before he can turn it over.",
      ["friend", "It is just until payday. Do not make it a thing."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Lend it and say nothing",
        "Here. Pay me when you can.",
        [
          "It is gone by the evening, and he asks again with shaking hands.",
          "He avoids you, which is how you know.",
          "He takes it and promises it is the last time.",
          "He looks at the notes for a long while and does not take them.",
        ],
        {
          disaster: [money(-2), later("friend-spiral", 6)],
          setback: [money(-2), later("friend-spiral", 6)],
          success: [money(-1), later("friend-spiral", 11)],
          triumph: [later("friend-spiral", 11)],
        },
      ),
      bal(
        "charisma",
        "friend",
        "Ask him straight about the betting",
        "How much have you lost?",
        [
          "He calls you a grass before you have grassed on anybody.",
          "“It is under control.” It is not.",
          "He tells you the figure, and goes very quiet.",
          "He deletes the app in front of you and asks for help.",
        ],
        {
          disaster: [later("friend-spiral", 5)],
          setback: [later("friend-spiral", 8)],
          success: [later("friend-clinic", 4)],
          triumph: [bond("friend", 10), later("friend-clinic", 3)],
        },
      ),
      risky(
        "charisma",
        "friend",
        "Tell the captain without asking him",
        "(You find the captain alone.)",
        [
          "It is round the whole club by lunch, and your name is on how.",
          "He knows it was you.",
          "The captain handles it gently.",
          "The captain has been there himself, and takes him under his arm.",
        ],
        {
          disaster: [bond("friend", -35), depart("friend", "wants-out")],
          setback: [bond("friend", -20), later("friend-clinic", 5)],
          success: [bond("friend", -8), later("friend-clinic", 4)],
          triumph: [later("friend-clinic", 3)],
        },
      ),
    ],
    4,
  ),
  chapter(
    "friend-spiral",
    "Someone at the gate",
    ["friend"],
    [
      "Two men who have nothing to do with football are waiting at the training ground. {friend} has seen them and gone grey.",
      ["friend", "I owe them. I owe everyone. I do not know what to do."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Walk him inside to the club's welfare officer",
        "Not them. Her. Come on.",
        [
          "He pulls free and gets into their car.",
          "He goes, resentfully.",
          "He sits down and starts at the beginning.",
          "By evening the police have the men and he has a plan.",
        ],
        paths([depart("friend", "choice"), morale(-8)], [later("friend-clinic", 3)]),
      ),
      bal(
        "vision",
        "friend",
        "Sit with him and add up every debt",
        "All of it, on paper. Every one.",
        [
          "The total is beyond anyone, and seeing it breaks him.",
          "He hides the worst one.",
          "On paper it is large, but it has an end.",
          "You find half of it is illegal interest he never has to pay.",
        ],
        paths([depart("friend", "choice")], [bond("friend", 15), later("friend-clinic", 3)]),
      ),
      risky(
        "strength",
        "friend",
        "Go and deal with the men yourself",
        "Stay here. I will talk to them.",
        [
          "It ends with you on the ground and photographs everywhere.",
          "They now know where you live.",
          "They back off, for money.",
          "They recognise you, think better of it and leave.",
        ],
        {
          disaster: [injury(3), rep(-8), later("friend-clinic", 6)],
          setback: [morale(-8), later("friend-clinic", 5)],
          success: [later("friend-clinic", 4)],
          triumph: [bond("friend", 25), later("friend-clinic", 3)],
        },
      ),
    ],
    { atClub: true, same: ["friend"] },
  ),
  chapter(
    "friend-clinic",
    "Sixty days",
    ["friend"],
    [
      "{friend} has done sixty days without a bet. He has put on weight and sleeps at night.",
      [
        "friend",
        "They want me to tell the youth team what happened. I would rather run laps all day.",
      ],
    ],
    [
      safe(
        "composure",
        "friend",
        "Tell him he does not have to yet",
        "When you are ready. Not before.",
        [
          "He reads it as shame on your part, and drifts.",
          "He puts it off for good.",
          "He is relieved.",
          "A month later he does it, without telling you first.",
        ],
        paths([bond("friend", -8)], [morale(5)]),
      ),
      bal(
        "charisma",
        "friend",
        "Offer to sit beside him while he does it",
        "I will be next to you the whole time.",
        [
          "He freezes, and it sets him back.",
          "It is short and painful.",
          "He gets through it, and two lads speak to him afterwards.",
          "One boy says it stopped him that very week.",
        ],
        paths([morale(-5)], [bond("friend", 20), morale(10), rep(2)]),
      ),
      risky(
        "charisma",
        "friend",
        "Tell your own story first to break the ice",
        "I will go first. I have nearly done worse.",
        [
          "Your story is nothing like his, and it sounds like a competition.",
          "The room is confused.",
          "It gives him the opening he needs.",
          "Half the room ends up talking. The club starts holding them monthly.",
        ],
        paths([bond("friend", -10)], [bond("friend", 20), xp("charisma", 40)]),
      ),
    ],
    { atClub: true, same: ["friend"] },
  ),
];

/** Your rival has something to lose, and you find out what. */
const RIVAL: StoryEvent[] = [
  opening(
    "rival-secret",
    "Behind the equipment shed",
    ["rival"],
    { minWeek: 6, maxWeek: 28 },
    [
      "You come round the shed and find {rival} on an upturned crate, crying into his phone.",
      [
        "rival",
        "If you tell anyone about this I will kill you. They are letting me go in the summer.",
      ],
    ],
    [
      safe(
        "composure",
        "rival",
        "Walk away and forget you saw it",
        "I saw nothing.",
        [
          "He is sure you will use it, and strikes first.",
          "He watches you for weeks.",
          "You keep your word, and he notices.",
          "A month later he thanks you, gruffly.",
        ],
        paths([later("rival-war", 5)], [later("rival-thaw", 8)]),
      ),
      bal(
        "charisma",
        "rival",
        "Sit down and offer to work with him",
        "Then make them sorry. I will help.",
        [
          "He takes it as pity, which he cannot bear.",
          "“Why would you?” You have no good answer.",
          "He shifts along the crate.",
          "You talk until it is dark. You are not rivals this evening.",
        ],
        paths([later("rival-war", 6)], [bond("rival", 15), later("rival-thaw", 5)]),
      ),
      risky(
        "composure",
        "rival",
        "Let the manager know he is distracted",
        "(You mention it, as if you were worried.)",
        [
          "The manager tells him exactly who said it.",
          "He works it out.",
          "The manager drops him. You take the shirt.",
          "The shirt is yours and he never learns why.",
        ],
        {
          disaster: [bond("rival", -40), later("rival-war", 3)],
          setback: [bond("rival", -25), later("rival-war", 4)],
          success: [tag("rival-beaten"), later("rival-war", 10)],
          triumph: [tag("rival-beaten"), depart("rival", "pushed-out")],
        },
      ),
    ],
  ),
  chapter(
    "rival-thaw",
    "An unlikely partnership",
    ["rival", "coach"],
    [
      "{coach} has noticed that you two no longer fight over every ball, and wants to try you in the same side.",
      ["rival", "Do not mess this up. This is my contract on the line."],
    ],
    [
      safe(
        "composure",
        "rival",
        "Keep it simple and find him",
        "Just run. I will find you.",
        [
          "Every pass goes behind him.",
          "It does not quite work.",
          "A solid, quiet understanding.",
          "He earns a new contract and lifts you off your feet in the car park.",
        ],
        paths([morale(-4)], [bond("rival", 20), tag("rival-respect")]),
      ),
      bal(
        "vision",
        "coach",
        "Suggest movements you have practised",
        "Let us show you something.",
        [
          "The rehearsed move falls apart in front of him.",
          "He is unimpressed.",
          "It works twice, which is enough.",
          "It becomes the team's best weapon.",
        ],
        paths([], [xp("vision", 35), bond("rival", 15), tag("rival-respect")]),
      ),
      risky(
        "technique",
        "rival",
        "Give him the glory at your own expense",
        "You take the chances. I will make them.",
        [
          "You disappear from games and lose your place.",
          "He gets the headlines, you get the bench.",
          "He is kept on, and everyone knows who made it happen.",
          "He tells the whole club he owes you his career.",
        ],
        paths([tag("coach-doubts")], [bond("rival", 35), rep(4), tag("rival-respect")]),
      ),
    ],
    { atClub: true, same: ["rival"] },
  ),
  chapter(
    "rival-war",
    "It is in the paper",
    ["rival", "journalist"],
    [
      "A story appears about your private habits, mostly invented. {journalist} will not name the source and does not need to.",
      ["rival", "Shame. People will say anything, will they not?"],
    ],
    [
      safe(
        "composure",
        "rival",
        "Say nothing and outwork him",
        "(You smile and lace your boots.)",
        [
          "Silence looks like guilt.",
          "The story lingers for weeks.",
          "It fades, and your football answers it.",
          "He cannot bear that it has not touched you.",
        ],
        paths([rep(-6), morale(-5)], [xp("composure", 35)]),
      ),
      bal(
        "charisma",
        "journalist",
        "Give your own side, calmly",
        "Sit down. Ask me anything.",
        [
          "You are drawn into saying something worse than the original.",
          "Two stories now instead of one.",
          "The facts come out and the lie dies.",
          "The paper prints an apology on the same page.",
        ],
        paths([rep(-8), tag("mocked")], [rep(5)]),
      ),
      risky(
        "strength",
        "rival",
        "Have it out with him, face to face",
        "Say it to me instead.",
        [
          "Punches. Both of you are suspended from training and the club is furious.",
          "A shoving match that the whole squad sees.",
          "He backs down.",
          "He admits it, and rings the paper himself.",
        ],
        paths(
          [tag("coach-doubts"), rep(-5), depart("rival", "pushed-out")],
          [bond("rival", 10), tag("rival-beaten")],
        ),
      ),
    ],
    { atClub: true, same: ["rival"] },
  ),
];

export const SQUAD: readonly StoryEvent[] = [...BETTING, ...RIVAL];
