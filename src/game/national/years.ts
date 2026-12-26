import type { Requirements, StoryEvent } from "../events";
import { bal, bond, chapter, morale, paths, rep, risky, safe, xp } from "../stories/build";

/**
 * Scenes for players who have been coming for years. Each one waits for a number of caps, so
 * that a long career with the national team keeps having something to tell.
 */
const after = (
  minCaps: number,
  ...[id, title, roles, written, options]: Parameters<typeof chapter>
): StoryEvent => ({
  ...chapter(id, title, roles, written, options),
  requires: { minCaps } satisfies Requirements,
});

/** Called up again. */
export const LATER_RETURNS: readonly StoryEvent[] = [
  after(
    12,
    "nt-return-chair",
    "Your own chair",
    ["skipper", "selector"],
    [
      "There is a chair at the long table that nobody sits on until you come. You had not noticed. A new one sat on it yesterday, and eleven people told him to get up.",
      ["skipper", "It took me four years to get a chair. You have been quick."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Sit down and pass the bread",
        "Is this the wobbly one? It is the wobbly one.",
        [
          "It gives way under you.",
          "It wobbles for three days.",
          "You put a folded beer mat under it. Now it is really yours.",
          "Somebody has scratched your number under the seat. It has been there for a year.",
        ],
        paths([], [morale(4)]),
      ),
      bal(
        "charisma",
        "skipper",
        "Give it to the new one",
        "Stay there. I will find another.",
        [
          "He does not dare to eat anything at all.",
          "He gets up all the same. The chair stays empty.",
          "He sits there all week with a very straight back, and plays like that as well.",
          "He sits there all week. On the last evening he has carved something under it: “Borrowed.”",
        ],
        { success: [morale(3)], triumph: [morale(6), bond("skipper", 4)] },
      ),
      risky(
        "vision",
        "selector",
        "Move all of them round, every meal",
        "Everybody stands up. Everybody sits somewhere else.",
        [
          "Nobody finds his plate. It takes an hour, and the soup is cold.",
          "By the second day they are all back in their old places.",
          "The left back talks to the reserve goalkeeper for the first time in six years.",
          "On the pitch they talk as well. Your manager wants it done every time.",
        ],
        { disaster: [morale(-2)], success: [morale(4)], triumph: [morale(6), bond("selector", 5)] },
      ),
    ],
  ),
  after(
    22,
    "nt-return-club-says-no",
    "A telephone call from your club",
    ["selector", "skipper"],
    [
      "Your club has rung the national team. They have asked, very politely, whether you might have a small injury. You have not.",
      [
        "selector",
        "They have sent me a drawing of your knee. It is a good drawing. Is any of it true?",
      ],
    ],
    [
      safe(
        "composure",
        "selector",
        "Say that you are fit, and leave it there",
        "The knee is fine. It is only tired of being drawn.",
        [
          "The club hears of it. You train on your own for a week when you get back.",
          "He nods, and rings them back. You do not ask what was said.",
          "“Good,” he says. “Then I have lost their number.”",
          "He plays you for sixty minutes and sends you home early. Everybody thinks that he has won.",
        ],
        paths([morale(-3)], [morale(3)]),
      ),
      bal(
        "vision",
        "selector",
        "Suggest one match instead of two",
        "The first one, all of it. Then I go home and rest.",
        [
          "Neither of them is happy.",
          "It is a compromise, and it feels like one.",
          "You play the first one as if there were no second one.",
          "You play the first one as if there were no second one. Both of them ring to thank you.",
        ],
        {
          disaster: [morale(-3)],
          success: [xp("composure", 15)],
          triumph: [morale(5), bond("selector", 5)],
        },
      ),
      risky(
        "charisma",
        "skipper",
        "Ring your club yourself",
        "I am here, I am fit, and I am hanging up now.",
        [
          "You are not as quick with the button as you had thought. They hear what you say next.",
          "They say that they were only asking.",
          "They laugh, after a while.",
          "The director comes to the match. He brings the drawing, and asks you to sign it.",
        ],
        { disaster: [morale(-4), rep(-1)], success: [morale(4)], triumph: [morale(6), rep(2)] },
      ),
    ],
  ),
  after(
    34,
    "nt-return-new-kit",
    "The new shirt",
    ["skipper", "sibling"],
    [
      "The shirt has been redesigned. It has a pattern on it that is supposed to be the sea. The whole squad is standing in front of the mirror in silence.",
      [
        "skipper",
        "I have worn this country on my back for ten years. It never looked like a bathroom before.",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Say that a shirt is a shirt",
        "We have won things in worse.",
        [
          "Nobody can think of a worse one.",
          "You all wear it. It itches.",
          "After the first win it is a good shirt.",
          "After the first win children are drawing waves on their old ones.",
        ],
        paths([], [morale(4)]),
      ),
      bal(
        "vision",
        "sibling",
        "Send a photo home and ask",
        "Be honest. No, not that honest.",
        [
          "The answer is a photo of the shower curtain.",
          "“Which part of the sea?”",
          "They like it. They have already bought four.",
          "They like it. Your aunt is knitting a scarf to go with it, with a fish.",
        ],
        { success: [morale(3), bond("sibling", 3)], triumph: [morale(6), bond("sibling", 6)] },
      ),
      risky(
        "charisma",
        "skipper",
        "Ask to wear the old one, just once more",
        "One match. For the ones who wore it before us.",
        [
          "The people who make the new one hear about it. There are lawyers.",
          "You are told that it is in the contract.",
          "They find twenty-three old ones in a cellar. They smell of cellar.",
          "They find twenty-three old ones in a cellar. Half the stand is wearing theirs as well, and nobody had arranged it.",
        ],
        { disaster: [morale(-3), rep(-1)], success: [morale(5)], triumph: [morale(7), rep(3)] },
      ),
    ],
  ),
  after(
    46,
    "nt-return-first-timer",
    "He has brought his own cutlery",
    ["selector", "parent"],
    [
      "They have put a boy of eighteen in the room next to yours. He has brought his own cutlery, because his grandmother had heard that you never know. He knocks at ten in the evening to ask when he should be asleep.",
      ["selector", "I have put him there on purpose. You were like that. Without the cutlery."],
    ],
    [
      safe(
        "composure",
        "selector",
        "Tell him what time breakfast is",
        "Eight. And they have spoons.",
        [
          "You tell him the wrong time. He is there at six.",
          "He thanks you and closes the door very quietly.",
          "He is there at eight, next to you, and at every meal after that.",
          "He is there at eight, and eats with his grandmother's spoon. By the end of the week four others have asked for one.",
        ],
        paths([], [morale(4)]),
      ),
      bal(
        "charisma",
        "parent",
        "Let him ring your family",
        "Talk to them. They have done this before.",
        [
          "They talk about you, and not one good word is said.",
          "They talk about the food.",
          "They talk until eleven. He comes back with a list.",
          "They talk until eleven. When he plays, there are two families in the stand, and they have come in one car.",
        ],
        { success: [morale(4), bond("parent", 3)], triumph: [morale(7), bond("parent", 6)] },
      ),
      risky(
        "vision",
        "selector",
        "Ask for him next to you on the pitch as well",
        "Put him beside me on Tuesday. I will talk him through it.",
        [
          "You talk so much that neither of you sees the ball.",
          "He is not picked. He had already rung home.",
          "He plays twenty minutes, and you hear yourself say things that somebody once said to you.",
          "He plays, and he is good, and in the last minute he is the one who tells you to calm down.",
        ],
        {
          disaster: [morale(-3)],
          success: [morale(4), xp("vision", 15)],
          triumph: [morale(7), bond("selector", 5)],
        },
      ),
    ],
  ),
  after(
    60,
    "nt-return-stamp",
    "Your face, and a price",
    ["parent", "skipper"],
    [
      "The post office has brought out a set of stamps with the national team on it. You are the one for letters abroad.",
      [
        "parent",
        "I have bought a hundred. I do not know a hundred people. I shall have to find some.",
      ],
    ],
    [
      safe(
        "composure",
        "parent",
        "Write a letter, now that you have the stamps",
        "Dear everybody. It is raining here. I am on the envelope.",
        [
          "It comes back. Not enough postage.",
          "It arrives after you do.",
          "It goes on the fridge, envelope and all.",
          "They write back. Four pages, with things in them that nobody in your family would ever say out loud.",
        ],
        paths([], [morale(4), bond("parent", 4)]),
      ),
      bal(
        "charisma",
        "skipper",
        "Find out what the captain is worth",
        "Forty cents. I am one euro ten.",
        [
          "He is on the big one, for parcels.",
          "He had not wanted to know.",
          "He pays you seventy cents, in front of everybody.",
          "From then on every bet in the squad is paid in stamps. Your own are the most expensive.",
        ],
        { success: [morale(4)], triumph: [morale(6), bond("skipper", 5)] },
      ),
      risky(
        "vision",
        "parent",
        "Ask for the first girl who played for the country to be on one",
        "She has eighty caps. She is on nothing.",
        [
          "They say that the set is complete.",
          "They say: “Next year.”",
          "She gets one. She sends you the first letter with it.",
          "She gets one, and it sells out before yours. She sends you one, stuck on upside down.",
        ],
        { disaster: [morale(-2)], success: [morale(4), rep(2)], triumph: [morale(7), rep(4)] },
      ),
    ],
  ),
  after(
    80,
    "nt-return-think-about-it",
    "Whether to go on",
    ["selector", "parent"],
    [
      "Every break costs you ten days at home, and your legs have begun to count them. Others of your age have written a letter by now, thanked everybody, and stayed on the sofa.",
      [
        "selector",
        "I will not ask you to stay. I only want to know it before I read it somewhere.",
      ],
    ],
    [
      safe(
        "composure",
        "selector",
        "Say that you come as long as he rings",
        "If you ring, I pack.",
        [
          "He rings, and you pack, and your back hurts.",
          "“Good,” he says. That is all.",
          "“Then I will ring,” he says.",
          "He rings a week too early next time, just to hear you say it.",
        ],
        paths([], [morale(4)]),
      ),
      bal(
        "vision",
        "selector",
        "Offer to be there for fewer matches",
        "Leave me out of the small ones. Take a young one, and tell him to ring me.",
        [
          "“There are no small ones,” he says.",
          "He says that he will think about it, and picks you for all of them.",
          "He agrees. The young one rings you from the bus.",
          "He agrees. The young one plays so well that there are two of you now, and that was the idea.",
        ],
        {
          disaster: [bond("selector", -5)],
          success: [morale(4)],
          triumph: [morale(6), bond("selector", 6)],
        },
      ),
      risky(
        "charisma",
        "parent",
        "Ask at home, and do what they say",
        "Tell me. If you say stop, I stop.",
        [
          "They say that you should do what you like. Everybody is offended.",
          "They want to vote on it. It is a draw.",
          "“You would only stand at the window,” they say. You pack.",
          "They have already packed for you. There is a sandwich in the left boot.",
        ],
        {
          disaster: [morale(-3)],
          success: [morale(5), bond("parent", 4)],
          triumph: [morale(8), bond("parent", 8)],
        },
      ),
    ],
  ),
  after(
    100,
    "nt-return-the-list",
    "Sixth from the top",
    ["skipper", "parent"],
    [
      "There is a board in the corridor of the training centre with the names of those who have played most often for {nation}. You are sixth. The fifth one comes for lunch on Thursdays. The first one is dead.",
      [
        "skipper",
        "He knows that you are coming. He has started to eat with his back to the board.",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Sit down beside him and talk about something else",
        "Is the soup always like this on Thursdays?",
        [
          "He talks about the board.",
          "He talks about the soup, for an hour.",
          "He tells you about a night in the snow, with seven men left. He never mentions the number.",
          "He tells you about the first one, the dead one. “He would have liked you,” he says. “He did not like anybody.”",
        ],
        paths([], [morale(5)]),
      ),
      bal(
        "vision",
        "parent",
        "Look up what it was like in their time",
        "How did they get there? By train? All the way?",
        [
          "You read until three and train like someone who has read until three.",
          "Half of it has never been written down.",
          "Three days on a train, with their own potatoes. You do not complain about the bus that week.",
          "Three days on a train, with their own potatoes. You read it out at dinner, and nobody complains about the bus again.",
        ],
        { disaster: [morale(-2)], success: [morale(4)], triumph: [morale(6), xp("composure", 20)] },
      ),
      risky(
        "charisma",
        "skipper",
        "Ask him to give you the shirt when you pass him",
        "If I get there. I would like it to be you.",
        [
          "“If,” he says, and takes his tray away.",
          "He says that he does not have the knees for ceremonies.",
          "“I had hoped that somebody would ask,” he says.",
          "“I had hoped that somebody would ask,” he says. He has already bought a tie.",
        ],
        { disaster: [morale(-3)], success: [morale(5), rep(2)], triumph: [morale(8), rep(4)] },
      ),
    ],
  ),
];

