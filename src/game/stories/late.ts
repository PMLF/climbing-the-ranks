import type { StoryEvent } from "../events";
import {
  always,
  bal,
  bond,
  chapter,
  later,
  moment,
  morale,
  opening,
  paths,
  rep,
  risky,
  safe,
  xp,
  shirt,
} from "./build";

/** The last years: other people's children, a house, and the question of what comes next. */

/** Eleven children on Wednesdays, and what they do to you. */
const UNDER_NINES: readonly StoryEvent[] = [
  opening(
    "under-nines",
    "Eleven of them, and one whistle",
    ["coach", "captain"],
    { minAge: 29, minWeek: 3, maxWeek: 22 },
    [
      "The woman who trains the under-nines has broken her wrist. For a few weeks they need somebody on Wednesdays. Your manager looks round the canteen, and everybody else is suddenly eating.",
      ["coach", "One hour. They are eight years old. What can happen?"],
    ],
    [
      safe(
        "composure",
        "coach",
        "Go along and help with the cones",
        "I will carry things.",
        [
          "You put the cones out. They take them in again, one on each head.",
          "It rains, and three of them come.",
          "By the end they are all following you to the car.",
          "“Are you coming on Wednesday?” asks the smallest. It is the only thing that anybody has asked you all week.",
        ],
        always(later("nines-wednesday", 5)),
      ),
      bal(
        "charisma",
        "captain",
        "Take the whole session",
        "Give me the whistle. And you are coming with me.",
        [
          "Two are crying, one has gone home, and the captain is up a tree after the ball.",
          "They play, you shout, and nobody hears either of you.",
          "You throw away the plan after ten minutes, and it gets better.",
          "Somebody's grandfather says that he has not seen them this quiet since they were born.",
        ],
        {
          disaster: [morale(-2), later("nines-wednesday", 6)],
          setback: [later("nines-wednesday", 5)],
          success: [morale(4), later("nines-wednesday", 4)],
          triumph: [morale(7), later("nines-wednesday", 4)],
        },
      ),
      risky(
        "vision",
        "coach",
        "Let them train you",
        "You are the coaches today. What do I have to do?",
        [
          "They make you run until you have to sit down. They write it on the wall.",
          "They cannot agree, and there are eleven of them.",
          "They know every exercise that you do, and do your voice as well.",
          "They stop you. “You never look left,” says a boy with one shoe. He is right.",
        ],
        {
          disaster: [later("nines-wednesday", 5)],
          setback: [later("nines-wednesday", 5)],
          success: [morale(4), later("nines-wednesday", 4)],
          triumph: [xp("vision", 30), later("nines-wednesday", 4)],
        },
      ),
    ],
  ),
  chapter(
    "nines-wednesday",
    "The one who never gets the ball",
    ["coach"],
    [
      "There is a girl who runs to the right place every single time, and nobody ever passes to her. She does not complain. She runs back, and does it again.",
      ["coach", "I have two of those myself. Grown ones. If you find out how it is done, tell me."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Tell her that you have seen it",
        "You are always free. I see it.",
        [
          "She goes red, and hides behind the goal.",
          "“I know,” she says.",
          "Next Wednesday she calls for the ball. You had never heard her voice.",
          "Next Wednesday she calls for the ball in four languages.",
        ],
        always(later("nines-tournament", 6)),
      ),
      bal(
        "vision",
        "coach",
        "Make a rule that everybody has to touch the ball",
        "It only counts if all of you have had it.",
        [
          "They pass it to her as one hands over a wet cat.",
          "The match ends nought all, after an hour.",
          "They find her once, by accident, and she scores.",
          "They stop needing the rule. You try it on Friday with grown men, and it takes them longer.",
        ],
        paths([later("nines-tournament", 7)], [xp("vision", 15), later("nines-tournament", 5)]),
      ),
      risky(
        "charisma",
        "coach",
        "Swap her with the loudest one",
        "You shout, and you run. Today it is the other way round.",
        [
          "His father comes over the fence to discuss it.",
          "She will not shout. He cannot be quiet.",
          "He learns what it is like. He does not say so, but he passes.",
          "The two of them are best friends by the summer, and impossible to beat.",
        ],
        {
          disaster: [morale(-3), later("nines-tournament", 6)],
          setback: [later("nines-tournament", 6)],
          success: [morale(3), later("nines-tournament", 5)],
          triumph: [morale(7), later("nines-tournament", 5)],
        },
      ),
    ],
  ),
  chapter(
    "nines-tournament",
    "Eight o'clock on a Sunday",
    ["captain", "coach"],
    [
      "There is a tournament behind a supermarket. Twelve teams, one sausage stand, and a cup as big as a thumb. You have played in full stadiums, and you have not been this nervous for years.",
      ["captain", "I brought a flag. I do not know why. I am more nervous than on Saturdays."],
    ],
    [
      safe("composure", "coach", "Tell them to enjoy it", "Whoever laughs first gets a sausage.", [
        "They laugh so much that they lose all five.",
        "They come ninth. It is their best place ever.",
        "They do not win it. They think that they have.",
        "In the last match all eleven of them get the ball. Hers goes in off a pushchair, and it counts.",
      ]),
      bal(
        "charisma",
        "captain",
        "Shout from the first minute to the last",
        "LEFT! The OTHER left!",
        [
          "A mother asks you to be a little quieter. She has a baby.",
          "You are sent behind the rope by a referee of fourteen.",
          "You have no voice for two days, and no regrets.",
          "Behind you the whole first team has turned up, one after the other, shouting as well.",
        ],
        { disaster: [rep(-1)], success: [morale(6)], triumph: [morale(10), bond("captain", 5)] },
      ),
      risky(
        "vision",
        "coach",
        "Give her the armband",
        "You. You have seen everything all year. Now tell them.",
        [
          "It slides down to her ankle, and she cries.",
          "She holds on to it with one hand all morning.",
          "She points, and they go. She does not have to shout.",
          "Years from now somebody will ask her when it began, and she will say: behind a supermarket.",
        ],
        { success: [morale(7)], triumph: [morale(12), rep(3)] },
      ),
    ],
  ),
];

