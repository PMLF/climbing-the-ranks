import type { StoryEvent } from "../events";
import { PRESEASON } from "../preseason";
import { bal, bond, injury, moment, morale, risky, safe, tag, xp } from "../stories/build";

/** Meeting the manager. */
export const MANAGER: readonly StoryEvent[] = [
  PRESEASON[1] as StoryEvent,
  moment(
    "pre-walk",
    "Twice round the pitch",
    ["coach"],
    {},
    [
      "{coach} walks round the pitch twice every morning, whatever the weather. Anybody who wants to talk to him has to keep up. This morning he waved at you to come.",
      ["coach", "Two laps. Most people run out of things to say on the first."],
    ],
    [
      safe("composure", "coach", "Walk, and wait for him to start", "Morning, boss.", [
        "He never does start. Two laps is a long way in silence.",
        "He says that the grass is too long. You agree about the grass.",
        "On the second lap he tells you what he needs from somebody in your position.",
        "On the third lap he tells you why he took you. There is not normally a third lap.",
      ]),
      bal(
        "charisma",
        "coach",
        "Ask him why he stayed in football",
        "What keeps you out here in the rain?",
        [
          "“The contract,” he says, and walks faster.",
          "He looks at you sideways. “Ask me in May.”",
          "He points at a corner of the ground, and tells you about one goal there, long ago.",
          "It takes him both laps to answer. At the end he looks surprised that he did.",
        ],
      ),
      risky(
        "vision",
        "coach",
        "Tell him what you would change",
        "I watched the last three matches. Can I say something?",
        [
          "You get one player's name wrong and one score. He finishes the walk without you.",
          "“Three matches,” he says. “I have watched four hundred.”",
          "He does not agree. He does slow down, to tell you why.",
          "He stops walking. “My assistant has been telling me that since March.”",
        ],
        { triumph: [tag("coach-backer")], disaster: [tag("coach-doubts")] },
      ),
    ],
  ),
  moment(
    "pre-tape",
    "Forty seconds of film",
    ["coach"],
    {},
    [
      "The blinds are down. On the screen is a match you had hoped nobody filmed. {coach} has stopped it at the worst part.",
      ["coach", "I have watched this eleven times. Talk me through it."],
    ],
    [
      safe("composure", "coach", "Own the mistake", "I was late. I had stopped looking.", [
        "He plays it again, and again, and lets you listen to yourself.",
        "“Yes,” he says. That is the whole meeting.",
        "“Most of them tell me about the referee.” He turns it off.",
        "He lets it run on. Ten seconds later you win the ball back. “That is why you are here.”",
      ]),
      bal(
        "vision",
        "coach",
        "Show him where it really went wrong",
        "Go back a bit. There. That is where it starts.",
        [
          "You blame a team-mate without meaning to, and he notices.",
          "He goes back. He does not see it.",
          "He goes back, and sees it. “All right,” he says.",
          "He hands you the remote control, and does not ask for it back until lunch.",
        ],
        { triumph: [xp("vision", 8)] },
      ),
      risky(
        "charisma",
        "coach",
        "Ask what he was doing at 17",
        "Is there any film of you at my age, boss?",
        [
          "The lights come on. “Out.”",
          "“There is not. Lucky for me. Sit down.”",
          "He snorts. “There is one. Nobody is ever going to see it.”",
          "He puts it on. He falls over the ball in it. You are both late for training.",
        ],
        { triumph: [tag("coach-backer")], disaster: [tag("coach-doubts")] },
      ),
    ],
  ),
  moment(
    "pre-cones",
    "An hour too early",
    ["coach"],
    {},
    [
      "You are an hour early, and there is one man on the grass, putting out cones in the drizzle. You take him for the groundsman until he turns round.",
      ["coach", "Nine metres apart. Not ten. Take a stack."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Take a stack and get on with it",
        "(You count nine steps.)",
        [
          "Yours are at ten. He walks along behind you and moves every one.",
          "You finish your line. He has finished four.",
          "“Straight,” he says, looking down the line. From him that seems to be a lot.",
          "He tells you what every cone is for. When the others arrive, you are the only one who knows.",
        ],
        { triumph: [xp("vision", 6)] },
      ),
      bal(
        "vision",
        "coach",
        "Ask why nine and not ten",
        "What happens at ten?",
        [
          "“At ten you ask questions, and I get wet.”",
          "“You will see.” You do not see.",
          "“At ten there is time to think. On Saturdays there isn't.”",
          "He sets one square at ten and one at nine, and has you try both. You never forget it.",
        ],
        { triumph: [xp("technique", 6)] },
      ),
      risky(
        "technique",
        "coach",
        "Ask for a ball and show him",
        "They are out now. Shall we see if they work?",
        [
          "You take out six cones in one run. He puts them back without looking at you.",
          "“When the others come,” he says. “You are not special yet.”",
          "Through all of them, twice. He goes on pretending to count.",
          "He throws his jacket down and defends. He is not young, and he does not let you win.",
        ],
        { triumph: [tag("coach-backer")], disaster: [tag("coach-doubts")] },
      ),
    ],
  ),
  moment(
    "pre-canteen",
    "The only free chair",
    ["coach", "friend"],
    {},
    [
      "There is one free chair in the canteen, and it is opposite {coach}. The whole room has seen it before you do.",
      ["friend", "(quietly) Nobody sits there. Oh. You are sitting there."],
      ["coach", "Eat. It gets cold."],
    ],
    [
      safe("composure", "coach", "Eat, and let him do the talking", "Thank you, boss.", [
        "He does not talk. Neither do you. It is a very long bowl of soup.",
        "He reads his paper. You learn that he does the crossword in pen.",
        "Halfway through the plate he starts to tell you how he wants things done here.",
        "He draws his whole midfield in salt and pepper, and asks where you would stand.",
      ]),
      bal(
        "charisma",
        "coach",
        "Ask him about something other than football",
        "Four down is “lighthouse”, I think.",
        [
          "It is not “lighthouse”. He has written it in, in pen.",
          "“I had it,” he says. He had not.",
          "It fits. He passes the paper round so that you can both see.",
          "From then on the crossword is on that table every Thursday, with one clue left for you.",
        ],
      ),
      risky(
        "charisma",
        "coach",
        "Ask him what you must do to play",
        "What would get me into your team?",
        [
          "“Do not ask me that with my mouth full.” The next table hears every word.",
          "“Time,” he says, and picks up his tray.",
          "He puts down his fork, and gives you three things. You write them on a napkin.",
          "He gives you three things. By Friday you have done two, and he has noticed both.",
        ],
        { triumph: [tag("coach-backer")], disaster: [tag("coach-doubts")] },
      ),
    ],
  ),
];