/** Between two matches. */
export const LATER_DURING: readonly StoryEvent[] = [
  after(
    14,
    "nt-armband-day",
    "One match with the armband",
    ["selector", "skipper"],
    [
      "The captain is suspended for the second match. Your manager puts the armband next to your plate, between the salt and the bread, and goes on eating.",
      [
        "selector",
        "It is only a piece of cloth. That is what I tell everybody, and nobody has ever believed me.",
      ],
    ],
    [
      safe(
        "composure",
        "selector",
        "Put it in your pocket and say nothing",
        "(You finish your soup.)",
        [
          "It goes through the wash. On the evening it is pink.",
          "Everybody knows before dessert.",
          "You tell them in the tunnel, in four words. It is enough.",
          "You tell them in the tunnel, in four words. A man in row two has a tattoo of them by the weekend.",
        ],
        paths([morale(-1)], [morale(5)]),
      ),
      bal(
        "charisma",
        "skipper",
        "Ask the captain what he does with his hands during the anthem",
        "I have never known. I have only ever watched yours.",
        [
          "He shows you. It looks as if you were ill.",
          "“Nothing,” he says. “That is the difficult part.”",
          "“Left one on the child in front of you,” he says. “It is more frightened than you are.”",
          "He stands in the front row and does it with you, hand by hand, so that you can look at him.",
        ],
        { success: [morale(5), bond("skipper", 4)], triumph: [morale(8), bond("skipper", 8)] },
      ),
      risky(
        "vision",
        "skipper",
        "Say that somebody else has waited longer",
        "Give it to him. He has been here for nine years.",
        [
          "Your manager does not like to be corrected at table.",
          "He gives it to a third one.",
          "The one who has been here for nine years has to leave the room for a minute.",
          "The one who has been here for nine years wears it, plays as never before, and hands it to you when he comes off.",
        ],
        {
          disaster: [bond("selector", -6)],
          success: [morale(5), rep(2)],
          triumph: [morale(8), rep(4)],
        },
      ),
    ],
  ),
  after(
    20,
    "nt-small-island",
    "Three thousand seats and a goat",
    ["skipper"],
    [
      "Between the two matches there is a friendly, on an island that had to be looked for on the map. Their goalkeeper has a shop, their captain teaches geography, and behind one of the goals there is a goat that belongs to nobody.",
      ["skipper", "If we win, nobody will ask. If we do not win, nobody will ever stop asking."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Prepare as if it were a final",
        "Same videos. Same bedtime. Who takes the corners?",
        [
          "There are no videos. You watch the goat.",
          "You are ready for everything except the wind.",
          "You are ready, and they are proud, and it is a real match.",
          "You are ready. Afterwards their captain gives you a map of the island, with your hotel on it, drawn by his class.",
        ],
        paths([], [morale(4), xp("composure", 10)]),
      ),
      bal(
        "charisma",
        "skipper",
        "Buy something in the goalkeeper's shop",
        "Two postcards and a tin of peaches. And good luck.",
        [
          "He charges you for the bag.",
          "He is closed. He is training.",
          "He will not take your money. He asks which corner you like.",
          "He will not take your money. He asks which corner you like, you tell him, and nobody will ever know if it was true.",
        ],
        { success: [morale(5)], triumph: [morale(7), rep(1)] },
      ),
      risky(
        "pace",
        "skipper",
        "Go and play with the children on the beach",
        "Twenty minutes. No shoes.",
        [
          "There is a sea urchin.",
          "They are much better on sand than you are.",
          "They come to the match, all of them, and cheer for both sides.",
          "They come to the match, all of them. When you are taken off, the whole ground stands up, and it is their ground.",
        ],
        { disaster: [morale(-3)], success: [morale(5)], triumph: [morale(8), rep(3)] },
      ),
    ],
  ),
  after(
    30,
    "nt-room-service",
    "Half past one, and somebody is hungry",
    ["skipper", "selector"],
    [
      "The kitchen of the hotel closes at ten. At half past one there are five of you in the corridor in your socks, because somebody has smelled toast.",
      ["skipper", "It is coming from his room. The manager is making toast. With an iron."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Go back to bed",
        "I have seen nothing. I have smelled nothing.",
        [
          "You lie there and think of toast.",
          "You sleep. In the morning there are crumbs in the lift.",
          "You sleep well, and are the only one who does.",
          "You sleep well. Under your door in the morning there is a slice, with the mark of an iron on it.",
        ],
        paths([], [morale(3)]),
      ),
      bal(
        "charisma",
        "selector",
        "Knock",
        "Room service.",
        [
          "He opens the door with the iron in his hand. You all run on Thursday.",
          "It goes dark in there, and very quiet.",
          "“Close the door,” he says. “How many are you?”",
          "“Close the door,” he says. He makes eleven slices and tells you about the first time that he was dropped. Nobody has ever heard that one.",
        ],
        {
          disaster: [bond("selector", -4)],
          success: [morale(5), bond("selector", 4)],
          triumph: [morale(8), bond("selector", 8)],
        },
      ),
      risky(
        "vision",
        "skipper",
        "Find out what the kitchen can do",
        "I will talk to the night porter. Everybody stay behind me.",
        [
          "The alarm goes off, and the whole hotel stands in the car park in pyjamas. The opponents are staying there too.",
          "The porter has an apple.",
          "The porter used to be a cook. He had been waiting for somebody to ask.",
          "The porter used to be a cook. He makes his mother's stew for five, and after the win he makes it for thirty.",
        ],
        { disaster: [morale(-3)], success: [morale(5)], triumph: [morale(8)] },
      ),
    ],
  ),
  after(
    42,
    "nt-two-passports",
    "He could have played for you",
    ["skipper", "selector"],
    [
      "Their best player was born three streets from you. Two countries asked him, and he chose the other one. At the hotel somebody has left a newspaper open at the page.",
      [
        "skipper",
        "I rang him, at the time. He said that his mother cried in one language and cooked in the other. What do you say to that?",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Shake his hand before the match",
        "How is the street? Is the bakery still there?",
        [
          "He thinks that you want to unsettle him. So do the cameras.",
          "“It is a bank now,” he says.",
          "You talk about the bakery until the referee coughs.",
          "You talk about the bakery until the referee coughs. After the match his mother has brought rolls for both teams.",
        ],
        paths([], [morale(4)]),
      ),
      bal(
        "vision",
        "selector",
        "Tell your manager which way he always turned",
        "Left. In the yard he always went left, because of the drain.",
        [
          "There is no drain any more. He goes right.",
          "He goes left once and right once.",
          "He goes left, and there you are.",
          "He goes left, there you are, and he laughs out loud: “The drain!”",
        ],
        {
          disaster: [morale(-3)],
          success: [xp("vision", 15), morale(3)],
          triumph: [xp("vision", 25), morale(6)],
        },
      ),
      risky(
        "charisma",
        "skipper",
        "Write something for the paper",
        "Nobody has to choose who he is. He only had to choose a shirt.",
        [
          "They cut it in half, and it says the opposite.",
          "They print it under the horoscope.",
          "He sends you a message. It has no words in it, only two flags.",
          "They print it in both countries on the same day. A teacher writes that she read it out.",
        ],
        {
          disaster: [morale(-3), rep(-2)],
          success: [morale(5), rep(2)],
          triumph: [morale(7), rep(5)],
        },
      ),
    ],
  ),
  after(
    56,
    "nt-legend-on-the-bus",
    "The man in the front seat",
    ["selector", "parent"],
    [
      "On the way to training there is an old man in the front seat of the bus. He played in the best team that {nation} ever had. He has been invited to say a few words, and he has been awake since four with nerves.",
      [
        "selector",
        "I had his picture over my bed. I have forgotten everything that I wanted to say to him.",
      ],
    ],
    [
      safe(
        "composure",
        "selector",
        "Go and sit next to him",
        "Is this seat taken? Which side does the sun come in?",
        [
          "He takes you for the driver's son.",
          "He is asleep.",
          "He asks what you are afraid of before a match. Then he tells you what he was afraid of. It is the same.",
          "He asks if he may hold your boots for a moment. He weighs one in his hand, like bread, and gives it back.",
        ],
        paths([], [morale(5)]),
      ),
      bal(
        "charisma",
        "parent",
        "Put him on the telephone with somebody at home",
        "There is a person here who would like to tell you about a goal.",
        [
          "It was another man's goal.",
          "The line breaks off just before he shoots.",
          "He tells it from the throw-in on. At home nobody breathes.",
          "At home they had been at that match, at the other end, on somebody's shoulders. Now there are two people telling it.",
        ],
        {
          disaster: [morale(-2)],
          success: [morale(5), bond("parent", 5)],
          triumph: [morale(8), bond("parent", 9)],
        },
      ),
      risky(
        "vision",
        "selector",
        "Ask him to train with you",
        "Ten minutes. In goal, if you like. Nobody will shoot hard.",
        [
          "Somebody shoots hard.",
          "He says that his doctor would leave him.",
          "He stands in the middle of the circle, does not run a step, and nobody gets the ball.",
          "He does not run a step, and nobody gets the ball. Then he says his few words, and they are: “Like that.”",
        ],
        {
          disaster: [morale(-4)],
          success: [morale(5), xp("technique", 15)],
          triumph: [morale(8), xp("technique", 25)],
        },
      ),
    ],
  ),
  after(
    70,
    "nt-empty-ground",
    "No one is allowed in",
    ["skipper", "sibling"],
    [
      "There was trouble at the last match, and so this one is played without anybody in the stands. Sixty thousand seats. You can hear the corner flag.",
      [
        "skipper",
        "I shouted at the linesman, and he heard me. That has never happened to me before.",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Talk to each other the whole time",
        "Man on. Turn. Yours. Mine. Yours.",
        [
          "The other team can hear it as well. They thank you.",
          "After an hour you are all hoarse.",
          "You have never played so well together. It turns out that you had never been able to hear each other.",
          "You have never played so well together. The recording is shown to children: this is what a team sounds like.",
        ],
        paths([], [morale(4), xp("vision", 10)]),
      ),
      bal(
        "charisma",
        "sibling",
        "Go to the stand after the match all the same",
        "Clap. All of you. They are watching somewhere.",
        [
          "The lights go out while you are clapping.",
          "It feels a little silly.",
          "On television it does not look silly at all.",
          "Behind the fence there are two thousand people, in the dark. They have heard you, and they answer.",
        ],
        { success: [morale(4), rep(1)], triumph: [morale(8), rep(4)] },
      ),
      risky(
        "vision",
        "skipper",
        "Say what you think of the ones who did it",
        "It was forty people. Sixty thousand are paying for it.",
        [
          "Two of the forty know where you live.",
          "Everybody agrees, and nothing changes.",
          "It is quoted for a week, and forty people are quiet for once.",
          "It is quoted for a week. At the next match there are children behind that goal, because the others have given up their seats for them.",
        ],
        { disaster: [morale(-5)], success: [morale(4), rep(3)], triumph: [morale(7), rep(6)] },
      ),
    ],
  ),
  after(
    90,
    "nt-last-of-them",
    "The other ones have gone",
    ["skipper", "parent"],
    [
      "You find the photograph of your first match with {nation} in an old bag. Eleven faces. You go along the row with your finger. One has a restaurant, one is on television, one does not answer letters. You are the only one still here.",
      ["parent", "I have the same one here. You have no beard in it, and your socks are down."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Put it up on the wall of your room",
        "There. Next to the fire regulations.",
        [
          "The chambermaid tidies it away.",
          "It falls down every night at three.",
          "You say good night to them, which is silly, and sleep well.",
          "The young ones come and look at it one by one. They want to know everything about the one with the hat.",
        ],
        paths([], [morale(4)]),
      ),
      bal(
        "charisma",
        "skipper",
        "Ring every one of them this week",
        "It is me. The one with the socks.",
        [
          "The third one has died. Nobody had told you.",
          "Six of them answer. One thinks that you are selling something.",
          "Nine of them answer. You are on the telephone until your ear hurts.",
          "Nine of them answer, and eight come to the match. You see them in the stand, in a row, in the same order.",
        ],
        { disaster: [morale(-5)], success: [morale(6)], triumph: [morale(9), rep(2)] },
      ),
      risky(
        "vision",
        "skipper",
        "Take the same photograph again, with this team",
        "You stand there, where he stood. And pull your socks down.",
        [
          "The photographer has gone home.",
          "Everybody blinks.",
          "You hang them next to each other. Eleven boys, and eleven boys, and you.",
          "You hang them next to each other. The federation asks for both, and there is an empty frame beside them for the next one.",
        ],
        { disaster: [morale(-2)], success: [morale(6)], triumph: [morale(9), bond("skipper", 6)] },
      ),
    ],
  ),
];

