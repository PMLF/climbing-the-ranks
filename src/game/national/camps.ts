import type { StoryEvent } from "../events";
import { bal, bond, chapter, injury, morale, rep, risky, safe, xp } from "../stories/build";

/** More of a life with the national team, so that a long one does not repeat itself. */

export const MORE_RETURNS: readonly StoryEvent[] = [
  chapter(
    "nt-return-shirt-size",
    "Your name on the bag",
    ["skipper", "selector"],
    [
      "This time there is a bag on the bed with your initials on it. Not a sticker: sewn on. Somebody expects you to come more often.",
      ["skipper", "I got mine after two years. Before that, I had a bag that said “Spare”."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Unpack, and put everything in its place",
        "Left drawer, right drawer. I am staying.",
        [
          "You find somebody else's initials underneath.",
          "The zip breaks. It is a good omen for nothing.",
          "You sleep as well as you do at home.",
          "In the morning you are the one who shows a new man where the boots go.",
        ],
        { triumph: [morale(6)] },
      ),
      bal(
        "charisma",
        "skipper",
        "Look for the man with the spare bag",
        "Who has got the spare one this time?",
        [
          "He says that he does not need help, and he locks his door.",
          "He is asleep already.",
          "You walk down to dinner with him. He had been standing behind the door for ten minutes.",
          "He plays the best session of the week. “He was not alone,” your captain says, and looks at you.",
        ],
        { success: [bond("skipper", 4)], triumph: [bond("skipper", 8)] },
      ),
      risky(
        "charisma",
        "selector",
        "Ask the manager if that means that you start",
        "Sewn on. Does that go for the shirt as well?",
        [
          "“We can unpick it,” he says.",
          "“It is only a bag,” he says.",
          "“It means that I would like it to,” he says.",
          "He takes a team sheet out of his pocket, and there is only one name on it so far.",
        ],
        { disaster: [bond("selector", -5)], triumph: [bond("selector", 6), morale(9)] },
      ),
    ],
  ),
  chapter(
    "nt-return-form",
    "Not your best month",
    ["selector"],
    [
      "You have not been playing well for your club, and everybody knows it. You have been called up all the same, and half of the newspapers want to know why.",
      [
        "selector",
        "I do not pick months. I pick people. Do not make me explain that a second time.",
      ],
    ],
    [
      safe(
        "composure",
        "selector",
        "Thank him, and get to work",
        "You will not have to.",
        [
          "You try so hard in the first session that nothing works at all.",
          "It does not get better, and it does not get worse.",
          "After three days with other people around you, the ball rolls normally again.",
          "You go back to your club with your shoulders down and your head up. That was all it needed.",
        ],
        { triumph: [morale(10)] },
      ),
      bal(
        "vision",
        "selector",
        "Ask him what he sees that you do not",
        "What am I doing wrong? You have watched all of it.",
        [
          "He has got four hours of it, and he shows you everything.",
          "“Nothing,” he says. “That is the problem.”",
          "“You receive it standing still,” he says. “You never used to.”",
          "He shows you two clips: you in spring, and you now. You see it at once, and laugh.",
        ],
        { success: [xp("vision", 20)], triumph: [xp("vision", 40), morale(5)] },
      ),
      risky(
        "charisma",
        "selector",
        "Talk to the newspapers yourself",
        "Let me take the press conference. Me, not you.",
        [
          "You say too much, and the manager has to explain it after all.",
          "It is a quarter of an hour of questions about one missed chance.",
          "“I would not have picked me either,” you say. After that nobody has another question.",
          "You are so honest that the room is quiet, and then somebody claps. A journalist.",
        ],
        { disaster: [bond("selector", -5), rep(-2)], triumph: [rep(5), bond("selector", 5)] },
      ),
    ],
  ),
  chapter(
    "nt-return-old-coach",
    "The man with the cones",
    ["selector", "parent"],
    [
      "The national team has a new assistant coach. You know him. He threw you out of a youth trial when you were thirteen, because you were too small.",
      [
        "selector",
        "He says that you two know each other. He did not say from where. He went rather red.",
      ],
    ],
    [
      safe(
        "composure",
        "selector",
        "Shake his hand and say nothing about it",
        "We have met. It was a long time ago.",
        [
          "“I remember,” he says, and says it again to everybody at dinner.",
          "He says that he does not remember. You can see that he does.",
          "You help him to pick up the cones. That is all there is to it.",
          "On the last evening he says it himself: “I was wrong about you.” He has carried it longer than you have.",
        ],
        { triumph: [morale(9)] },
      ),
      bal(
        "charisma",
        "selector",
        "Ask him who else he threw out that day",
        "What became of the others?",
        [
          "One of them is standing behind you, with a camera.",
          "He has forgotten all of them. That is worse.",
          "He has kept the list. He takes it out of his wallet.",
          "He rings three of them that same evening. One of them cries. You can hear it across the room.",
        ],
        { success: [morale(4)], triumph: [morale(8), rep(2)] },
      ),
      risky(
        "technique",
        "parent",
        "Show him what he missed",
        "I have grown a bit since then.",
        [
          "You try to take on four of them, and he makes a small note.",
          "You nutmeg him with a cone. It proves nothing.",
          "You train as though you were thirteen again, only better.",
          "After the session he stands there with a cone in each hand. “Yes,” he says. “All right. Yes.”",
        ],
        {
          disaster: [morale(-5)],
          success: [xp("technique", 15)],
          triumph: [morale(10), xp("technique", 25)],
        },
      ),
    ],
  ),
  chapter(
    "nt-return-two-phones",
    "The family group",
    ["parent", "sibling", "selector"],
    [
      "Your call-up is an hour old, and the family group has two hundred and eleven messages. Someone has already booked a coach. Not a manager: a coach, with fifty seats.",
      ["sibling", "I tried to stop them. There is a flag. It does not fit through the door."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Get them tickets, and turn off your phone",
        "Twelve. Not fifty. Twelve.",
        [
          "Thirty-eight people do not speak to you until Christmas.",
          "They swap the tickets among themselves until nobody knows who is coming.",
          "Twelve of them come, and behave.",
          "Twelve of them come, and you hear them during the anthem. They are half a bar behind.",
        ],
        { triumph: [morale(8)] },
      ),
      bal(
        "charisma",
        "sibling",
        "Put your sibling in charge",
        "You are the only one that they are afraid of.",
        [
          "They resign after an hour.",
          "There is a spreadsheet, and there are tears.",
          "Everybody knows where to be, and when. It has never happened before.",
          "It goes so well that the association offers them a job.",
        ],
        { success: [bond("sibling", 5)], triumph: [bond("sibling", 9), morale(5)] },
      ),
      risky(
        "charisma",
        "parent",
        "Ask the hotel for fifty more dinners",
        "It is fifty people. They do not eat much. That is not true.",
        [
          "The selector meets your uncle. Your uncle has ideas about the midfield.",
          "The kitchen says no, and then your grandmother goes into the kitchen.",
          "For one evening the hotel is loud, and nobody in the team minds.",
          "The whole squad eats at your family's table. The next day everybody plays with a lighter step.",
        ],
        { disaster: [bond("selector", -4)], triumph: [morale(11), bond("parent", 5)] },
      ),
    ],
  ),
];