/** The captain and a team-mate who becomes a friend. */
export const DRESSING_ROOM: readonly StoryEvent[] = [
  PRESEASON[2] as StoryEvent,
  moment(
    "pre-song",
    "Up on the chair",
    ["captain", "friend"],
    {},
    [
      "Dinner is over, and nobody is leaving. Somebody puts a chair in the middle of the room, and twenty-four players look at you.",
      ["captain", "Everybody sings. I sang. He sang, and we still have not recovered."],
      ["friend", "Pick something short. Trust me."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Sing something short that everyone knows",
        "All right. Join in if you know it.",
        [
          "You start too high. There is no way down from there.",
          "They clap politely, which is worse than the whistling.",
          "By the second line half the room is singing with you.",
          "The kitchen staff come out to join in. {friend} takes the second verse.",
        ],
      ),
      bal("charisma", "captain", "Sing the song from home", "You will not know this one.", [
        "They do not know it. It has seven verses. You sing five.",
        "Silence, then one kind person claps.",
        "It goes quiet, the good sort. {captain} asks you what the words mean.",
        "They make you teach it to them. By August it is what they sing on the bus.",
      ]),
      risky(
        "charisma",
        "captain",
        "Get the captain up there with you",
        "It is a duet, this one. Skipper?",
        [
          "He does not move. You sing a duet on your own, both parts.",
          "He shakes his head, and the room lets you know what it thinks.",
          "He gets up. He is dreadful, and does not care.",
          "He knows every word and has moves. Nobody at {club} had any idea.",
        ],
        { triumph: [tag("dressing-room-friend")], disaster: [tag("captain-grudge")] },
      ),
    ],
  ),
  moment(
    "pre-number",
    "The last shirt on the rail",
    ["captain", "friend"],
    {},
    [
      "The numbers go by who has been here longest. By the time it is your turn there is one shirt left on the rail, and nobody will say why.",
      ["friend", "Three players have had that one. All three did their knees."],
      ["captain", "It is a shirt. Put it on, or do not."],
    ],
    [
      safe("composure", "friend", "Put it on without a fuss", "It fits. That is all I need.", [
        "It does not fit. You spend the photograph holding your stomach in.",
        "You put it on. The room makes the noise of a knee.",
        "It fits, and the subject is closed.",
        "{friend} hands you a pen. He has made you write “four” on the label, under the other three.",
      ]),
      bal(
        "charisma",
        "captain",
        "Ask the captain who wore it before",
        "What were they like, the three of them?",
        [
          "One of them was his best friend. You should not have asked it in front of everybody.",
          "“Good players,” he says, and goes to find his boots.",
          "He tells you about the last one, properly. The room goes quiet for it.",
          "That night he rings the last one, and puts you on. “Look after it,” says the voice.",
        ],
      ),
      risky(
        "charisma",
        "captain",
        "Ask the captain for his number",
        "What about yours, skipper, when you are done with it?",
        [
          "Nobody laughs. You have found the one thing he does not joke about.",
          "“In a box,” he says. “With me in it.”",
          "He holds his shirt out to you, and pulls it away. The room enjoys that very much.",
          "He laughs, and writes your name inside the collar of his own. “When I am done. Not before.”",
        ],
        { triumph: [tag("dressing-room-friend")], disaster: [tag("captain-grudge")] },
      ),
    ],
  ),
  moment(
    "pre-lift",
    "Four in a small car",
    ["friend", "captain"],
    {},
    [
      "You have no car, so you are given a seat in {captain}'s, which is older than you are. {friend} has the front one, and has no plans to give it up.",
      ["friend", "The window does not close. The door does not open. Otherwise it is perfect."],
      ["captain", "Ten past seven, every day. Eleven minutes past, and we have gone."],
    ],
    [
      safe("composure", "captain", "Be on the corner at seven", "I will be there before you.", [
        "Wrong corner. They drive past you, and somebody waves.",
        "You are there at seven. They come at twenty past.",
        "Every morning you are there first. By Thursday there is a coffee waiting for you in the car.",
        "On Friday {captain} tells {friend} to get in the back. The front is yours for the week.",
      ]),
      bal("charisma", "captain", "Offer to pay for petrol", "Let me give you something for it.", [
        "You put the wrong sort in. It is a very quiet morning.",
        "“You are on less than I am,” he says. “Keep it.”",
        "He takes it, and shows you every short cut in town.",
        "He will not take it. So you mend the window instead, with tape, and are a hero for a month.",
      ]),
      risky(
        "charisma",
        "captain",
        "Take charge of the music",
        "Who chose this? Pass me the phone.",
        [
          "He chose it. You walk home that evening.",
          "He lets you have one song, and talks all the way through it.",
          "Nobody turns it off. {captain}'s fingers are moving on the wheel, and he knows that you have seen it.",
          "It comes on again in the dressing room on Saturday. {captain} put it on.",
        ],
        { triumph: [tag("dressing-room-friend")], disaster: [tag("captain-grudge")] },
      ),
    ],
  ),
  moment(
    "pre-bus",
    "The back of the bus",
    ["captain", "friend"],
    {},
    [
      "Five hours to the training camp, and the seats were shared out years ago. The only one free is at the very back, with the cards and the noise.",
      ["captain", "Can you play? Doesn't matter. Sit."],
      ["friend", "Whatever he tells you about the rules, there are other rules."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Watch a few hands first",
        "I will watch. Deal me in later.",
        [
          "Later never comes. You sleep with your mouth open, and there are photographs.",
          "You watch for three hours, and still do not know the rules.",
          "By the second hour you have worked out who always bluffs.",
          "You tell {friend} what you saw. Between you, you clean the table out.",
        ],
        { triumph: [xp("vision", 6)] },
      ),
      bal("vision", "captain", "Play your hand honestly", "Go on, then. Deal.", [
        "You owe {captain} a week of cleaning his boots before the first service station.",
        "You lose slowly, which they seem to respect.",
        "You win one, lose one, and learn six nicknames.",
        "You beat {captain} with nothing in your hand. He asks to see the cards, twice.",
      ]),
      risky(
        "charisma",
        "captain",
        "Say that somebody is cheating",
        "There are five kings in this pack, skipper.",
        [
          "There are four. You counted one twice. Nobody speaks to you until the hotel.",
          "“Prove it,” he says. You cannot.",
          "He opens his sleeve, and it falls out. The back of the bus stands up.",
          "“Eleven years,” says {captain}, “and you are the first to say so.” You sit next to him from now on.",
        ],
        { triumph: [tag("dressing-room-friend")], disaster: [tag("captain-grudge")] },
      ),
    ],
  ),
];

