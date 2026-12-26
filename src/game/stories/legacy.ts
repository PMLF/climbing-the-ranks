import type { Effect, StoryEvent } from "../events";
import {
  bal,
  bond,
  change,
  chapter,
  injury,
  later,
  morale,
  opening,
  paths,
  rep,
  risky,
  safe,
  tag,
  xp,
} from "./build";

/** Storylines about what you leave behind: a player you help, a pitch, your own body. */

const newAgent: Effect = { type: "new-agent" };

/** Someone younger, who watches everything you do. It can take years, and two very different ends. */
const APPRENTICE: readonly StoryEvent[] = [
  opening(
    "next-locker",
    "The boy with the notebook",
    ["coach", "captain"],
    { minAge: 26, minWeek: 3, maxWeek: 26 },
    [
      "The boy with the peg next to yours is seventeen, and he writes things down. You find his notebook on the bench. It is all about you: when you eat, how you warm up, which boot you tie first.",
      [
        "captain",
        "He has one of those for every match you have played here. I would check my windows.",
      ],
    ],
    [
      safe(
        "composure",
        "coach",
        "Put it back and say nothing",
        "(You close it and put it where it was.)",
        [
          "He sees you with it in your hand and does not come near you for weeks.",
          "He knows somebody has read it. He stops writing.",
          "He keeps writing, and you start to tie your boots more carefully.",
          "Next to “eats too fast” you add one line: “True. Do not copy that one.”",
        ],
        paths([later("boy-loan", 24)], [later("boy-debut", 16)]),
      ),
      bal(
        "vision",
        "captain",
        "Tell him what is missing from it",
        "You have written what I do. You have not written why.",
        [
          "He thinks he is in trouble, and hands you the notebook for good.",
          "He goes red and says he has to catch his bus.",
          "He turns to a clean page.",
          "You miss lunch, both of you. He fills eleven pages, and you learn something about yourself.",
        ],
        {
          disaster: [later("boy-loan", 22)],
          setback: [later("boy-debut", 20)],
          success: [later("boy-debut", 14)],
          triumph: [later("boy-debut", 12), xp("vision", 25)],
        },
      ),
      risky(
        "charisma",
        "coach",
        "Ask the manager to let him train with the first team",
        "He knows more about us than the analyst. Give him a week.",
        [
          "He is not ready, and everybody sees it. So does he.",
          "He gets one session, and hardly touches the ball.",
          "He gets a week, and then another.",
          "Your manager reads the notebook, closes it and says: “Tomorrow. Tell him yourself.”",
        ],
        {
          disaster: [later("boy-loan", 14)],
          setback: [later("boy-loan", 22)],
          success: [later("boy-debut", 8)],
          triumph: [later("boy-debut", 5), bond("coach", 6)],
        },
      ),
    ],
  ),
  chapter(
    "boy-debut",
    "Twelve minutes",
    ["coach", "captain"],
    [
      "The boy with the notebook is on the bench for the first time. With twelve minutes left your manager looks along the row, and stops at him.",
      "He cannot get his shin pads in. His hands are shaking too much.",
    ],
    [
      safe(
        "composure",
        "captain",
        "Kneel down and do it for him",
        "Left one first. Breathe. There.",
        [
          "You put them on the wrong legs. He plays twelve minutes like that.",
          "He says thank you in a voice you cannot hear.",
          "He runs on. He does everything simply, and does it well.",
          "He wins a corner in the last minute. He looks for you before he looks for anybody else.",
        ],
        paths([later("boy-loan", 22)], [later("boy-agent", 40)]),
      ),
      bal(
        "vision",
        "coach",
        "Tell him the one thing he needs to know",
        "Their right-back is limping. That is all. Go.",
        [
          "It is the left-back.",
          "He forgets it the second he crosses the line.",
          "He goes straight for the right-back, every time.",
          "He beats him twice, and the second time it is a penalty. He writes it down on the bus.",
        ],
        {
          disaster: [later("boy-loan", 20)],
          setback: [later("boy-agent", 44)],
          success: [later("boy-agent", 38)],
          triumph: [later("boy-agent", 34), morale(6)],
        },
      ),
      risky(
        "charisma",
        "captain",
        "Tell him he will never be this frightened again",
        "This is the worst it gets. I promise. After this it is only football.",
        [
          "He is sick on the touchline, in front of the cameras.",
          "He looks more frightened than before.",
          "It is not quite true, but he believes you, and it gets him over the line.",
          "He laughs out loud and runs on laughing. The whole bench is on its feet before he touches the ball.",
        ],
        {
          disaster: [later("boy-loan", 18)],
          setback: [later("boy-loan", 26)],
          success: [later("boy-agent", 38)],
          triumph: [later("boy-agent", 32), morale(8)],
        },
      ),
    ],
  ),
  chapter(
    "boy-loan",
    "A bag by the door",
    ["coach", "friend"],
    [
      "The boy with the notebook is being sent away on loan, to a club with one stand and a dog that lives on the pitch. He has come to say goodbye to everyone, and he has left you until last.",
      "“I am not coming back, am I?” he says.",
    ],
    [
      safe(
        "composure",
        "friend",
        "Give him your number",
        "Ring me on Sundays. Win or lose.",
        [
          "He rings once. You are at dinner, and you forget to ring back.",
          "He rings for a month, and then less.",
          "He rings every Sunday. You start to keep Sundays free.",
          "By spring he does most of the talking. He has twelve goals, and the dog has learned his name.",
        ],
        paths([], [later("boy-returns", 110)]),
      ),
      bal(
        "vision",
        "friend",
        "Tell him about the year nobody wanted you",
        "I will tell you something I do not put in interviews.",
        [
          "He hears that you do not believe in him either.",
          "He is looking at the clock. His train is in an hour.",
          "He puts his bag down and sits on it.",
          "He misses his train. The next one goes at six, and he gets on it as somebody else.",
        ],
        {
          setback: [later("boy-returns", 125)],
          success: [later("boy-returns", 110)],
          triumph: [later("boy-returns", 95), morale(5)],
        },
      ),
      risky(
        "charisma",
        "coach",
        "Go to the manager and ask him to keep the boy",
        "You are making a mistake. Let me tell you why.",
        [
          "“When you pick the team, you can keep him,” he says.",
          "The papers are signed. He appreciates that you came.",
          "He does not change his mind, but he adds a line to the contract: they can call him back.",
          "He takes the bag from the boy's hand himself.",
        ],
        {
          disaster: [tag("coach-doubts")],
          setback: [later("boy-returns", 125)],
          success: [later("boy-returns", 85)],
          triumph: [later("boy-agent", 30), bond("coach", 5)],
        },
      ),
    ],
    { atClub: true },
  ),
  chapter(
    "boy-returns",
    "A man you nearly recognise",
    ["friend", "journalist"],
    [
      "A tall man with a beard stops you in a hotel lobby. It takes you a moment. He is carrying a notebook.",
      "“I play here now,” he says. “Your old notes are in it. The first eleven pages.”",
    ],
    [
      safe(
        "composure",
        "friend",
        "Ask if you can read the rest",
        "What does it say after page eleven?",
        [
          "There is a page about you, and it is not kind. It is right.",
          "“It is private,” he says, and he smiles.",
          "It is about other people now. That is how it should be.",
          "On the last page there is a name, a seventeen-year-old. “He ties his boots like you,” he says.",
        ],
        { triumph: [morale(12)], success: [morale(6)] },
      ),
      bal(
        "charisma",
        "friend",
        "Take him to dinner and hear all of it",
        "Is the dog still there?",
        [
          "He tells you how lonely he was, and how often he nearly rang.",
          "He has a team meeting at eight.",
          "The dog died in March. The whole town came.",
          "You are the last two in the restaurant. He pays. He has wanted to do that for years.",
        ],
        { success: [morale(7)], triumph: [morale(13)] },
      ),
      risky(
        "vision",
        "journalist",
        "Tell your club to sign him",
        "I am going to ring somebody. Do not go anywhere.",
        [
          "They sign someone else, and he has already told his family.",
          "They say they will watch him.",
          "They watch him, and they make an offer.",
          "Six weeks later there is a peg with his name on it. He has asked for the one next to yours.",
        ],
        { disaster: [morale(-6)], success: [rep(3), morale(5)], triumph: [rep(5), morale(12)] },
      ),
    ],
  ),
  chapter(
    "boy-agent",
    "He wants your number",
    ["coach", "agent"],
    [
      "The boy with the notebook plays most weeks now. He plays, more and more, where you play.",
      [
        "agent",
        "I am hearing they want to build the team around him. I am hearing it from three people.",
      ],
      "He is waiting for you after training. “They have offered me your shirt number,” he says. “I said I would ask you.”",
    ],
    [
      safe(
        "composure",
        "coach",
        "Say it is yours until you stop",
        "Not yet. When I go, it is yours. Nobody else's.",
        [
          "He tells you he understands, and stops writing things down.",
          "He nods. It is a little cooler after that.",
          "He writes it down, with the date.",
          "“Then I hope it takes years,” he says, and you see that he means it.",
        ],
        { disaster: [morale(-5)], success: [morale(5)], triumph: [morale(10)] },
      ),
      bal(
        "charisma",
        "coach",
        "Give it to him",
        "Take it. It was somebody else's before it was mine.",
        [
          "The supporters are furious, with him.",
          "It feels stranger than you thought to see it from behind.",
          "He scores in it on the first day and points at you with both hands.",
          "He has had your name sewn inside the collar. He will never say so. The kit man tells you.",
        ],
        { disaster: [morale(-6)], success: [morale(7), rep(3)], triumph: [morale(12), rep(5)] },
      ),
      risky(
        "strength",
        "agent",
        "Tell him to come and take it off you",
        "Asking is polite. Now win it.",
        [
          "He does, in about three weeks.",
          "He is hurt that you would say it like that.",
          "You are both better than you have been all year.",
          "You keep it, by a hair, and he thanks you for not making it easy. Your manager has never had such a good problem.",
        ],
        {
          disaster: [morale(-10)],
          success: [xp("strength", 30), xp("pace", 20)],
          triumph: [morale(8), rep(4), xp("strength", 45)],
        },
      ),
    ],
    { atClub: true },
  ),
];

