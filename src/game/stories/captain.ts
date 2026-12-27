import type { StoryEvent } from "../events";
import { CAPTAIN_TAG } from "../captaincy";
import { bal, bond, moment, morale, rep, risky, safe, tag, xp } from "./build";

const LEADING = { tagsAll: [CAPTAIN_TAG] };

/** For the player who wears the armband. */
export const CAPTAIN: readonly StoryEvent[] = [
  moment(
    "lead-old-armband",
    "The one before you",
    ["captain"],
    LEADING,
    [
      "{captain} has the old armband in his hand. The elastic has gone, and there is a date written on the inside in biro.",
      ["captain", "I got it from the man before me. I am supposed to say something wise now."],
    ],
    [
      safe(
        "composure",
        "captain",
        "Ask him to stay next to you",
        "Do not say anything. Just sit next to me.",
        [
          "He says he would rather sit by the window now.",
          "He sits down. Neither of you knows where to look.",
          "He does, every week, and tells you quietly when you are wrong.",
          "“I was hoping you would ask,” he says, and moves his boots over.",
        ],
        { success: [bond("captain", 6)], triumph: [bond("captain", 12), morale(6)] },
      ),
      bal(
        "vision",
        "captain",
        "Ask what he would do differently",
        "What did you get wrong?",
        [
          "He had not thought that he got anything wrong.",
          "“How long have you got?” he says, and then has to go.",
          "“I shouted when I was afraid.” You remember it at the right moment.",
          "He tells you for two hours. Nobody has ever asked him.",
        ],
        {
          disaster: [bond("captain", -6)],
          success: [xp("charisma", 25)],
          triumph: [xp("charisma", 45), bond("captain", 8)],
        },
      ),
      risky(
        "charisma",
        "captain",
        "Write your own date in it",
        "Give me the biro.",
        [
          "He takes it back. It was meant for his son.",
          "The biro does not write on elastic. It never did. He had used a pin.",
          "You write it under his, and both of you look at it for a while.",
          "He pulls it over your arm himself and shuts his locker without a word.",
        ],
        { disaster: [bond("captain", -10)], success: [morale(6)], triumph: [morale(12), rep(3)] },
      ),
    ],
    26,
  ),
  moment(
    "lead-two-men",
    "Two men in a corridor",
    ["friend", "rival"],
    { ...LEADING, minWeek: 5 },
    [
      "{friend} and {rival} are holding each other by the shirt outside the gym. Everybody else has found a reason to look at you.",
      ["rival", "Tell him. You are the one with the armband, so tell him."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Walk between them and keep walking",
        "Excuse me. I need the gym.",
        [
          "You take an elbow that was meant for somebody else.",
          "They let go, and carry on in the car park.",
          "They let go to let you through, and feel silly.",
          "Both of them start to laugh before you have reached the door.",
        ],
        { disaster: [morale(-5)], triumph: [morale(6)] },
      ),
      bal(
        "vision",
        "rival",
        "Sit them both down and ask what it is about",
        "In here. One at a time.",
        [
          "It is about you.",
          "It is about a parking space, and neither will move.",
          "It is about money one lent the other. It is paid back by Friday.",
          "It turns out they agree. They had not listened to the end of a sentence in weeks.",
        ],
        {
          disaster: [bond("rival", -8), bond("friend", -4)],
          success: [xp("charisma", 20)],
          triumph: [xp("charisma", 35), bond("rival", 10)],
        },
      ),
      risky(
        "charisma",
        "rival",
        "Send them both home",
        "Neither of you trains today. Go.",
        [
          "They go to the manager, together. It is the first thing they have agreed on.",
          "One goes home. The other one is fit for Saturday, and everybody notices which.",
          "They go. They are back an hour early the next day.",
          "The room is very quiet, and after that it is your room.",
        ],
        {
          disaster: [tag("coach-doubts")],
          success: [xp("charisma", 25)],
          triumph: [xp("charisma", 40), rep(4)],
        },
      ),
    ],
    5,
  ),
  moment(
    "lead-lost-dressing-room",
    "After the defeat",
    ["coach", "friend"],
    { ...LEADING, last: "lost", minWeek: 4 },
    [
      "{coach} has said two sentences and left. Twenty-three people are looking at the floor, and then, one after the other, at you.",
      ["friend", "Somebody say something. I would, but I gave the ball away."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Start picking up the shirts",
        "(You pick up the first shirt, and then the next.)",
        [
          "They let you. All twenty-three of them.",
          "The kit man asks you to stop. You have mixed the sizes.",
          "Somebody gets up and helps. Then they all do.",
          "Nobody says a word until the floor is clean, and it is the best team talk of the year.",
        ],
        { success: [morale(5)], triumph: [morale(10), xp("charisma", 25)] },
      ),
      bal(
        "vision",
        "friend",
        "Say what you did wrong yourself",
        "The first one was mine. I will start.",
        [
          "You are halfway through when you see that they agree.",
          "Nobody follows you.",
          "{friend} goes next, and then it goes round the room.",
          "By the end somebody is drawing on the wall, and it is what you play on Saturday.",
        ],
        {
          disaster: [morale(-6)],
          success: [xp("charisma", 20)],
          triumph: [xp("charisma", 35), bond("friend", 8)],
        },
      ),
      risky(
        "charisma",
        "coach",
        "Fetch the manager back in",
        "Two sentences are not enough. Come back and finish.",
        [
          "He finishes. It is about you.",
          "“They had two sentences in them,” he says, “and so did I.”",
          "He comes back, sits on the floor with you, and it turns into a talk.",
          "He says later that no player had ever come after him before.",
        ],
        {
          disaster: [tag("coach-doubts"), morale(-6)],
          success: [bond("coach", 8)],
          triumph: [tag("coach-backer"), bond("coach", 12)],
        },
      ),
    ],
    5,
  ),
  moment(
    "lead-bonus-talk",
    "The figure on the whiteboard",
    ["agent", "friend"],
    { ...LEADING, minWeek: 3 },
    [
      "The squad want better bonuses, and they want you to go upstairs and ask. Somebody has written a figure on the whiteboard, and somebody else has added a nought.",
      ["friend", "Do not come down with less than the first one."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Ask for the smaller figure",
        "I will ask for what they can say yes to.",
        [
          "They say no to that as well.",
          "They will look at it after Christmas.",
          "They say yes before you have sat down.",
          "They say yes, and the director shakes your hand for being the first to ask for something possible.",
        ],
        { disaster: [morale(-5)], success: [morale(5)], triumph: [morale(8), bond("friend", 6)] },
      ),
      bal(
        "vision",
        "friend",
        "Ask for the staff to get one too",
        "The same for the kit man, the cook and the physios.",
        [
          "They use it as the reason to give it to nobody.",
          "They give it to the staff. The squad take a day to be pleased about that.",
          "Everybody gets something. The cook makes the good cake.",
          "It costs the club very little, and nobody in that building will hear a word against you.",
        ],
        { disaster: [bond("friend", -8)], success: [morale(6)], triumph: [morale(8), rep(5)] },
      ),
      risky(
        "charisma",
        "agent",
        "Put the big figure on the table",
        "I can count the noughts, thank you.",
        [
          "It is in the paper the next morning, with your photo and all the noughts.",
          "They laugh. Then they see that you are not laughing.",
          "They meet you halfway, which is a long way up.",
          "They pay it. The whiteboard is carried round the training pitch.",
        ],
        {
          disaster: [rep(-6), tag("mocked")],
          success: [morale(8), bond("friend", 8)],
          triumph: [morale(12), bond("friend", 12)],
        },
      ),
    ],
    5,
  ),
  moment(
    "lead-new-boy",
    "The boy who eats alone",
    ["friend"],
    { ...LEADING, minWeek: 6 },
    [
      "The new signing is seventeen, speaks four words of the language and has eaten alone for two weeks. Today he has put his tray down facing the wall.",
      ["friend", "Somebody should do something. I looked it up. The somebody is you."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Put your tray down next to his",
        "(You sit down facing the wall too.)",
        [
          "He thinks he is in your seat, says sorry four times and leaves.",
          "You eat in silence. It is a very white wall.",
          "Neither of you says much. The next day he turns his chair round.",
          "By the pudding there are nine of you facing the wall.",
        ],
        { success: [morale(5)], triumph: [morale(9), xp("charisma", 20)] },
      ),
      bal(
        "vision",
        "friend",
        "Give him the four words he needs",
        "Man on. Turn. Time. Mine.",
        [
          "He mixes up two of them, on Saturday, in his own box.",
          "He writes them on his hand and washes it.",
          "He shouts them all morning, usually at the right time.",
          "He shouts “Time!” on Saturday. You turn, and it is a goal.",
        ],
        {
          disaster: [morale(-3)],
          success: [xp("vision", 20)],
          triumph: [xp("vision", 35), morale(6)],
        },
      ),
      risky(
        "charisma",
        "friend",
        "Have everybody learn a song in his language",
        "Page two. From the top. With feeling.",
        [
          "It is from the country next to his.",
          "Six people sing, and one of them is him, out of politeness.",
          "It is terrible, and he cries with laughter.",
          "His mother has the film of it on her phone, and has shown it to the whole street.",
        ],
        { disaster: [tag("mocked")], success: [morale(8)], triumph: [morale(12), rep(4)] },
      ),
    ],
    5,
  ),
  moment(
    "lead-referee",
    "The coin",
    ["coach"],
    { ...LEADING, match: true, fit: true, minWeek: 8 },
    [
      "It is raining sideways. The referee, who sent off two of your team-mates last month, has the coin in his hand and wants to be friends.",
      ["coach", "Pick the end with the wind. And be nice to him."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Be nice to him",
        "Good to see you again.",
        [
          "“Is it?” he says. He has a good memory too.",
          "He is nice back. It changes nothing.",
          "He explains one decision to you in the second half, which is one more than usual.",
          "He lets you talk all afternoon, and once he even changes his mind.",
        ],
        { success: [xp("composure", 20)], triumph: [xp("composure", 30), morale(5)] },
      ),
      bal(
        "vision",
        "coach",
        "Take the wind in the second half",
        "We will play against it first.",
        [
          "The wind drops at half-time.",
          "The wind turns at half-time. Nobody has ever seen it do that.",
          "You hold on, and then they cannot get out of their half.",
          "{coach} takes credit for it on the radio, and winks at you.",
        ],
        { disaster: [bond("coach", -6)], success: [xp("vision", 20)], triumph: [xp("vision", 35)] },
      ),
      risky(
        "charisma",
        "coach",
        "Ask him about the two red cards",
        "Before we start. The second one. Have you seen it again?",
        [
          "He has. He would do it again, and he says he can start now if you like.",
          "He puts the coin away without tossing it, and has to take it out again.",
          "“I have,” he says. “I was wrong about the second one.”",
          "He says it on television as well. Nobody can remember one doing that.",
        ],
        {
          disaster: [morale(-6)],
          success: [morale(6), rep(2)],
          triumph: [morale(9), rep(5)],
        },
      ),
    ],
    5,
  ),
  moment(
    "lead-supporters",
    "Forty people at the gate",
    ["journalist", "coach"],
    { ...LEADING, table: "bottom", minWeek: 12 },
    [
      "Forty supporters are standing at the training ground gate. They are not singing. They have asked for {coach}, and he has asked for you.",
      ["coach", "They will not hear it from me. They might from you."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Go out and listen",
        "I have come to hear it.",
        [
          "You hear it.",
          "It takes two hours, and nobody feels better.",
          "By the end they are telling you about matches from before you were born.",
          "They clap when you go in. On Saturday they are the loudest forty in the ground.",
        ],
        { disaster: [morale(-8)], success: [morale(4)], triumph: [morale(9), rep(4)] },
      ),
      bal(
        "charisma",
        "coach",
        "Bring them in to watch training",
        "Open the gate. Come and see.",
        [
          "It is the worst session of the year.",
          "They stand along the rope with their arms folded.",
          "They see how hard it is, and go home quieter.",
          "Somebody brings coffee. {coach} lets an old man pick the teams.",
        ],
        {
          disaster: [bond("coach", -8)],
          success: [morale(6), rep(2)],
          triumph: [morale(10), rep(5)],
        },
      ),
      risky(
        "charisma",
        "journalist",
        "Promise them that you will stay up",
        "We are not going down. You can write that on a sheet.",
        [
          "They write it on a sheet. It is held up at every match, in every ground you lose in.",
          "“We heard that last year,” somebody says.",
          "They write it on a sheet, and you look at it when your legs have gone.",
          "The whole town has the sheet in its windows by the weekend.",
        ],
        {
          disaster: [morale(-8), tag("mocked")],
          success: [morale(8), rep(3)],
          triumph: [morale(14), rep(6)],
        },
      ),
    ],
    5,
  ),
  moment(
    "lead-on-the-coach-side",
    "What do they say about me?",
    ["coach", "friend"],
    { ...LEADING, minWeek: 10 },
    [
      "{coach} shuts the door and pours two coffees. He never drinks coffee.",
      ["coach", "What do they say about me in there? You can tell me. That is what you are for."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Say that you will tell the one who should hear it",
        "If somebody has something to say, I will send him in.",
        [
          "He pours your coffee down the sink.",
          "“I see,” he says, and does not.",
          "He thinks about it and nods. “Good. Do that.”",
          "“That is the right answer,” he says, “and I am still annoyed.”",
        ],
        { disaster: [bond("coach", -8)], triumph: [bond("coach", 8), bond("friend", 6)] },
      ),
      bal(
        "vision",
        "coach",
        "Tell him one true thing",
        "They think Thursdays are too long. So do I.",
        [
          "Thursday is longer.",
          "He writes down “Thursdays” and underlines it, and nobody ever finds out why.",
          "Thursday is twenty minutes shorter, and nobody knows that it was you.",
          "He asks you every month from then on, and there is always coffee.",
        ],
        {
          disaster: [morale(-4)],
          success: [morale(5), bond("coach", 5)],
          triumph: [tag("coach-backer"), bond("coach", 10)],
        },
      ),
      risky(
        "charisma",
        "friend",
        "Fetch the loudest man in the squad",
        "Ask him. He says it louder than anyone.",
        [
          "{friend} says everybody is very happy, and does not speak to you for a week.",
          "{friend} says it is the food.",
          "{friend} says it, badly and honestly, and it helps.",
          "They shout at each other for ten minutes and come out arm in arm.",
        ],
        {
          disaster: [bond("friend", -14)],
          success: [bond("coach", 6)],
          triumph: [bond("coach", 10), bond("friend", 10)],
        },
      ),
    ],
    5,
  ),
];