/** The one whose shirt you want. */
export const RIVAL: readonly StoryEvent[] = [
  PRESEASON[3] as StoryEvent,
  moment(
    "pre-running",
    "The running test",
    ["rival", "coach"],
    {},
    [
      "First day, no ball. Just a line, another line, and a beep that comes a bit sooner every time. After eleven minutes there are two of you left, and the other one is {rival}.",
      ["rival", "You can stop. Nobody will say anything."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Run your own race",
        "(You do not look at him.)",
        [
          "You were running to his rhythm all along, and your legs go first.",
          "You stop a minute later. Second is still second.",
          "You beat your best by two levels, and {coach} writes it down.",
          "You hear the beep, and nothing else. When you look up, he has been sitting down for a while.",
        ],
        { triumph: [xp("pace", 8)] },
      ),
      bal("pace", "rival", "Go faster to make him doubt", "Is this the hard part?", [
        "You are sick by the corner flag. He steps round it.",
        "He goes with you, and stays there.",
        "He goes with you for one length, and then he does not.",
        "He stops, hands on his knees, and nods at you. You do three more, to be sure.",
      ]),
      risky(
        "strength",
        "rival",
        "Refuse to stop, whatever happens",
        "After you.",
        [
          "Something goes in the back of your leg. You had felt it coming for three lengths.",
          "They stop the test before either of you does. Neither of you can manage the stairs.",
          "He stops. You do one more length, on nothing, so that he sees it.",
          "They have to turn the beep off. He helps you up, or you help him. It is hard to say.",
        ],
        { triumph: [tag("rival-respect")], disaster: [injury(1)] },
      ),
    ],
  ),
  moment(
    "pre-roommates",
    "Room 212",
    ["rival", "friend"],
    {},
    [
      "At the training camp somebody has put the two of you in the same room. {rival} has taken the bed by the window, both pillows and the only socket.",
      ["rival", "I sleep at ten. Lights off. No phone."],
      ["friend", "(at the door) I would swap with you. But I would not, really."],
    ],
    [
      safe("composure", "rival", "Lights off at ten", "Ten is fine.", [
        "He snores. By Wednesday you are asleep on your feet.",
        "You are both awake in the dark until two, and neither says so.",
        "A quiet week. You wake up fresher than most of them.",
        "On the third night he says into the dark that he is afraid of losing his place. You talk until one.",
      ]),
      bal(
        "charisma",
        "rival",
        "Share out the room properly",
        "One pillow each, and the socket after nine.",
        [
          "He goes to reception, and asks for a different room. Everyone knows by breakfast.",
          "You get the thin pillow.",
          "He throws you the pillow. “Fair enough.”",
          "He gives you the window as well. He had wanted to see if you would ask.",
        ],
      ),
      risky(
        "charisma",
        "rival",
        "Tell him that you want his place",
        "You should know that I am not here to wait.",
        [
          "“Then we have nothing to say to each other,” and he means it, for five days.",
          "“They have all told me that,” he says, and turns over.",
          "He puts the light back on. “At least you say it to my face.”",
          "He puts out his hand in the dark. “Then let us both make it hard for him.”",
        ],
        { triumph: [tag("rival-respect")], disaster: [bond("friend", 4)] },
      ),
    ],
  ),
  moment(
    "pre-bibs",
    "Orange against yellow",
    ["rival", "coach"],
    {},
    [
      "The first practice match. Yellow is the team from last season. Orange is everybody else. {rival} pulls the yellow one on without having to look.",
      ["coach", "Thirty minutes. I am not watching the ball."],
      ["rival", "Orange suits you."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Keep your place and do the simple things",
        "(You stay where he told you to stay.)",
        [
          "You do the simple things badly, which takes some doing.",
          "Thirty minutes go by, and nobody could say what you did.",
          "You are never out of place. {coach} looks at you twice, and writes once.",
          "He stops the game to point at where you are standing. “There. That.”",
        ],
        { triumph: [xp("vision", 6)] },
      ),
      bal(
        "vision",
        "coach",
        "Get the orange team talking",
        "Come on. Nobody here has to give way to them.",
        [
          "They all follow you up the pitch, and yellow go straight through the middle.",
          "They look at you. You have been here three days.",
          "By the end yellow are shouting at each other, and you are not.",
          "Orange win. {coach} swaps two bibs round after it. One of them is yours.",
        ],
      ),
      risky(
        "strength",
        "rival",
        "Go through him for the first ball",
        "Mine.",
        [
          "You miss the ball and get all of him, and your own knee on the way down.",
          "A free kick, some pushing, and both of you sent for a run.",
          "You win it. The bench makes a noise.",
          "You win it, get up, and win the next as well. He says “good” as if it hurt.",
        ],
        { triumph: [tag("rival-respect")], disaster: [injury(1)] },
      ),
    ],
  ),
  moment(
    "pre-first-in",
    "First one in",
    ["rival", "coach"],
    {},
    [
      "You come in at half past seven, to be the first. {rival} is already there, with wet hair, on his second lot of weights.",
      ["rival", "The machines are off until eight. You have to know where the switch is."],
    ],
    [
      safe("composure", "coach", "Come in at the same time every day", "Where is the switch?", [
        "You sleep through the alarm on the second day. He says good morning at nine.",
        "You both train in silence, back to back.",
        "By the second week {coach} has started to leave the light on for two.",
        "{coach} stops at the door, sees both of you, and gives you your own key.",
      ]),
      bal(
        "strength",
        "rival",
        "Ask if you can train with him",
        "Do you need somebody to hold the bar?",
        [
          "You put on what he lifts. It takes two people to get it off you.",
          "“I am nearly done,” he says. He is not.",
          "He shows you how to do it properly, a little annoyed about it.",
          "You push each other every morning. By August you have both gone up a shirt size.",
        ],
        { triumph: [xp("strength", 8)] },
      ),
      risky(
        "composure",
        "rival",
        "Tell him you will be here at seven tomorrow",
        "Seven, then. See you.",
        [
          "Seven. He is there at six. It goes on all week, and on Friday you both fall asleep in the meeting.",
          "You are there at seven. He comes at eight, rested, and smiles at you.",
          "He comes at five to. He looks at you, and then at the clock.",
          "At seven there are two coffees on the bench. “I knew you would,” he says.",
        ],
        { triumph: [tag("rival-respect")] },
      ),
    ],
  ),
];