export const MORE_DURING: readonly StoryEvent[] = [
  chapter(
    "nt-long-flight",
    "Row twenty-two",
    ["skipper"],
    [
      "The flight to the away match takes six hours. There is one film, and it is about a horse. By the third hour somebody has organised a quiz over the crew's microphone.",
      [
        "skipper",
        "Defence against attack. The losers carry the balls. I should tell you that the left back knows everything.",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Sleep, and let them get on with it",
        "Wake me when there is grass.",
        [
          "They wake you for every question about geography.",
          "The horse dies. You hear it through your headphones.",
          "You get off the plane as the only one who is not yawning.",
          "You sleep for five hours. The next evening, you have legs, and the others have a quiz champion.",
        ],
        { triumph: [morale(5)] },
      ),
      bal(
        "vision",
        "skipper",
        "Join in, and think before you answer",
        "Give me a second. I know this. It is a river.",
        [
          "It was not a river. It was a cheese.",
          "You know three, and the left back knows nineteen.",
          "You get the last question right, and the attackers do not have to carry anything for once.",
          "The left back gets one wrong. One. Because of you. He asks to change seats.",
        ],
        { triumph: [morale(8), bond("skipper", 4)] },
      ),
      risky(
        "charisma",
        "skipper",
        "Take the microphone",
        "Good evening. This is your captain speaking. The other one is asleep.",
        [
          "The other one is not asleep. The cabin crew would like a word with you.",
          "Nobody understands the joke in row thirty.",
          "People you do not know are crying with laughter.",
          "The pilot plays along. He asks for your autograph when you land, and you ask for his.",
        ],
        { disaster: [bond("skipper", -5)], triumph: [morale(10), bond("skipper", 6)] },
      ),
    ],
  ),
  chapter(
    "nt-other-language",
    "A word for everything",
    ["skipper", "selector"],
    [
      "Half of the squad grew up in other countries. At dinner there are four languages, and nobody at the table has the same word for “man on”.",
      [
        "skipper",
        "Last year one of us shouted “leave it” and three men understood “yours”. It was a goal.",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Agree on five words",
        "Five. No more. Write them on your hand.",
        [
          "Everyone writes down five different ones.",
          "It works in training, where it does not matter.",
          "By the match, eleven people shout the same thing.",
          "By the match nobody has to shout any more. The five words are still on the wall years later.",
        ],
        { triumph: [bond("skipper", 6)] },
      ),
      bal(
        "vision",
        "selector",
        "Work out signs that nobody else can read",
        "Hand on the knee means that I am going short.",
        [
          "The other team's captain scratches his knee, and you go short.",
          "You mix up the knee and the elbow.",
          "You move before the ball comes, and nobody knows why.",
          "The other side complain to the referee that you are cheating. He cannot say how.",
        ],
        { success: [xp("vision", 20)], triumph: [xp("vision", 35), bond("selector", 4)] },
      ),
      risky(
        "charisma",
        "skipper",
        "Learn to swear in all four",
        "It is the fastest way into any language.",
        [
          "You say it to somebody's mother, on the phone.",
          "Your accent makes it sound like an order for soup.",
          "They laugh so hard that somebody falls off his chair.",
          "It is the best evening of the camp. The next day, everybody talks to everybody, all the time.",
        ],
        { disaster: [morale(-3)], triumph: [morale(9), bond("skipper", 5)] },
      ),
    ],
  ),
  chapter(
    "nt-bench-view",
    "The eleventh man",
    ["selector", "skipper"],
    [
      "The team for tomorrow is on the wall. You are not in it. The man in your place is twenty-four hours younger than you. You have looked it up.",
      ["selector", "You will come on. I do not say that to be kind. I have got a use for you."],
    ],
    [
      safe(
        "composure",
        "selector",
        "Ask him what for",
        "Then tell me now, so that I can think about it.",
        [
          "“You will see,” he says. You think about it all night.",
          "He draws it, and the pen runs out.",
          "He shows you exactly where, and when, and against whom.",
          "He shows you a gap that opens after an hour. You sleep well, and you know where to go.",
        ],
        { success: [xp("vision", 15)], triumph: [xp("vision", 30)] },
      ),
      bal(
        "charisma",
        "skipper",
        "Go and wish the other man luck",
        "I hope that you play so well that I freeze.",
        [
          "He thinks that you mean it badly.",
          "He says thank you, and closes the door.",
          "He asks what you would do against this full back. You tell him everything you know.",
          "When you warm up along the line the next day, he comes over and gives you his water.",
        ],
        { triumph: [bond("skipper", 6), morale(5)] },
      ),
      risky(
        "strength",
        "selector",
        "Train that afternoon as though you were starting",
        "He can change a list. It is only paper.",
        [
          "You go into a tackle too hard. It is his shin. The manager closes his notebook.",
          "He sees it, and the paper stays as it is.",
          "He sees it. “Sixty minutes, not seventy,” he says.",
          "The next morning there is a new sheet on the wall. The ink is not quite dry.",
        ],
        {
          disaster: [bond("selector", -8)],
          success: [bond("selector", 4)],
          triumph: [bond("selector", 8), morale(8)],
        },
      ),
    ],
  ),
  chapter(
    "nt-kit-swap",
    "The other shirt",
    ["skipper"],
    [
      "Tomorrow you will be playing against a man whose poster you once had. {skipper} has seen how you look at the team sheet.",
      ["skipper", "If you want his shirt, ask him before the match. Afterwards there is a queue."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Do without it",
        "I would rather have the ball.",
        [
          "He gives it to your goalkeeper, who already has two.",
          "You think of it on the bus.",
          "It is easier to tackle a man if you do not want anything from him.",
          "He comes to you after the match, of his own accord, with the shirt over his arm.",
        ],
        { triumph: [morale(9)] },
      ),
      bal(
        "charisma",
        "skipper",
        "Ask him in the tunnel",
        "I had you above my bed. That came out wrong.",
        [
          "“How old do you think I am?” he says.",
          "“We will see,” he says, and looks straight ahead.",
          "He nods. After the match he stands there and waits for you.",
          "He wants yours as well. For his son, he says. You do not believe a word of it.",
        ],
        { success: [morale(5)], triumph: [morale(10)] },
      ),
      risky(
        "strength",
        "skipper",
        "Kick him first, and ask him later",
        "He will respect that. I hope.",
        [
          "He does not respect it. Neither does the referee.",
          "He gets up, dusts himself off, and nutmegs you.",
          "He laughs, and kicks you back. From then on you understand each other.",
          "“Finally,” he says, “somebody who does not want a photo.” He gives you the shirt at half-time.",
        ],
        { disaster: [morale(-5)], triumph: [morale(8), rep(2)] },
      ),
    ],
  ),
  chapter(
    "nt-hotel-wedding",
    "The ballroom",
    ["skipper", "selector"],
    [
      "There is a wedding in the hotel, on the evening before the match. Two hundred guests, a brass band, and your room is directly above the drums.",
      ["selector", "I have offered them money. They have offered me cake. We are at an impasse."],
    ],
    [
      safe(
        "composure",
        "selector",
        "Move your mattress to the other side of the building",
        "The laundry room is quiet. I have looked.",
        [
          "The washing machines start at five.",
          "You sleep between two towels and a goalkeeper.",
          "You sleep like a stone, and smell of lavender.",
          "In the morning half the squad is lying there. Somebody has drawn numbers on the machines.",
        ],
        { triumph: [morale(6)] },
      ),
      bal(
        "charisma",
        "skipper",
        "Go down and congratulate them",
        "One dance. Then they will let us sleep.",
        [
          "They do not let you go. It is two o'clock.",
          "The bride's father tells you how to defend a corner.",
          "You have one dance with the grandmother. At eleven the drummer packs up, as a favour.",
          "At ten past ten the whole wedding sings the national anthem to you, and then there is silence.",
        ],
        { disaster: [bond("selector", -5)], triumph: [morale(11)] },
      ),
      risky(
        "charisma",
        "skipper",
        "Swap the band for the squad",
        "We will sing, if the drums stop.",
        [
          "You sing. They ask for the drums back.",
          "Nobody knows the third verse. Again.",
          "It is terrible, and they love it. They go home at midnight.",
          "The video is everywhere by breakfast. The couple are sitting in the front row the next day, still in white.",
        ],
        { disaster: [rep(-2)], triumph: [rep(5), morale(8)] },
      ),
    ],
  ),
  chapter(
    "nt-boots-lost",
    "Someone else's country",
    ["skipper", "parent"],
    [
      "You have a free afternoon in a town that you will never see again. {skipper} wants to look at a castle. The others want to look at their phones.",
      [
        "skipper",
        "I have been to thirty-one countries with this team. I can tell you what the car parks were like.",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Look at the castle",
        "A castle. Good. Is there a café in it?",
        [
          "It is closed. It has been closed since the war. Nobody knows which one.",
          "It is a hill with a sign on it.",
          "You see the whole town from up there, and the stadium in it, small as a matchbox.",
          "You go somewhere every time from then on. By the end of your career you have seen forty things that are not car parks.",
        ],
        { triumph: [morale(7)] },
      ),
      bal(
        "vision",
        "parent",
        "Send a postcard home",
        "Nobody does it any more. That is why.",
        [
          "It arrives eight months later, with somebody else's address on it.",
          "You cannot find a stamp.",
          "It hangs on the fridge the next time you are at home.",
          "There is a whole row of them now, on the kitchen wall. They have left space.",
        ],
        { success: [bond("parent", 4)], triumph: [bond("parent", 8), morale(5)] },
      ),
      risky(
        "technique",
        "skipper",
        "Join in with the boys on the square",
        "Have you got room for two more?",
        [
          "You step in a drain. You tell the physio that it was the stairs.",
          "They do not know who you are. They put you in goal.",
          "You lose to eleven-year-olds, and it takes all afternoon.",
          "At the match the next day, eleven boys in the away end are shouting your name, and nobody can explain it.",
        ],
        { disaster: [injury(1)], triumph: [morale(10)] },
      ),
    ],
  ),
];