/** More summers with a finals in them. */
export const LATER_FINALS: readonly StoryEvent[] = [
  chapter(
    "nt-finals-fourth",
    "Four years are only four summers",
    ["skipper", "sibling"],
    [
      "Another finals. You know by now that it is hotter than they say, that the bed is too short, and that you will remember every minute of it. There is a boy in the squad who was in primary school at your first one.",
      ["skipper", "He had an album with you in it. He told me. He made me swear not to tell you."],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Tell him to bring a long book",
        "And your own pillow. Trust me about the pillow.",
        [
          "He brings one as thick as a brick, and forgets his boots.",
          "He brings a film.",
          "He brings a book. By the second week nine people are waiting for it.",
          "By the second week nine people are waiting for it. He reads the last chapter out loud, on the bus, the night before the knockout.",
        ],
        paths([], [morale(5)]),
      ),
      bal(
        "charisma",
        "sibling",
        "Bring the album along",
        "Page nine. I want him to sign it for me.",
        [
          "You are not in it. It was another year.",
          "He goes red and stays that way until Sunday.",
          "He signs it. You sign it. It goes round the whole table.",
          "He signs it under your photo, and writes: “Thank you for page nine.”",
        ],
        { success: [morale(6)], triumph: [morale(9)] },
      ),
      risky(
        "vision",
        "skipper",
        "Say out loud that you are there to win it",
        "Not to take part. I have taken part.",
        [
          "It is on every front page, with an exclamation mark that you never said.",
          "They nod. Everybody says that.",
          "Somebody writes it on the board in the dining room. Nobody wipes it off.",
          "Somebody writes it on the board, and every one of them signs under it, the cook as well.",
        ],
        { disaster: [morale(-3), rep(-1)], success: [morale(6)], triumph: [morale(10), rep(3)] },
      ),
    ],
  ),
  chapter(
    "nt-finals-fifth",
    "You know the way to the sea",
    ["selector", "parent"],
    [
      "Hardly anybody goes to as many finals as this. The people at the airport do not ask for your passport. They ask whether you slept.",
      [
        "selector",
        "I have a favour to ask. Do not tell them how hard it is. Tell them how short it is.",
      ],
    ],
    [
      safe(
        "composure",
        "selector",
        "Tell them how short it is",
        "Look round this room. Four weeks, and you will look for it for the rest of your life.",
        [
          "Somebody starts to cry, and then it is several.",
          "They are eighteen. Four weeks are for ever.",
          "They look round the room.",
          "They look round the room. Nobody goes to bed, and nobody goes out. You all just sit there.",
        ],
        paths([], [morale(6)]),
      ),
      bal(
        "charisma",
        "parent",
        "Get everybody from home there, one last time",
        "All of you. The aunt as well. Find a bus.",
        [
          "The bus breaks down two borders away.",
          "They come, and argue about the hotel for a week.",
          "They come. You can pick them out of eighty thousand by the noise.",
          "They come. After the match you walk over, and eighty thousand people see who taught you everything.",
        ],
        {
          disaster: [morale(-3)],
          success: [morale(7), bond("parent", 5)],
          triumph: [morale(10), bond("parent", 9)],
        },
      ),
      risky(
        "pace",
        "selector",
        "Run as if it were your first",
        "I am going to be sick after every match. Do not mind me.",
        [
          "Your leg gives you a sign after ten minutes.",
          "You run as if it were your fifth.",
          "You are sick after every match, and grin.",
          "You are sick after every match, and grin. The boy next to you says that he has never been so ashamed of being tired.",
        ],
        {
          disaster: [morale(-4)],
          success: [morale(6), xp("pace", 15)],
          triumph: [morale(9), rep(4)],
        },
      ),
    ],
  ),
];