/** The first agent. */
export const AGENT: readonly StoryEvent[] = [
  PRESEASON[4] as StoryEvent,
  moment(
    "pre-missed-calls",
    "Three missed calls",
    ["agent", "friend"],
    {},
    [
      "Three missed calls from a number you do not know. The fourth comes while you are looking at it. A voice says that it belongs to {agent}.",
      ["agent", "You have a contract and nobody beside you. That worries me."],
      ["friend", "Who is it? If it is an agent, ask him who pays."],
    ],
    [
      safe("composure", "agent", "Ask him to put it in writing", "Send it to me. I will read it.", [
        "Fourteen pages arrive at midnight, and you agree to page nine without noticing.",
        "It takes him a week. He was hoping for a quicker one.",
        "It is with you in an hour, clear and short.",
        "It comes with the numbers of three players. All three say the same thing: he answers the phone.",
      ]),
      bal(
        "vision",
        "friend",
        "Put him on speaker, and ask who pays",
        "I have a team-mate with me. Who pays you?",
        [
          "He and {friend} have met before. It goes badly.",
          "“We can get to that,” he says. He does not get to that.",
          "“You do. Five per cent, and nothing until you play.” {friend} nods at the phone.",
          "He laughs, and tells you both how it all works, half an hour of it, free of charge.",
        ],
        { triumph: [xp("vision", 6)] },
      ),
      risky(
        "charisma",
        "agent",
        "Say yes on the phone",
        "Fine. You are my agent.",
        [
          "Next day two men tell you that they are his partners, and that there is a fee.",
          "“Splendid,” he says, and you do not hear from him for nine days.",
          "The next morning there is somebody on the phone about boots.",
          "By the weekend your name has been in a paper, for the first time and spelled right.",
        ],
        {
          disaster: [
            { type: "tag", tag: "agent-suspicious", ifTwist: { role: "agent", twist: "skims" } },
          ],
          triumph: [{ type: "reputation", amount: 4 }],
        },
      ),
    ],
  ),
  moment(
    "pre-kitchen-guest",
    "A guest in the kitchen",
    ["agent", "parent", "parent2"],
    {},
    [
      "You ring home on video, and there is a stranger in your chair. He has a good coat and the best cup. It is {agent}.",
      ["parent", "He has been here since three. He has eaten most of the cake."],
      ["agent", "Lovely family. I always meet the family first."],
      ["parent2", "He has a card for everything, this one."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Ask your parents what they think",
        "Turn the phone round. What do you two say?",
        [
          "They say different things, at the same time, in front of him.",
          "“It is your life,” says {parent}. Not much help.",
          "They like him. They have also written down six questions.",
          "{parent2} has already rung a player on his list, from the bathroom. “He is all right.”",
        ],
      ),
      bal(
        "charisma",
        "agent",
        "Tell him to come to you next time",
        "I am the one you want to talk to.",
        [
          "“Of course,” he says, and stays for dinner.",
          "He says sorry to your parents, not to you.",
          "He puts the cup down. “You are right. Tomorrow, then, where you are.”",
          "He comes all the way to you, and is outside training at nine. He has brought what was left of the cake.",
        ],
      ),
      risky(
        "charisma",
        "agent",
        "Agree to it there and then",
        "If he has got past the two of you, he is good enough.",
        [
          "They were waiting for you to say no.",
          "He has the papers with him, of course. {parent} does not come back into the picture.",
          "They laugh. He takes one more piece, and gets to work the next day.",
          "He has a boot company on the phone before he is out of the door.",
        ],
        {
          disaster: [
            { type: "tag", tag: "agent-suspicious", ifTwist: { role: "agent", twist: "skims" } },
          ],
          triumph: [{ type: "reputation", amount: 4 }],
        },
      ),
    ],
  ),
  moment(
    "pre-boot-box",
    "A box at reception",
    ["agent", "friend"],
    {},
    [
      "There is a parcel for you at reception: new boots, the good ones, in your size. Under them is a card with {agent}'s name, and nothing else.",
      ["friend", "Nobody sends me boots."],
      ["agent", "(on the phone, a minute later) Do they fit? Then we should talk."],
    ],
    [
      safe(
        "composure",
        "agent",
        "Send the boots back and meet him anyway",
        "I will pay for my own. Coffee, though?",
        [
          "He is offended about the boots, and does not come for the coffee.",
          "He comes. He talks about the boots.",
          "He turns up with nothing in his hands and talks sense for an hour.",
          "“Everyone keeps them,” he says. “You are the first who has not.” He offers you better terms.",
        ],
      ),
      bal("vision", "agent", "Ask how he knew your size", "Who told you what size I take?", [
        "Somebody at {club} did. Now you wonder who, all week.",
        "“I know people,” he says, which was not the question.",
        "“I asked your kit man. I ask everybody.” It is at least an answer.",
        "He knows your size, your last six matches and your bad foot. He has done his homework.",
      ]),
      risky(
        "charisma",
        "friend",
        "Ask for a second pair for your friend",
        "They fit. He takes a nine.",
        [
          "{friend} did not want to be a joke, and you have made him one.",
          "“One thing at a time,” says {agent}. {friend} shrugs.",
          "A second box comes on Friday. {friend} wears them to dinner.",
          "Two boxes, and a card for each of you. {friend} tells everyone what you did.",
        ],
        { triumph: [tag("dressing-room-friend")] },
      ),
    ],
  ),
  moment(
    "pre-paid-breakfast",
    "Somebody has paid",
    ["agent", "parent"],
    {},
    [
      "You ask for the bill, and the waiter says that it is settled. At the table by the window a man lifts his cup. {agent}, it says on the card that comes with your change.",
      ["agent", "Eggs. Sensible. The last one I signed had cake."],
      ["parent", "(a message) Did you sleep? Are you eating?"],
    ],
    [
      safe(
        "composure",
        "parent",
        "Thank him and ring home first",
        "Thank you for the eggs. I will ring you this week.",
        [
          "You forget to ring him, and somebody else gets there first.",
          "“They all say that,” he says to his cup.",
          "At home they look him up, and find nothing bad.",
          "At home they know somebody who knows somebody. By evening you have the whole story, and it is good.",
        ],
      ),
      bal("charisma", "agent", "Sit down and let him talk", "Ten minutes. I have training.", [
        "Forty minutes. You are late for training, and he is still talking.",
        "Most of it is about players you have never heard of.",
        "He asks more than he tells, and stops at ten minutes.",
        "In ten minutes he has a plan for two years, on the back of the bill. You keep the bill.",
      ]),
      risky(
        "vision",
        "agent",
        "Name your terms before he does",
        "Four per cent, and you ring me every Sunday.",
        [
          "He laughs, pays for his own as well, and tells the story all over town.",
          "“Ten,” he says, and you hear yourself say yes.",
          "“Six, and every other Sunday.” You shake hands on it.",
          "He looks at you for a while. “Four,” he says. “Who taught you that?”",
        ],
        { triumph: [{ type: "reputation", amount: 4 }] },
      ),
    ],
  ),
];