/** The old pitch by the school. It starts with a promise made one evening. */
const PITCH: readonly StoryEvent[] = [
  chapter(
    "pitch-council",
    "Item seven on the agenda",
    ["buddy", "parent2"],
    [
      "You said that you would save the old pitch. It turns out that somebody else wants to build a supermarket on it. The council meets tonight, and the pitch is item seven, between a drain and a bus stop.",
      ["buddy", "Half the street is coming. Mostly for the biscuits."],
    ],
    [
      safe(
        "composure",
        "parent2",
        "Pay for a lawyer and stay in the background",
        "I want it saved. I do not want to be on a poster.",
        [
          "The lawyer sends you a bill for reading the bill.",
          "They put it off until next month, and then the month after.",
          "The lawyer finds an old deed: it was given to the children of the street, for ever.",
          "The deed is signed by your great-grandmother, with a cross. Nobody in the family knew.",
        ],
        paths([later("pitch-lost", 26)], [later("pitch-opens", 30)]),
      ),
      bal(
        "charisma",
        "buddy",
        "Speak for two minutes, like everybody else",
        "I learned everything I know between those two crooked posts.",
        [
          "You go over your two minutes, and they switch the microphone off.",
          "They ask for a photo, and vote against you.",
          "It is six votes to five.",
          "The man from the supermarket stands up after you, and says that he would like to withdraw.",
        ],
        {
          disaster: [later("pitch-lost", 24)],
          setback: [later("pitch-lost", 24)],
          success: [later("pitch-opens", 30), rep(3)],
          triumph: [later("pitch-opens", 24), rep(6)],
        },
      ),
      risky(
        "charisma",
        "buddy",
        "Move the meeting to the pitch",
        "Come and look at what you are voting on. It is five minutes' walk.",
        [
          "It pours. A councillor breaks an ankle in the hole you always fell into.",
          "Four of them come, and they do not like the mud.",
          "It is a warm evening, and there happens to be a match on.",
          "Item seven ends with eleven councillors in their socks, losing nine to one against the under-tens.",
        ],
        {
          disaster: [later("pitch-lost", 20), rep(-3)],
          setback: [later("pitch-lost", 24)],
          success: [later("pitch-opens", 26), rep(4)],
          triumph: [later("pitch-opens", 20), rep(8), morale(8)],
        },
      ),
    ],
  ),
  chapter(
    "pitch-opens",
    "Straight goalposts",
    ["buddy", "parent"],
    [
      "The pitch is finished. There is grass, there are lights, and the goalposts are straight. The children stand round it in their school shoes, and nobody dares to be the first.",
      ["buddy", "It looks wrong. I miss the hole."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Give the ball to the smallest one",
        "Go on. It is yours. All of it.",
        [
          "The smallest one bursts into tears.",
          "The ball is taken away by a bigger one within seconds.",
          "Three seconds later you cannot see the grass for children.",
          "The smallest one puts it straight in the top corner, turns round and asks who you are.",
        ],
        { success: [morale(8)], triumph: [morale(13), rep(3)] },
      ),
      bal(
        "technique",
        "buddy",
        "Play the first match: the street against the street",
        "Same teams as when we were nine. You are in goal.",
        [
          "Your friend is still in goal when the ambulance comes. It is only a finger.",
          "Everyone is out of breath in four minutes.",
          "It ends eleven all, like it always did.",
          "Somebody's mother calls you all in for dinner from a window, and every one of you turns round.",
        ],
        { success: [morale(9), bond("buddy", 6)], triumph: [morale(14), bond("buddy", 10)] },
      ),
      risky(
        "vision",
        "buddy",
        "Put one crooked goalpost back",
        "Leave one like it was. They will thank me later.",
        [
          "The council sends a man with a spirit level and a fine.",
          "The children ask why you broke it.",
          "It leans to the left, exactly like it should.",
          "Years from now there will be a player who bends the ball like nobody else, and nobody will understand where that comes from.",
        ],
        { disaster: [morale(-4)], success: [morale(9)], triumph: [morale(15), rep(4)] },
      ),
    ],
  ),
  chapter(
    "pitch-lost",
    "Aisle nine",
    ["buddy", "sibling"],
    [
      "The supermarket is open. You worked it out from the trees: the penalty spot is in aisle nine, between the rice and the tinned fish.",
      ["buddy", "I bought a tin. It felt like a visit to a grave."],
    ],
    [
      safe(
        "composure",
        "sibling",
        "Stand there for a minute and go home",
        "Here. It was about here.",
        [
          "A man asks you if you work there.",
          "It is only a shop.",
          "You each buy a tin, and none of you will ever open it.",
          "A woman stops her trolley. “It was here, wasn't it?” she says. She used to wave to you from the third floor.",
        ],
        { success: [morale(4)], triumph: [morale(8)] },
      ),
      bal(
        "charisma",
        "buddy",
        "Ask the shop to put a mark on the floor",
        "Only a small circle. You would hardly see it.",
        [
          "Head office sends you a voucher.",
          "They say they will think about it.",
          "One morning there is a white spot in aisle nine.",
          "Children come in to stand on it. The rice is always all over the floor, and the manager pretends not to mind.",
        ],
        { success: [morale(7)], triumph: [morale(11), rep(4)] },
      ),
      risky(
        "vision",
        "buddy",
        "Buy the empty field behind the church instead",
        "There is another one. There is always another one.",
        [
          "It floods. You are now the owner of a lake.",
          "The priest wants it for parking.",
          "It is smaller, and it slopes, and it is theirs.",
          "The priest is the first to sign up. He plays in his collar, and he fouls.",
        ],
        { disaster: [morale(-7)], success: [morale(9), rep(4)], triumph: [morale(14), rep(7)] },
      ),
    ],
  ),
];