/** Later finals: each of them once. */
export const MORE_FINALS: readonly StoryEvent[] = [
  chapter(
    "nt-finals-again",
    "The second suitcase",
    ["parent", "selector"],
    [
      "Another summer, and the list has your name on it. This time nobody at home screams. Someone has already taken the big suitcase down from the wardrobe.",
      ["parent", "I washed your things on Monday. The list came out on Tuesday. I had a feeling."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Pack it together, as always",
        "You fold. I will sit on it.",
        [
          "The suitcase is full, and the boots are still on the bed.",
          "You argue about the number of socks.",
          "They have put something in the side pocket. You will find it in the third week.",
          "In the side pocket is the photo from the first time. You are all much younger in it.",
        ],
        { triumph: [morale(9)] },
      ),
      bal(
        "vision",
        "selector",
        "Ask the manager what is different this time",
        "You know what I can do. What do you need?",
        [
          "“Luck,” he says. That does not help you.",
          "“Ask me after the draw,” he says.",
          "He needs somebody who has seen it all before and stays calm. He means you.",
          "He opens his notebook and turns it round. It is the first time that he has shown it to anybody.",
        ],
        { success: [bond("selector", 4)], triumph: [bond("selector", 8), xp("vision", 20)] },
      ),
      risky(
        "charisma",
        "parent",
        "Promise them that you will bring something back",
        "Clear a space on the shelf. A big one.",
        [
          "They clear it, and take down your swimming medal to do it.",
          "“You always say that,” they say. It is only the second time.",
          "They clear the shelf without a word.",
          "They have already cleared it. There is a small cloth on it.",
        ],
        { disaster: [morale(-4)], triumph: [morale(10)] },
      ),
    ],
  ),
  chapter(
    "nt-finals-last",
    "One more summer",
    ["skipper", "selector"],
    [
      "You know how it goes by now: the list, the blazer that does not fit, the photo on the steps. In the photo you have moved from the back row to the middle.",
      [
        "skipper",
        "Do you see the boy at the end? He is standing where you stood. Exactly the same face.",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Swap places with him for the photo",
        "Come here. It is warmer in the middle.",
        [
          "The photographer counts again and gets angry.",
          "The boy does not dare to move.",
          "It is a good photo. He is the only one who is smiling.",
          "He has it on the wall at home. So have you. In both of them, he is in the middle.",
        ],
        { triumph: [morale(8), bond("skipper", 4)] },
      ),
      bal(
        "vision",
        "selector",
        "Offer to help with the young ones",
        "Put them at my table. I will tell them about the noise.",
        [
          "You tell them too much. Two of them cannot sleep.",
          "They nod, and look at their phones under the table.",
          "You tell them about the noise. On the day, they do not flinch.",
          "You tell them about your first time, everything that went wrong. After that, they are not afraid of anything.",
        ],
        { success: [bond("selector", 4)], triumph: [bond("selector", 8), morale(5)] },
      ),
      risky(
        "charisma",
        "skipper",
        "Say that you have come to win it",
        "I have got enough photos on steps.",
        [
          "It is in the papers the next day, larger than you said it.",
          "“So have the others,” says your captain.",
          "“Good,” says your captain. “I am tired of the steps, too.”",
          "He says it to the whole squad that evening, in your words. Nobody looks at his phone.",
        ],
        { disaster: [rep(-2), morale(-4)], triumph: [morale(11), bond("skipper", 6)] },
      ),
    ],
  ),
];