/** The last night, or nearly, before it counts. */
export const EVE: readonly StoryEvent[] = [
  PRESEASON[5] as StoryEvent,
  moment(
    "pre-photo",
    "Three rows and a bench",
    ["captain", "friend"],
    {},
    [
      "Team photograph, the day before the season. The tall ones stand, the important ones sit, and the rest look for a gap. The photographer wants it done before the rain.",
      ["friend", "Here. Between me and the goalkeeper. Nobody will see your legs."],
      ["captain", "This one goes on the wall. For good. So no faces."],
    ],
    [
      safe("composure", "friend", "Take the gap beside your friend", "Move your elbow, then.", [
        "You are behind somebody's head. On the wall you will be an ear.",
        "You have your eyes shut, in all four of them.",
        "You look like somebody who has always been there.",
        "You are both trying not to laugh. In the end it is the one they print.",
      ]),
      bal(
        "charisma",
        "captain",
        "Offer the old kit man your place",
        "He has been here longer than any of us.",
        [
          "He does not want to, and now everyone is looking at him.",
          "He waves it away. You lose your gap.",
          "He has never been in one. He straightens his cap for it.",
          "{captain} gets up, and gives him the middle of the bench. Everybody claps, and you started it.",
        ],
      ),
      risky(
        "charisma",
        "captain",
        "Sit down next to the captain",
        "Is this one taken?",
        [
          "It was. It belongs to a man who has been here nine years, and he is standing behind you.",
          "“Up,” says {captain}, not unkindly. The camera got that one too.",
          "“It is now,” says {captain}, and moves over. The others make the noise you would expect.",
          "He puts his arm round you just as it clicks. That is the one that goes on the wall.",
        ],
        { triumph: [tag("dressing-room-friend")], disaster: [tag("captain-grudge")] },
      ),
    ],
  ),
  moment(
    "pre-first-shirt",
    "One shirt to give away",
    ["parent", "buddy", "sibling"],
    {},
    [
      "Every player gets one extra shirt before the season, with the name on the back. You have had it on the bed for two days, and three messages about it.",
      ["parent", "We have a place for it on the wall. No hurry."],
      ["buddy", "I am a medium. In case it comes up."],
      ["sibling", "I did your maths homework for two years. That is all I am saying."],
    ],
    [
      safe("composure", "parent", "Send it home", "It belongs on that wall.", [
        "It gets lost in the post. All three of them blame you.",
        "It arrives. The photo you get back is crooked, and so is the frame.",
        "It is up by Friday, next to the wedding picture.",
        "They have moved the wedding picture to make room for it.",
      ]),
      bal(
        "charisma",
        "buddy",
        "Give it to the friend who was always there",
        "Medium it is. You earned half of it.",
        [
          "Your family finds out from a photograph.",
          "{buddy:He} says thank you in one word, and asks if there are socks.",
          "{buddy:He} sends a picture in it, from the old pitch.",
          "{buddy:He} wears it to work. {buddy:He} wears it to a wedding.",
        ],
      ),
      risky(
        "charisma",
        "sibling",
        "Promise each of them one, and find two more",
        "Give me until the weekend.",
        [
          "The kit man wants to know where two shirts have gone. You pay for both, and say sorry twice.",
          "You get one more. Now one of them is waiting, and it is {sibling}.",
          "The kit man sighs, and opens a cupboard. Three parcels go in the post.",
          "Three parcels, three photographs. {sibling} has not brought up the homework since.",
        ],
        { triumph: [morale(7)], disaster: [{ type: "money", weeks: -1 }] },
      ),
    ],
  ),
  moment(
    "pre-two-tickets",
    "Two tickets, four people",
    ["parent", "parent2", "buddy"],
    {},
    [
      "Players get two tickets for the first home match. You count again. It is still two, and they have all taken the day off.",
      ["parent", "We can stand outside. We have done it before."],
      ["buddy", "I have already told everyone at work."],
      ["parent2", "Give mine to somebody who understands offside."],
    ],
    [
      safe("composure", "parent", "Give them to your parents", "Two seats. You two, together.", [
        "They sit in the wrong stand, among the away supporters, in your scarf.",
        "{buddy} says that it is fine. You know {buddy:his} voice.",
        "Row F. They send you a photo of the seats a day early.",
        "Row F. They have kept every ticket since you were seven, and now there is one with your name on it.",
      ]),
      bal(
        "charisma",
        "buddy",
        "Ask round the dressing room for two more",
        "Is anybody not using theirs?",
        [
          "You ask the one man whose family is not speaking to him.",
          "One. Now you have three tickets, and a worse problem.",
          "Two more, for a week of carrying the balls.",
          "By lunch there are six on your peg, and no one will say who left them.",
        ],
      ),
      risky(
        "charisma",
        "parent2",
        "Go and ask at the ticket office",
        "I am new here. I need a small favour.",
        [
          "You have asked the chairman's sister, and you did it with your mouth full.",
          "She gives you a form. It takes ten working days.",
          "She opens a drawer. “Behind the pillar,” she says, “but they are seats.”",
          "She has four in the front row. “My son was new once,” she says.",
        ],
        { triumph: [morale(6)] },
      ),
    ],
  ),
  moment(
    "pre-empty-ground",
    "The gate somebody left open",
    ["friend", "buddy"],
    {},
    [
      "You cannot sleep, so you walk, and end up at the ground. The gate is open. The seats are wet, the goals are up, and {friend} is sitting on the bench.",
      ["friend", "I do this every year. Do not tell anyone."],
      ["buddy", "(a message) Are you awake? Of course you are awake."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Sit with him for a while",
        "Move up.",
        [
          "The sprinklers come on.",
          "You sit there. It gets cold, and you both have to be up at seven.",
          "Neither of you says much. When you get up, it feels smaller, this place.",
          "He tells you how his first match went. It went badly. You sleep like a stone.",
        ],
        { triumph: [xp("composure", 8)] },
      ),
      bal(
        "charisma",
        "buddy",
        "Ring your friend and show the ground",
        "Look. This is where it is.",
        [
          "It is pitch dark, and {buddy:he} thinks that you have been locked in somewhere.",
          "The picture freezes on a corner flag.",
          "You walk {buddy:him} all the way round. {buddy:He} wants to see the bench as well.",
          "{buddy:He} makes you stand on the centre spot and do the crowd. You do the crowd.",
        ],
      ),
      risky(
        "technique",
        "friend",
        "Find a ball",
        "There must be one somewhere.",
        [
          "The groundsman has seen your footprints, and has a photograph. Everybody gets the lecture, because of you.",
          "You find one, flat, and a torch pointing at you.",
          "Ten minutes of crossbar, whispering. You hit it twice.",
          "First go, off the bar, in the dark. {friend} is still telling people about the noise it made.",
        ],
        { triumph: [morale(7)], disaster: [tag("coach-doubts")] },
      ),
    ],
  ),
];