/** More evenings before a match that somebody goes home from. */
export const LATER_KNOCKOUTS: readonly StoryEvent[] = [
  chapter(
    "nt-knockout-old-shirt",
    "The kit man cannot sleep",
    ["skipper", "selector"],
    [
      "It is the night before the knockout. There is a light on in the laundry. The kit man is ironing the numbers for the third time. “If I stop,” he says, “it is tomorrow.”",
      [
        "skipper",
        "He has done this for thirty years. He has never seen a second half. He goes and counts the socks.",
      ],
    ],
    [
      safe(
        "composure",
        "skipper",
        "Fold a few with him",
        "Sleeves in first? Show me.",
        [
          "You fold them inside out. He does all of them again, and is happier.",
          "You fold until one. Neither of you says much.",
          "You fold until one, and then he sends you to bed like a child.",
          "He puts yours on top of the pile. In the collar there is something in very small stitches. You are not to tell anybody.",
        ],
        paths([], [morale(5)]),
      ),
      bal(
        "charisma",
        "selector",
        "Get him a seat on the bench",
        "He has never seen a second half. Tomorrow he sees one.",
        [
          "He faints before the first corner.",
          "There is a rule about the number of people on the bench.",
          "He sees it. He holds a pair of socks the whole time.",
          "He sees it all. In the last minute he is the first one on the pitch.",
        ],
        { disaster: [morale(-2)], success: [morale(6)], triumph: [morale(9), bond("selector", 5)] },
      ),
      risky(
        "vision",
        "skipper",
        "Tell him that you are afraid too",
        "I have counted the tiles in the shower. There are two hundred and twelve.",
        [
          "Now he is afraid for you as well.",
          "“Two hundred and fourteen,” he says.",
          "“Good,” he says. “The ones who are not afraid forget their shin pads.”",
          "“Good,” he says, and shows you a drawer with something from every knockout for thirty years. You are allowed to choose one thing. You choose a lace.",
        ],
        {
          disaster: [morale(-4)],
          success: [morale(6), xp("composure", 15)],
          triumph: [morale(9), xp("composure", 25)],
        },
      ),
    ],
  ),
  chapter(
    "nt-knockout-street",
    "The noise under the window",
    ["selector", "sibling"],
    [
      "Two thousand of the opponents' supporters have found out where you sleep. They have drums. It is one in the morning, and they are rather good.",
      [
        "selector",
        "The police say that it will be over by three. The police are tapping their feet.",
      ],
    ],
    [
      safe(
        "composure",
        "selector",
        "Move your mattress into the bathroom",
        "It is quiet in the bath. It is only short.",
        [
          "The tap drips.",
          "You sleep for four hours, folded in half.",
          "You sleep. In the morning there are five others in the corridor with bathtub backs, and all of them are laughing.",
          "You sleep like a child. The drummers have worn themselves out, and at the match their end is very quiet.",
        ],
        paths([], [morale(4)]),
      ),
      bal(
        "charisma",
        "sibling",
        "Open the window and wave",
        "Good evening! Do you know anything slower?",
        [
          "They do not. They know something louder.",
          "They wave back, and go on.",
          "They laugh. They play a lullaby, on drums, and then they go home.",
          "They laugh, they play a lullaby, and they shout your name. They will want to have that back tomorrow.",
        ],
        { disaster: [morale(-3)], success: [morale(6)], triumph: [morale(9), rep(3)] },
      ),
      risky(
        "strength",
        "selector",
        "Go down, with the whole team, and dance",
        "If nobody is sleeping, then nobody is sleeping.",
        [
          "There is a photograph. It is not possible to explain it.",
          "By the time you have your shoes on they have gone.",
          "Ten minutes. It is the best that you have felt for weeks.",
          "Ten minutes. The next day nobody on either side can look at the others without grinning, until the whistle goes.",
        ],
        { disaster: [morale(-5), rep(-2)], success: [morale(7)], triumph: [morale(10), rep(3)] },
      ),
    ],
  ),
];