/** The first prize of the month. It follows from winning one. */
export const MONTH_PRIZE: StoryEvent = {
  ...moment(
    "month-prize",
    "A heavy piece of glass",
    ["friend", "parent"],
    {},
    [
      "The prize for the player of the month is a piece of glass the size of a loaf. A photographer wants you to hold it at training, in the rain, and look pleased.",
      ["friend", "Smile! You look like you are returning it to the shop."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Hold it, smile and get back to training",
        "Take it. Quickly. It is slippery.",
        [
          "It is slippery.",
          "Your eyes are shut in every one of them.",
          "One photo, a clap from the others, and on with it.",
          "The one they print has the whole squad in it, pulling faces behind you.",
        ],
        { disaster: [tag("mocked")], success: [morale(5)], triumph: [morale(8)] },
      ),
      bal(
        "charisma",
        "parent",
        "Post it home",
        "It is on its way to you. Do not put flowers in it.",
        [
          "It gets there in four pieces.",
          "It is with a neighbour who has not mentioned it for a month.",
          "It is on top of the television, and nobody is allowed to dust it.",
          "{parent} takes it to work, to the baker and to the dentist.",
        ],
        { disaster: [morale(-4)], success: [morale(7)], triumph: [morale(10), bond("parent", 8)] },
      ),
      risky(
        "charisma",
        "friend",
        "Give it to the man who does all the running",
        "Half of it is his. He can have the heavy half.",
        [
          "He thinks you are laughing at him.",
          "He leaves it on your peg the next day, without a word.",
          "He keeps his keys in it.",
          "He runs even more, which nobody had thought possible.",
        ],
        {
          disaster: [bond("friend", -8)],
          success: [bond("friend", 8)],
          triumph: [bond("friend", 14), rep(3)],
        },
      ),
    ],
  ),
  followUp: true,
};