/** A house that is nearly finished. */
const THE_HOUSE: readonly StoryEvent[] = [
  opening(
    "the-plot",
    "A field with a view",
    ["parent", "agent"],
    { minAge: 28, minWeek: 5, maxWeek: 24 },
    [
      "Your parents have found a field. It has a view, a well, and a goat that comes with it. They would like you to build a house there, for later. They have already chosen where the table goes.",
      ["parent", "You do not have to live in it. You only have to know that it is there."],
    ],
    [
      safe(
        "composure",
        "agent",
        "Buy the field, and build nothing yet",
        "First the field. Then we will see.",
        [
          "The field belongs to three brothers, who do not speak to one another.",
          "It takes months. The goat does not wait for the papers.",
          "It is yours. You stand in it for ten minutes, and nobody rings you.",
          "It is yours. Your father has already put up a sign with your name and one spelling mistake.",
        ],
        always(later("house-wall", 10)),
      ),
      bal(
        "vision",
        "parent",
        "Draw it yourself first",
        "Give me a pencil. And something bigger than that.",
        [
          "It has no stairs. Everybody sees it but you.",
          "The architect holds it up to the light, and then the other way up.",
          "She keeps your kitchen and moves everything else.",
          "“Who drew this?” asks the architect. She wants to keep the drawing.",
        ],
        always(later("house-wall", 9)),
      ),
      risky(
        "charisma",
        "parent",
        "Let your cousin build it",
        "He says that he can do it for half.",
        [
          "He can do half of it. That is what he meant.",
          "He starts on Monday. He does not say which one.",
          "He sings while he works, and he works.",
          "He is good. He is truly good. The whole family has to say sorry to him at dinner.",
        ],
        {
          disaster: [morale(-4), later("house-wall", 8)],
          setback: [later("house-wall", 12)],
          success: [morale(3), later("house-wall", 8)],
          triumph: [morale(6), bond("parent", 5), later("house-wall", 7)],
        },
      ),
    ],
  ),
  chapter(
    "house-wall",
    "Forty centimetres",
    ["parent"],
    [
      "There is a wall. The neighbour says that it is forty centimetres on his side. He is eighty-one, he has a tape measure, and he has all day.",
      ["parent", "He had something against my father too. Do not mention the plum tree."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Move the wall",
        "Forty centimetres. All right. Take fifty.",
        [
          "Now it is sixty, he says.",
          "It costs you a month. He watches every stone.",
          "He nods. The next day there are eggs on your step.",
          "He nods, and shows you where the old well runs. Without him you would have built the kitchen on it.",
        ],
        always(later("house-key", 14)),
      ),
      bal(
        "charisma",
        "parent",
        "Sit down with him and a bottle",
        "Tell me about the plum tree.",
        [
          "He tells you. It takes until dark, and now you are on his side.",
          "He does not drink. He holds up the tape measure.",
          "By the second glass it is thirty centimetres, and by the third it is none.",
          "Your father joins you. They have not sat at one table for forty years. Somebody cries, and it is not over a wall.",
        ],
        {
          disaster: [bond("parent", -5), later("house-key", 16)],
          setback: [later("house-key", 16)],
          success: [morale(4), later("house-key", 12)],
          triumph: [morale(8), bond("parent", 8), later("house-key", 12)],
        },
      ),
      risky(
        "composure",
        "parent",
        "Measure it again, with a lawyer",
        "I will accept whatever the paper says.",
        [
          "It is forty-four, says the paper.",
          "The paper is from 1931, and there is a coffee stain on the wall.",
          "He is wrong by a metre. He folds the tape measure and goes in.",
          "He is wrong by a metre, and you leave the wall where it is all the same. He takes off his hat.",
        ],
        {
          disaster: [morale(-5), later("house-key", 18)],
          setback: [later("house-key", 18)],
          success: [later("house-key", 12)],
          triumph: [morale(6), later("house-key", 12)],
        },
      ),
    ],
  ),
  chapter(
    "house-key",
    "It smells of paint",
    ["parent", "sibling"],
    [
      "The door sticks, and there is no light in the hall, but it is a house. Your mother has walked through every room and has not said anything yet. That has never happened before.",
      ["sibling", "I have chosen a room. It is the one with your name on the door."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Sleep there, on the floor",
        "Only tonight. Without furniture.",
        [
          "It rains in. Only over you.",
          "The goat gets in. It knows the house better than you do.",
          "In the morning there is sun on a wall that you had drawn with a pencil.",
          "In the night you hear your parents laughing two rooms away, like people of twenty.",
        ],
        { success: [morale(5)], triumph: [morale(10)] },
      ),
      bal(
        "charisma",
        "parent",
        "Give them the key",
        "It is not for later. It is for you. For now.",
        [
          "“We have a house,” your father says, and goes out to look at the car.",
          "They say that they will think about it. They have already packed.",
          "Your mother puts the key in her pocket, and keeps her hand on it all evening.",
          "They dance in the kitchen, without music. You go and stand outside for a while.",
        ],
        {
          disaster: [morale(-3)],
          success: [morale(6), bond("parent", 8)],
          triumph: [morale(12), bond("parent", 15)],
        },
      ),
      risky(
        "vision",
        "sibling",
        "Open it in the summer to children from the city",
        "There are nine rooms. I only sleep in one of them at a time.",
        [
          "It is a good idea with eleven forms, and it stops at the third.",
          "It will take another year, and another bathroom.",
          "In July there are twelve of them, and one goat that has lost its patience.",
          "In July there are twelve, and the neighbour teaches them to climb the plum tree.",
        ],
        { success: [morale(7), rep(4)], triumph: [morale(11), rep(7)] },
      ),
    ],
  ),
];