/** An agent with two clients who want the same shirt. */
const TWO_CLIENTS: readonly StoryEvent[] = [
  opening(
    "two-clients",
    "The other client",
    ["agent", "rival"],
    { minAge: 20, minWeek: 4, maxWeek: 32, tagsNone: ["new-agent"] },
    [
      "You see {agent} having lunch with {rival}. When you ask about it the next day, there is a pause on the line.",
      [
        "agent",
        "I have looked after him since the spring. I was going to tell you. It changes nothing.",
      ],
    ],
    [
      safe(
        "composure",
        "agent",
        "Say you are fine with it, for now",
        "All right. But I will be watching.",
        [
          "{agent:He} hears only “all right”.",
          "{agent:He} changes the subject quickly.",
          "“Fair enough,” {agent:he} says, and {agent:he} writes something down.",
          "{agent:He} sends you a letter that afternoon, setting out what {agent:he} will and will not tell each of you.",
        ],
        paths([later("missed-call", 10)], [later("missed-call", 16)]),
      ),
      bal(
        "charisma",
        "rival",
        "Ask your rival what he has been told",
        "Did you know {agent:he} is my agent as well?",
        [
          "He knew, and he thought that you did not mind losing.",
          "He says that he does not talk about business.",
          "He did not know either. Now there are two of you asking.",
          "You ring the agent together, on speaker. You have never heard {agent:him} stammer before.",
        ],
        {
          disaster: [later("missed-call", 8), bond("rival", -6)],
          setback: [later("missed-call", 12)],
          success: [later("missed-call", 14), bond("rival", 7)],
          triumph: [later("missed-call", 18), bond("rival", 12)],
        },
      ),
      risky(
        "charisma",
        "agent",
        "Ask your agent to choose",
        "Him or me. You have until Friday.",
        [
          "{agent:He} does not wait until Friday. {agent:He} chooses the other one.",
          "{agent:He} asks for more time, and then for more.",
          "{agent:He} chooses you. Your rival finds out from the newspaper.",
          "{agent:He} chooses you, tells your rival face to face, and finds him somebody good.",
        ],
        {
          disaster: [newAgent, morale(-8)],
          setback: [later("missed-call", 8)],
          success: [bond("agent", 5), bond("rival", -8)],
          triumph: [bond("agent", 12), morale(5)],
        },
      ),
    ],
  ),
  chapter(
    "missed-call",
    "The call that nobody mentioned",
    ["agent", "rival", "journalist"],
    [
      "{journalist} asks you, in passing, why you turned down the club that rang in the autumn. You did not turn anybody down. Nobody told you that anyone had rung.",
      ["journalist", "Your agent said you were not interested. He offered them {rival} instead."],
    ],
    [
      safe(
        "vision",
        "agent",
        "Collect the proof first",
        "Not a word to {agent:him} until I have it in writing.",
        [
          "{agent:He} hears that you are asking around, and gets {agent:his} version out first.",
          "There is no proof, only people who remember.",
          "The club sends you the message {agent:he} answered. The date is there.",
          "The club sends you everything, and adds that they are still interested.",
        ],
        {
          disaster: [tag("agent-suspicious"), morale(-5)],
          setback: [tag("agent-suspicious")],
          success: [newAgent, morale(4)],
          triumph: [newAgent, rep(6), morale(6)],
        },
      ),
      bal(
        "charisma",
        "agent",
        "Drive to the office and ask",
        "Who rang in the autumn?",
        [
          "“Nobody important,” {agent:he} says. You know a lie when it looks you in the eye.",
          "{agent:He} says {agent:he} was protecting you. {agent:He} may even believe it.",
          "{agent:He} tells you all of it, and offers you {agent:his} resignation. You do not take it.",
          "{agent:He} has already written it down for you, because it kept {agent:him} awake. {agent:He} lets your rival go and keeps you.",
        ],
        {
          disaster: [tag("agent-suspicious"), bond("agent", -10)],
          setback: [tag("agent-suspicious")],
          success: [tag("agent-resolved")],
          triumph: [tag("agent-resolved"), bond("agent", 8)],
        },
      ),
      risky(
        "composure",
        "journalist",
        "Fire your agent and let the paper have it",
        "Write that I have no agent. Write why.",
        [
          "He has good lawyers. The paper prints an apology, and you pay for half of it.",
          "It is a one-day story, and you are the one who looks naive.",
          "Two other players come forward the same week.",
          "It changes the rules: one agent, one shirt. They call it by your name.",
        ],
        {
          disaster: [newAgent, rep(-6), morale(-8)],
          setback: [newAgent, rep(-2)],
          success: [newAgent, rep(5)],
          triumph: [newAgent, rep(12), morale(6)],
        },
      ),
    ],
    { same: ["rival"] },
  ),
];