/** The night before a match that somebody has to win. */
export const MORE_KNOCKOUTS: readonly StoryEvent[] = [
  chapter(
    "nt-knockout-letters",
    "A bag full of letters",
    ["selector", "skipper"],
    [
      "Tomorrow it is win or go home. A postman has brought a sack to the hotel: letters from a primary school, one for each player. Yours has a drawing on it. You have seven fingers.",
      [
        "skipper",
        "Mine says that I am old, but that it does not matter. I have read it four times.",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Put it in your bag, and read it in the dressing room",
        "Tomorrow. Just before.",
        [
          "You leave the bag on the bus.",
          "You read it, and then you are thinking about spelling.",
          "You read it, fold it up, and put it in your sock.",
          "You read it, and pass it on. Everybody reads everybody's. Then you go out.",
        ],
        { triumph: [morale(11)] },
      ),
      bal(
        "charisma",
        "skipper",
        "Write back this evening",
        "Dear Year Three. Thank you for the extra fingers.",
        [
          "The postman has long gone, and so has the evening.",
          "You get as far as the second line, and fall asleep.",
          "You write a page. It takes your mind off things.",
          "The school reads it out before the match. You can see it on television: thirty children with seven fingers each.",
        ],
        { triumph: [morale(9), rep(4)] },
      ),
      risky(
        "charisma",
        "selector",
        "Ask the manager to read one out instead of the team talk",
        "You will not find anything better.",
        [
          "He picks the one about the goalkeeper's ears.",
          "He reads it out like a contract.",
          "He reads one out. It is short, and says “run a lot, please”.",
          "He gets halfway, and cannot go on. Your captain takes the letter from him and finishes it.",
        ],
        { disaster: [morale(-4)], triumph: [morale(12), bond("selector", 5)] },
      ),
    ],
  ),
  chapter(
    "nt-knockout-quiet-bus",
    "Nobody says a word",
    ["skipper", "selector"],
    [
      "It is forty minutes to the stadium, and the bus is dead quiet. There are flags on every bridge. Somebody's knee will not keep still, and it is making the whole row shake.",
      ["skipper", "It is mine. I am sorry. It has done this since I was twelve."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Look out of the window and breathe",
        "Count the flags. It helps.",
        [
          "You count four hundred, and feel sick.",
          "The curtain is stuck.",
          "You breathe, he breathes, and the knee calms down.",
          "By the last bridge the whole bus is counting out loud. You arrive on four hundred and twelve.",
        ],
        { success: [xp("composure", 15)], triumph: [xp("composure", 30), morale(5)] },
      ),
      bal(
        "charisma",
        "selector",
        "Ask the driver to put on some music",
        "Anything. Really, anything.",
        [
          "It is an audio book, about tax.",
          "It is the song that everybody is already sick of.",
          "It is so old and so bad that somebody starts to hum.",
          "It is so old and so bad that all of you sing it, at the top of your voices, with the police on motorbikes joining in.",
        ],
        { triumph: [morale(11)] },
      ),
      risky(
        "vision",
        "selector",
        "Stand up and tell them what you have seen",
        "I have watched them for three nights. Listen. Their left side is afraid.",
        [
          "The bus brakes. You finish the sentence on the floor.",
          "“Sit down,” says the manager. “They know.”",
          "The manager listens, and draws something on his hand.",
          "The manager changes one thing, there on the bus. He tells everybody whose idea it was.",
        ],
        {
          disaster: [bond("selector", -5)],
          success: [xp("vision", 20)],
          triumph: [xp("vision", 35), bond("selector", 7)],
        },
      ),
    ],
  ),
];