/** Three doors that could be the next one. Nobody asks you to stop yet. */
const WHAT_NEXT: readonly StoryEvent[] = [
  opening(
    "what-next",
    "The other side of the table",
    ["agent", "coach"],
    { minAge: 32, minWeek: 6, maxWeek: 26 },
    [
      "Your agent has drawn a line down the middle of a page. On the left is what you do now. The right side is empty, and {agent:he} pushes the page over to you with a pencil.",
      [
        "agent",
        "I do not say now. I say: some day. And I would rather that we had talked about it once.",
      ],
    ],
    [
      safe(
        "composure",
        "agent",
        "Leave it empty, and keep the page",
        "Ask me again in a month or two.",
        [
          "{agent:He} asks you again on Thursday.",
          "The page stays in the car, and goes yellow.",
          "You write one word on it at home, and tell nobody.",
          "You write one word on it at home. In the morning somebody has written “yes” under it.",
        ],
        always(later("next-bench", 7)),
      ),
      bal(
        "vision",
        "coach",
        "Ask your manager to let you sit in on his meetings",
        "I will not say anything. I would only like to see how you do it.",
        [
          "You say something in the first one.",
          "It is mostly about buses.",
          "You had no idea that so much was done before anybody kicks a ball.",
          "In the third one he turns round: “And you? What would you do?” The room waits.",
        ],
        paths([later("next-bench", 8)], [xp("vision", 20), later("next-bench", 6)]),
      ),
      risky(
        "charisma",
        "agent",
        "Say yes to an evening on television",
        "One match. If I hate it, I never go back.",
        [
          "You say what you think about a friend, and he is watching.",
          "The make-up itches, and you agree with everybody.",
          "You explain one goal with four sugar cubes. Your phone does not stop.",
          "They keep the sugar cubes. They have put them in a glass case.",
        ],
        {
          disaster: [rep(-3), later("next-studio", 9)],
          setback: [later("next-bench", 7)],
          success: [rep(4), later("next-studio", 8)],
          triumph: [rep(7), later("next-studio", 7)],
        },
      ),
    ],
  ),
  chapter(
    "next-bench",
    "Twenty minutes with the whistle",
    ["coach", "captain"],
    [
      "On Tuesday your manager hands you his whistle and goes to sit in the stand. Twenty minutes. Your own team-mates stand in front of you with their arms crossed, and enjoy it enormously.",
      ["captain", "Sir? My mother wrote me a note, sir."],
    ],
    [
      safe("composure", "coach", "Do an exercise that they all know", "The usual. Two teams. Go.", [
        "They know it so well that nobody does it.",
        "It goes by. Your manager looks at his watch.",
        "It is quick and it is clean, and nobody makes a joke.",
        "You stop it once, and move one man by two metres. Your manager stands up in the stand.",
      ]),
      bal(
        "vision",
        "captain",
        "Show them something that you worked out yourself",
        "It has a name. The name is not important.",
        [
          "It needs twelve players. You count again.",
          "They understand it in the nineteenth minute.",
          "It works on the third try, and they want a fourth.",
          "Your manager writes it down. In his notebook it has your name on it.",
        ],
        { success: [xp("vision", 20), rep(2)], triumph: [xp("vision", 35), rep(4)] },
      ),
      risky(
        "charisma",
        "captain",
        "Leave out your best friend for being late",
        "It was two minutes. I counted.",
        [
          "He goes home. Somebody has to ring him, and it is you.",
          "He laughs. Then he sees that you mean it, and nobody enjoys the rest.",
          "He stands behind the goal for twenty minutes, and brings you a coffee after.",
          "“Good,” says your manager, quietly. “That is the only part that I could not have taught you.”",
        ],
        {
          disaster: [morale(-5)],
          success: [xp("charisma", 20)],
          triumph: [xp("charisma", 35), bond("coach", 8)],
        },
      ),
    ],
    { same: ["coach"] },
  ),
  chapter(
    "next-studio",
    "Red light",
    ["journalist", "captain"],
    [
      "They want you back in the studio, and this time the match is about a man who shared a room with you for a year. He has had the worst evening of his life, and there are nine cameras.",
      [
        "journalist",
        "You can say it kindly. But you do have to say it. That is the job, and I am sorry.",
      ],
    ],
    [
      safe(
        "composure",
        "journalist",
        "Talk about the team, not about him",
        "It is never one man.",
        [
          "“So you will not say it?” They show it again, in slow motion.",
          "You say “we have to be honest” three times, and then you are not.",
          "He sends you a message afterwards: “Thank you. I know what you did.”",
          "You explain what went wrong ten seconds before. In the end nobody looks at him any more.",
        ],
      ),
      bal(
        "vision",
        "journalist",
        "Say what he should have done",
        "He looks at the ball. There. One look over the shoulder, and it is nothing.",
        [
          "He hears it with his family, on a sofa. He does not answer for a month.",
          "You are right, and it does not feel like it.",
          "He rings the next day. “Which shoulder?”",
          "Two hundred coaches write to ask if they may use it.",
        ],
        { disaster: [morale(-5)], success: [rep(4)], triumph: [rep(7), xp("vision", 20)] },
      ),
      risky(
        "charisma",
        "captain",
        "Tell them about your own worst evening",
        "I can beat that. Do you have the tape from when I was twenty?",
        [
          "They have it. They show it for the rest of the week.",
          "They have not got it, and have to go to the advertisements.",
          "He watches it at home, and laughs for the first time that night.",
          "The studio goes quiet. Afterwards people do not talk about his mistake, but about yours, and you do not mind.",
        ],
        { disaster: [rep(-3)], success: [morale(6), rep(3)], triumph: [morale(9), rep(7)] },
      ),
    ],
  ),
];