/** What a body is worth to the people who need it on Saturday. */
const NEEDLE: readonly StoryEvent[] = [
  opening(
    "the-needle",
    "Something for the pain",
    ["coach", "friend"],
    { minAge: 23, fit: true, minWeek: 8, maxWeek: 32, match: true },
    [
      "Your hip has hurt for a month. The club doctor has a syringe on a steel tray and does not quite look at you.",
      [
        "coach",
        "One, before the match, and you feel nothing. Everybody has done it. I did it for six years.",
      ],
      "Your manager walks with a stick when he thinks that nobody is watching.",
    ],
    [
      safe(
        "composure",
        "coach",
        "Refuse, and miss the match",
        "No. If it hurts, I want to know that it hurts.",
        [
          "“Then watch from upstairs,” he says, and you do, for three weeks.",
          "He says that he understands. He does not.",
          "You rest it for a week, and it is nearly gone.",
          "The scan you ask for shows a small tear. One more match on it would have been a big one.",
        ],
        {
          disaster: [injury(3), tag("coach-doubts"), later("needle-others", 14)],
          setback: [injury(2), later("needle-others", 14)],
          success: [injury(1), later("needle-others", 14)],
          triumph: [injury(2), morale(6), later("needle-others", 12)],
        },
      ),
      bal(
        "vision",
        "friend",
        "Ask what is in it before you say yes",
        "What is it called? Write it down for me.",
        [
          "“Are you a doctor now?” your manager says. You take it, and you do not know what it was.",
          "He writes down a name you cannot read. You take it.",
          "The doctor tells you, properly, and gives you half of it.",
          "The doctor puts the syringe back in the drawer. “Nobody has ever asked,” he says.",
        ],
        {
          disaster: [later("needle-bill", 12)],
          setback: [later("needle-bill", 16)],
          success: [later("needle-others", 14)],
          triumph: [later("needle-others", 10), morale(5)],
        },
      ),
      risky(
        "strength",
        "coach",
        "Take it and play",
        "Do it. I am not missing this one.",
        [
          "You feel nothing, all night. In the morning you cannot get your socks on.",
          "You play, and you play badly, and you are asked if you want another next week.",
          "You play as if you were eighteen.",
          "It is one of the best matches of your life. That is what worries you afterwards.",
        ],
        {
          disaster: [injury(5), later("needle-bill", 8)],
          setback: [later("needle-bill", 10)],
          success: [tag("coach-backer"), later("needle-bill", 16)],
          triumph: [tag("coach-backer"), rep(4), later("needle-bill", 20)],
        },
      ),
    ],
  ),
  chapter(
    "needle-bill",
    "What it was hiding",
    ["parent", "coach"],
    [
      "It did not stop at one needle. This morning you got out of the car and your leg did not come with you. A specialist, one who does not work for the club, puts the picture up against the light.",
      "“This did not happen on Saturday,” the specialist says. “This happened every Saturday.”",
    ],
    [
      safe(
        "composure",
        "parent",
        "Stop now, and do the months it takes",
        "How long, if I do it properly?",
        [
          "It takes longer than they said. It always does.",
          "Two months of a rubber band and a wall.",
          "Seven weeks, and you walk down the stairs without holding on to anything.",
          "You come back without pain for the first time in two years. You had forgotten that it was not normal.",
        ],
        {
          disaster: [injury(9), later("needle-others", 14)],
          setback: [injury(8), later("needle-others", 14)],
          success: [injury(6), later("needle-others", 12)],
          triumph: [injury(5), morale(8), later("needle-others", 12)],
        },
      ),
      bal(
        "vision",
        "coach",
        "Put the picture on your manager's desk",
        "Have a look. This is my hip. I think you have one like it.",
        [
          "He puts it in a drawer. You do not get it back.",
          "He looks at it for a long time and says that he has a meeting.",
          "He sends you home for six weeks and tells the board that it was his decision.",
          "He sits down, slowly. “Nobody showed me mine,” he says. The tray is gone from the treatment room the next day.",
        ],
        {
          disaster: [injury(7), tag("coach-doubts"), later("needle-others", 10)],
          setback: [injury(7), later("needle-others", 12)],
          success: [injury(6), bond("coach", 6)],
          triumph: [injury(5), bond("coach", 14), morale(6)],
        },
      ),
      risky(
        "strength",
        "coach",
        "Finish the season on it",
        "Six more matches. Then I will rest.",
        [
          "Two more matches. Then you have no choice.",
          "You finish the season, and you are never quite as quick again.",
          "You get away with it. The specialist writes “against advice” and underlines it.",
          "You get to the end, somehow. You will not do it a second time, and you know how lucky you were.",
        ],
        {
          disaster: [injury(12), change("pace", -3), morale(-8)],
          setback: [injury(3), change("pace", -2)],
          success: [injury(2)],
          triumph: [injury(1), rep(5)],
        },
      ),
    ],
  ),
  chapter(
    "needle-others",
    "The queue outside the treatment room",
    ["friend", "captain"],
    [
      "There is a queue outside the treatment room before the match. The last one in it is nineteen. His socks are already down.",
      [
        "friend",
        "It is only his ankle. He says that everybody has done it. I think he got that from us.",
      ],
    ],
    [
      safe(
        "vision",
        "friend",
        "Take him aside and tell him what you know",
        "Ask him what it is called. If he does not tell you, walk out.",
        [
          "He goes in anyway. He does not want to lose his place.",
          "He listens, and he goes in, and he does not look at you.",
          "He gets out of the queue and pulls his socks up.",
          "He asks out loud, with the door open. The three in front of him turn round to hear the answer.",
        ],
        { disaster: [morale(-5)], success: [morale(6)], triumph: [morale(10), rep(2)] },
      ),
      bal(
        "charisma",
        "captain",
        "Get the captain to put it to the squad",
        "Nobody goes in there alone any more. That is all I am asking.",
        [
          "“And who plays, then?” somebody asks, and nobody answers.",
          "It is voted down, by two.",
          "From then on the players' own doctor is in the room.",
          "The whole squad signs it. By the summer three other clubs have copied the page.",
        ],
        {
          disaster: [bond("captain", -6)],
          success: [morale(7), bond("captain", 5)],
          triumph: [morale(10), rep(7), bond("captain", 8)],
        },
      ),
      risky(
        "composure",
        "captain",
        "Go in and lock the door from the inside",
        "Nobody else today. Ring whoever you want.",
        [
          "They ring the manager. You are fined, and the queue is moved upstairs.",
          "They wait until you have to come out for the match.",
          "Two of the doctors at the club sign what you ask them to sign.",
          "The doctor hands you the key himself. “I have been hoping that somebody would do that,” he says.",
        ],
        {
          disaster: [tag("coach-doubts"), morale(-6)],
          success: [morale(8), rep(3)],
          triumph: [morale(12), rep(8)],
        },
      ),
    ],
    { atClub: true },
  ),
];

export const LEGACY: readonly StoryEvent[] = [...APPRENTICE, ...PITCH, ...TWO_CLIENTS, ...NEEDLE];