const MOMENTS: readonly StoryEvent[] = [
  moment(
    "late-loan-boy-call",
    "Do you have a minute?",
    ["friend"],
    { minAge: 30, minWeek: 6 },
    [
      "A boy you hardly know rings you at eleven at night. He is on loan four hours away, he is on the bench, and he is sitting in a bath without water because it is the only place where nobody hears him.",
      [
        "friend",
        "He asked me for your number. He said: he looks like somebody who does not laugh at things.",
      ],
    ],
    [
      safe("composure", "friend", "Listen until he has finished", "I have as long as you like.", [
        "Your battery goes. You find the charger too late.",
        "He says that it was nothing, and sorry.",
        "He talks for an hour, and then he turns the water on.",
        "He rings again the next week, and it is about a girl. That is a good sign.",
      ]),
      bal(
        "charisma",
        "friend",
        "Tell him about your own first winter away",
        "I once ate the same soup for eleven days.",
        [
          "It was a different time, he says, and he is right.",
          "He is polite. You hear him yawn.",
          "“Eleven days?” he says. You can hear that he is out of the bath.",
          "He has written “soup” inside his boots. You see it on television.",
        ],
        { success: [morale(4)], triumph: [morale(8)] },
      ),
      risky(
        "vision",
        "friend",
        "Drive there on your day off",
        "Send me the address. And clean that bath.",
        [
          "He is embarrassed, and the others see it.",
          "You sit in a café, and both of you look at your phones.",
          "You kick a ball against a wall with him for an hour.",
          "His manager sees who is standing by the fence, and looks at the boy again.",
        ],
        { success: [morale(6)], triumph: [morale(8), rep(3)] },
      ),
    ],
  ),
  moment(
    "late-young-doctorate",
    "He was born after you",
    ["coach", "captain"],
    { minAge: 34, minWeek: 5, maxWeek: 30 },
    [
      "The new fitness coach is twenty-six. He has a tablet, a doctorate and a plan for your ankles. He calls you “sir”, and then he tells you that you have been running wrongly for thirty years.",
      ["captain", "He told me that I breathe too much. What does one say to that?"],
    ],
    [
      safe(
        "composure",
        "coach",
        "Do what he says for a month",
        "Show me again. Slowly.",
        [
          "You think about every step, and trip over a line.",
          "You feel nothing, except silly.",
          "Your calves have stopped hurting. You do not tell him yet.",
          "Your calves have stopped hurting. You tell him, in front of everybody, and he does not know where to look.",
        ],
        { success: [morale(3)], triumph: [morale(6), xp("pace", 20)] },
      ),
      bal(
        "vision",
        "captain",
        "Make him run next to you",
        "Come. Explain it to me while we go.",
        [
          "He explains it without any trouble. It is you who cannot answer.",
          "He runs beautifully, and has nothing left for talking.",
          "After four laps the two of you agree on half of it.",
          "After four laps he crosses something out on the tablet. “They did not have you in the study,” he says.",
        ],
        { success: [xp("pace", 15)], triumph: [xp("pace", 30)] },
      ),
      risky(
        "charisma",
        "coach",
        "Bet him that your way is better",
        "The loser cleans boots. All the boots.",
        [
          "You clean boots. There are sixty of them.",
          "It is a draw. You clean thirty each, and he is good at it.",
          "He cleans boots, and you help him with the last ten.",
          "He cleans boots, and asks you about the matches in which you wore them. He writes it all down.",
        ],
        { disaster: [morale(-3)], success: [morale(5)], triumph: [morale(8)] },
      ),
    ],
  ),
  moment(
    "late-father-stops-driving",
    "They would rather take the train",
    ["parent"],
    { minAge: 31, minWeek: 8 },
    [
      "Your parents always came to your matches by car. Today they would rather take the train. It is said to the window, very lightly. You have seen the scratch along the door.",
      [
        "parent",
        "The lights are too bright at night now. It is the lights. They have changed the lights.",
      ],
    ],
    [
      safe(
        "composure",
        "parent",
        "Say that the train is quicker anyway",
        "And there is coffee on it.",
        [
          "“I am not an idiot,” you hear.",
          "Nobody says anything until the station.",
          "There is a timetable on the kitchen table. It has been there for weeks.",
          "They make friends with half of the train. Before long they have a carriage of their own.",
        ],
        { success: [bond("parent", 4)], triumph: [bond("parent", 7), morale(5)] },
      ),
      bal(
        "charisma",
        "parent",
        "Fetch them yourself",
        "I will be there at nine. We can listen to your terrible music.",
        [
          "You are late, and they have set off on foot.",
          "You are told how to drive, for two hours.",
          "There is snoring from the back seat on the way home, and you drive more slowly.",
          "Somewhere in the dark you hear why they never missed one.",
        ],
        { success: [bond("parent", 6), morale(4)], triumph: [bond("parent", 12), morale(9)] },
      ),
      risky(
        "composure",
        "parent",
        "Ask for an appointment with an eye doctor",
        "It is not the lights. You know that.",
        [
          "The car is gone for the whole afternoon, to prove it.",
          "“Some day,” you hear. You both know when.",
          "It is a small operation. “Has that tree always been there?”",
          "It is a small operation. At the next match your phone rings from the stand: “Your laces are undone.” They are.",
        ],
        {
          disaster: [bond("parent", -5)],
          success: [morale(5)],
          triumph: [morale(9), bond("parent", 6)],
        },
      ),
    ],
  ),
  moment(
    "late-legs-half-pitch",
    "Ten metres deeper",
    ["coach"],
    { minAge: 32, minWeek: 8, positions: ["ST", "LW", "RW", "CAM", "CM"] },
    [
      "Your manager moves a small magnet on the board. It is you. He moves it back by ten metres, and does not let go of it straight away.",
      [
        "coach",
        "There you see everything. You do not have to run so far to see it. It is not a step back. Well. It is ten.",
      ],
    ],
    [
      safe(
        "vision",
        "coach",
        "Try it in training",
        "Ten metres. I will count them.",
        [
          "You keep wandering forward, like a dog that knows the way home.",
          "You see everything, and get to none of it.",
          "You have more time than you have had for years.",
          "You play one pass that goes through three men, and the magnet stays where it is.",
        ],
        { success: [xp("vision", 15)], triumph: [xp("vision", 30)] },
      ),
      bal(
        "charisma",
        "coach",
        "Ask him to keep it between the two of you",
        "I will do it. But let me tell them myself.",
        [
          "It is in the newspaper on Thursday, with a drawing.",
          "Everybody can see a magnet.",
          "You say it at breakfast. “About time,” says somebody, and passes you the bread.",
          "You say it at breakfast, and the young one who will take your place forgets to eat.",
        ],
        { disaster: [morale(-4)], success: [morale(4)], triumph: [morale(7), bond("coach", 5)] },
      ),
      risky(
        "pace",
        "coach",
        "Take the magnet and put it back",
        "Give me a month. Then you may move it.",
        [
          "He moves it after a week. This time he does not explain.",
          "You run yourself empty, and he watches with his hands in his pockets.",
          "You get your month, and half of another one.",
          "He throws the magnet into the bin. “I needed to see that,” he says.",
        ],
        {
          disaster: [bond("coach", -6), morale(-4)],
          success: [xp("pace", 20)],
          triumph: [xp("pace", 35), morale(6)],
        },
      ),
    ],
    4,
  ),
  moment(
    "late-album",
    "Page nine, top left",
    ["buddy", "sibling"],
    { minAge: 28, minWeek: 4 },
    [
      "You are in the sticker album, on page nine, top left. A boy in your street has everybody but you. He rings the bell and offers you two goalkeepers.",
      [
        "buddy",
        "You have been a sticker for years. In our street we used to swap you for a broken yo-yo.",
      ],
    ],
    [
      safe(
        "composure",
        "buddy",
        "Buy packets until you find yourself",
        "Forty. No, make it sixty.",
        [
          "You have eleven of the same left back, and not one of you.",
          "The kiosk is out of them. The man asks if you are all right.",
          "You are in the fifty-eighth. You look tired in it.",
          "You are in the first one. You keep the other fifty-nine for him.",
        ],
      ),
      bal(
        "charisma",
        "buddy",
        "Take the two goalkeepers and stand on the page",
        "Hold the book. I will put my face on it.",
        [
          "You tear page nine.",
          "He looks from you to the space. You do not fit.",
          "He draws round your thumb and writes your name in it.",
          "It hangs in the kiosk now: the only album in the country with a real thumb.",
        ],
        { success: [morale(5)], triumph: [morale(8), rep(2)] },
      ),
      risky(
        "charisma",
        "sibling",
        "Complain about the photograph",
        "Who chose that one? I have my eyes closed.",
        [
          "Next year they use a drawing.",
          "They answer that it was the best of forty.",
          "They send you a hundred of a better one. The whole street has you now.",
          "They ask you to choose the photograph for everybody at the club. It is a week of absolute power.",
        ],
        { disaster: [morale(-2)], success: [morale(4)], triumph: [morale(8)] },
      ),
    ],
  ),
  moment(
    "late-old-boots",
    "Size 38",
    ["parent2", "sibling"],
    { minAge: 27, minWeek: 10 },
    [
      "In a box in the cellar are your first boots. Size 38, one lace missing, the sole tied on with wire. Somebody in the family has wanted to throw them away for ten years.",
      ["parent2", "The wire was mine. It was from the kitchen lamp. We ate in the dark that week."],
    ],
    [
      safe(
        "composure",
        "parent2",
        "Put them on the shelf at home",
        "Next to the cups. No, in front of them.",
        [
          "They smell. They smell a great deal.",
          "The cleaner throws them out, and you fish them out again.",
          "Visitors look at the cups. You look at the boots.",
          "Visitors ask about them first now. You have got better at telling it.",
        ],
      ),
      bal(
        "charisma",
        "parent2",
        "Buy a new lamp",
        "The biggest that they have. With a switch on the wall.",
        [
          "It is far too big. They eat with sunglasses on.",
          "“We have a lamp,” says your mother.",
          "The whole family comes to see it switched on.",
          "Your mother switches it on and off eleven times, and has to sit down.",
        ],
        { success: [bond("parent2", 6), morale(3)], triumph: [bond("parent2", 10), morale(7)] },
      ),
      risky(
        "vision",
        "sibling",
        "Give away a pair for every one you wear out",
        "Size 38. There must be somebody with size 38.",
        [
          "The maker sends two hundred left ones.",
          "It starts well, and gets stuck in customs.",
          "By the summer there is a whole club in new boots, and one of them writes to you.",
          "By the summer it is a thousand pairs. In each of them is a small piece of wire.",
        ],
        { success: [rep(4), morale(4)], triumph: [rep(8), morale(7)] },
      ),
    ],
  ),
  moment(
    "late-silence",
    "Nobody whistles any more",
    ["captain", "journalist"],
    { minAge: 33, minWeek: 12 },
    [
      "Away from home they used to whistle at you from the first minute. In the last few matches they have clapped. Politely, the way people clap for a good piano.",
      ["captain", "They clapped for me too, last year. I nearly went into the stand."],
    ],
    [
      safe("composure", "captain", "Clap back", "Thank you. Very kind.", [
        "It looks as if you were saying goodbye, and by Monday it is in the paper.",
        "They clap again. It could go on for ever.",
        "An old man in the front row lifts his hat.",
        "An old man in the front row lifts his hat. You used to hate each other, he and you, for years.",
      ]),
      bal(
        "technique",
        "captain",
        "Give them a reason to whistle",
        "I will be nice when I am dead.",
        [
          "You try something clever, and they clap that too.",
          "Somebody whistles. It was for the referee.",
          "By half-time the whole corner is on its feet, and it is not to clap.",
          "They whistle until the final whistle. You have not felt this young since you were.",
        ],
        { disaster: [morale(-3)], success: [morale(6)], triumph: [morale(10)] },
      ),
      risky(
        "charisma",
        "journalist",
        "Write them an open letter",
        "Dear corner F. We need to talk.",
        [
          "They answer. All of them.",
          "The paper cuts it to four lines, and the jokes were in the others.",
          "On Saturday there is a banner: WE STILL DO NOT LIKE YOU. You could kiss them.",
          "It is read out in both dressing rooms. Corner F has it on a shirt.",
        ],
        { disaster: [rep(-3)], success: [rep(4), morale(5)], triumph: [rep(7), morale(8)] },
      ),
    ],
  ),
  moment(
    "late-doctor-map",
    "A map of you",
    ["coach", "parent"],
    { minAge: 30, minWeek: 5, maxWeek: 20 },
    [
      "The club doctor has printed out a small paper man, and put a cross everywhere that something has happened. It is you. There is not much paper left.",
      ["coach", "I had one of those. In the end they took a second sheet for the left leg."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Go through it with the doctor, cross by cross",
        "This one I do not even remember.",
        [
          "You had forgotten how much it hurt. Now you have not.",
          "It takes the whole afternoon, and ends with a cream.",
          "Two of the crosses belong together. Nobody had seen it.",
          "Two of the crosses belong together. After three weeks you get out of bed without a noise.",
        ],
        { success: [morale(4)], triumph: [morale(7), xp("strength", 20)] },
      ),
      bal(
        "strength",
        "coach",
        "Start each morning an hour earlier",
        "Which one shall we begin with?",
        [
          "You add a cross.",
          "It helps the knee and annoys the back.",
          "Before long you warm up faster than the young ones.",
          "Before long there are four of them in there with you, and the oldest is twenty.",
        ],
        { disaster: [morale(-4)], success: [xp("strength", 20)], triumph: [xp("strength", 35)] },
      ),
      risky(
        "composure",
        "parent",
        "Hang the paper man on the fridge",
        "It is a good likeness.",
        [
          "Your mother sees it, and does not sleep.",
          "Somebody writes “milk” on it.",
          "You look at it every morning, and eat your breakfast like a grown man.",
          "Your family adds their own crosses: “first day at school”, “that girl from the bakery”. Now it is a map of you.",
        ],
        {
          disaster: [bond("parent", -4)],
          success: [morale(4)],
          triumph: [morale(8), bond("parent", 4)],
        },
      ),
    ],
  ),
  moment(
    "late-number-question",
    "Somebody has asked for your number",
    ["captain", "coach"],
    { minAge: 32, minWeek: 1, maxWeek: 8, minYearsHere: 2 },
    [
      "The kit room door is open, and you hear it by accident. The new boy has asked for your number. Not now. For afterwards. He wanted to know if there was a list.",
      ["captain", "At least he asked. I just took mine out of the washing."],
    ],
    [
      safe(
        "composure",
        "captain",
        "Go in, and pretend that you heard nothing",
        "Is there any tape?",
        [
          "Everybody in there turns the same shade of red.",
          "There is no tape.",
          "He carries your bag all week, and does not say why.",
          "He tells you himself at lunch. It takes him until the pudding.",
        ],
      ),
      bal(
        "charisma",
        "captain",
        "Tell him what the number costs",
        "It is not free. Sit down.",
        [
          "You frighten him, and he takes ninety-nine.",
          "He writes down “two hundred matches” and asks if training counts.",
          "He pays the first part at once: he is there before you the next day.",
          "He pays the first part at once. In your last season he will have paid it off, he says. He has worked it out.",
        ],
        { success: [morale(4)], triumph: [morale(8)] },
      ),
      risky(
        "vision",
        "coach",
        "Wear another one, and give him yours today",
        "Take it. Before I think about it.",
        [
          "He plays as if the shirt were made of lead.",
          "There are rules about numbers. It has to wait until the summer, and now everybody knows.",
          "He sleeps in it. His mother sends you a photograph.",
          "The ground gets up when they see it on his back, and then they turn round and look for you.",
        ],
        {
          disaster: [morale(-5), shirt("given")],
          success: [morale(6), rep(2), shirt("given")],
          triumph: [morale(10), rep(5), shirt("given")],
        },
      ),
    ],
  ),
  moment(
    "late-quiz",
    "Which of these four",
    ["buddy", "friend"],
    { minAge: 27, minWeek: 6 },
    [
      "You are lying on the sofa when the quiz on television asks for the name of a footballer. There are four answers, and the third one is you. It is for thirty-two thousand.",
      ["buddy", "PUT ON THE TELEVISION. PUT IT ON. YOU ARE ANSWER C."],
    ],
    [
      safe("composure", "friend", "Hold your breath", "Take C. Take it. Take C.", [
        "“Definitely not C,” she says.",
        "The advertisements come, and then the news.",
        "She uses her last joker. Seventy-one per cent of the hall knows you.",
        "“C,” she says at once. “My husband never talks about anything else.”",
      ]),
      bal(
        "charisma",
        "buddy",
        "Try to get through on the telephone",
        "Hello? It is about answer C. I AM answer C.",
        [
          "It was recorded weeks ago.",
          "You are number eleven in the queue.",
          "They put you on the air for four seconds. She drops her glasses.",
          "They put you on the air. The presenter asks whether you would like to be the joker next week.",
        ],
        { success: [rep(2), morale(4)], triumph: [rep(5), morale(7)] },
      ),
      risky(
        "vision",
        "friend",
        "Apply for the show yourself",
        "I know a lot. About some things.",
        [
          "You go out at the second question. It is about football.",
          "They take a goalkeeper instead. He knows about whales.",
          "You win enough for a new roof on the old gym at your school.",
          "You win enough for the roof, and stop before the last question. You had known the answer.",
        ],
        {
          disaster: [morale(-4), rep(-2)],
          success: [rep(4), morale(4)],
          triumph: [rep(7), morale(8)],
        },
      ),
    ],
  ),
];

export const LATE: readonly StoryEvent[] = [...UNDER_NINES, ...THE_HOUSE, ...WHAT_NEXT, ...MOMENTS];
