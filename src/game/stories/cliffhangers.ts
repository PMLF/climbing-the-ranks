import type { StoryEvent } from "../events";
import { bal, bond, moment, money, morale, rep, risky, safe, tag, xp } from "./build";

/** Scenes that answer something left open the week before. Each has its hint in `hints.ts`. */
export const CLIFFHANGERS: readonly StoryEvent[] = [
  moment(
    "open-crossed-out",
    "A thin line through your name",
    ["coach", "friend"],
    { minWeek: 3, maxWeek: 36, fit: true },
    [
      "The sheet for Saturday is still on {coach}'s desk, and the line through your name is still on the sheet. He sees you looking at it. He does not turn it over.",
      ["friend", "It was in pencil. I looked. Pencil is good. Pencil is a conversation."],
    ],
    [
      safe(
        "strength",
        "coach",
        "Say nothing, and train as if you had not seen it",
        "Morning, boss. Where do you want me?",
        [
          "You train so hard that by Thursday you can hardly lift your legs. He notices that instead.",
          "He says “good” twice all week, and both times to somebody else.",
          "On Friday there is a new sheet. The line has gone. You can still see where it was.",
          "On Friday he rubs it out while you are standing there, and hands you the rubber. “Keep it,” he says.",
        ],
        {
          disaster: [morale(-3)],
          success: [xp("strength", 30), bond("coach", 4)],
          triumph: [xp("strength", 45), bond("coach", 9)],
        },
      ),
      bal(
        "composure",
        "coach",
        "Ask him what the line means",
        "Is that a decision, or are you still thinking?",
        [
          "“It is a line,” he says. “You have just made it into a decision.”",
          "He was testing his pencil, he says. Neither of you believes it.",
          "He wanted to see the team without you in it. He says that he did not like the look of it.",
          "He gives you the pencil and asks who you would cross out. You talk for an hour, and you see the whole team with other eyes.",
        ],
        {
          disaster: [morale(-5), bond("coach", -4)],
          success: [morale(5), bond("coach", 4)],
          triumph: [xp("vision", 45), bond("coach", 8)],
        },
      ),
      risky(
        "composure",
        "coach",
        "Take the pencil and write your name again underneath",
        "There. Now I am on it twice.",
        [
          "He crosses that one out as well, without looking up, and this time in ink.",
          "“You spell it with a very big first letter,” he says. That is all he says.",
          "He looks at it for a long time. “All right,” he says. “The second one plays.”",
          "He laughs until he has to sit down. The sheet hangs in his office for the rest of the season, and so do you, in a way.",
        ],
        {
          disaster: [morale(-7), bond("coach", -7)],
          success: [morale(7), bond("coach", 6)],
          triumph: [tag("coach-backer"), morale(9)],
        },
      ),
    ],
  ),
  moment(
    "open-voicemail",
    "Four minutes and eleven seconds",
    ["agent", "parent"],
    { minAge: 18, minWeek: 3 },
    [
      "You play the message at breakfast. It is not a message. {agent} forgot to hang up. There is a car, a radio, and then {agent:his} voice, talking to somebody about you.",
      "“...no, he is good. He is very good. The question is whether he knows how good he is not.” Then the indicator, for a long time.",
      ["parent", "Who was that? Was that about you? Play it again."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Delete it, and never mention it",
        "It was nothing. Somebody sat on a telephone.",
        [
          "You delete it. You could recite it in your sleep, and once you do.",
          "You delete it, and then you spend the week working out what it meant.",
          "You delete it. By Wednesday it is a sentence like any other, and you know what to work on.",
          "You delete it. But the sentence was true, and you are the only one who heard it at the right moment.",
        ],
        {
          disaster: [morale(-5)],
          success: [xp("composure", 30)],
          triumph: [xp("composure", 50), morale(3)],
        },
      ),
      bal(
        "charisma",
        "agent",
        "Play it to your agent",
        "You rang me at twenty to twelve. I have the recording here. Shall we listen to it together?",
        [
          "It is explained to you as a compliment. It takes half an hour, and it gets longer each time.",
          "There is a long silence, and then a question about the weather where you are.",
          "“Yes,” says {agent}. “I said that. I would have said it to you, but you never ask.” So now you ask.",
          "You make a list together of everything that you are not good at yet. It is the most useful piece of paper that you own.",
        ],
        {
          disaster: [bond("agent", -7)],
          success: [bond("agent", 6), xp("vision", 25)],
          triumph: [bond("agent", 10), xp("technique", 50)],
        },
      ),
      risky(
        "vision",
        "agent",
        "Find out who was sitting in the other seat",
        "I only want to know one thing. Who was in the car?",
        [
          "It was the man who writes the contracts at your own club. Now he knows that you know.",
          "It was a brother-in-law, and he does not even like football.",
          "It was somebody from a bigger club. He had asked whether you listen. Now he has his answer.",
          "It was somebody from a bigger club, and he rings you himself. “You play your messages to the end,” he says. “I like that.”",
        ],
        {
          disaster: [bond("agent", -5), morale(-5)],
          success: [rep(3), morale(4)],
          triumph: [rep(6), morale(7)],
        },
      ),
    ],
  ),
  moment(
    "open-deleted-message",
    "This message was deleted",
    ["coach", "captain"],
    { minWeek: 4, maxWeek: 36 },
    [
      "You were quicker than he was. “He does not know yet. Keep it that way.” It had been on your screen for six seconds before {coach} deleted it. This morning he walks past you and studies the fire extinguisher.",
      [
        "captain",
        "He sent it to me as well, a minute later. So I know who does not know. Do not ask me. Please.",
      ],
    ],
    [
      safe(
        "composure",
        "coach",
        "Wait until he tells you himself",
        "You wanted to tell me something, boss. No hurry.",
        [
          "He does not tell you. You find out from the man who delivers the water.",
          "It takes him nine days. By then you have thought of eleven things, all of them worse.",
          "It takes him until lunch. You were going to get a day off, as a surprise. You still get it.",
          "He tells you in the evening. The under-tens have voted you their favourite player, and there is a drawing. It has six fingers on each hand.",
        ],
        {
          disaster: [morale(-6)],
          setback: [morale(-3)],
          success: [morale(5), bond("coach", 4)],
          triumph: [morale(9), bond("coach", 5)],
        },
      ),
      bal(
        "vision",
        "captain",
        "Work it out from the captain's face",
        "I will say some words, and you just carry on eating.",
        [
          "He gets up and eats in the car.",
          "You get as far as “it is not bad”. Then he puts his bread over his face.",
          "At “new position” he stops chewing. So you have two days to prepare for something that nobody has told you.",
          "At “new position” he stops chewing. You ask the analyst for the pictures that same evening, and on Monday you know the job better than the man who has it.",
        ],
        {
          disaster: [bond("captain", -5)],
          success: [xp("vision", 35)],
          triumph: [xp("vision", 50), bond("coach", 6)],
        },
      ),
      risky(
        "charisma",
        "coach",
        "Answer the message that is no longer there",
        "“He knows now.” I sent you that. Did you get it?",
        [
          "He did get it. He is not a man who likes to be read before he has finished writing.",
          "“My daughter does these things for me,” he says, and holds the telephone upside down.",
          "He has to laugh. He wanted to try you as the one who speaks to the team before the match. It would be nice, he says, if you acted surprised.",
          "He has to laugh. He wanted to try you as the one who speaks to the team before the match. You speak. Nobody looks at the floor.",
        ],
        {
          disaster: [bond("coach", -8), morale(-4)],
          success: [bond("coach", 6), bond("captain", 3)],
          triumph: [bond("coach", 9), bond("captain", 6), xp("charisma", 45)],
        },
      ),
    ],
  ),
  moment(
    "open-one-more-picture",
    "One more picture",
    ["coach", "parent2"],
    { minAge: 19, minWeek: 5, maxWeek: 24, fit: true },
    [
      "The doctor turns the screen towards you. It is your foot, in grey. He points at a thin white line and asks when you broke it. You have never broken it.",
      "It is old, he says. Ten years, perhaps more. It has healed by itself, a little crooked.",
      ["parent2", "The garage roof. You said it was only a bruise. You said it for a month."],
    ],
    [
      safe(
        "strength",
        "coach",
        "Do the dull exercises that he prints out",
        "Twenty minutes, every morning. With a towel. Fine.",
        [
          "By the second week the towel is what hurts.",
          "You do them for a fortnight, and then the paper is under the fridge.",
          "By spring you stand differently, and one of your boots is no longer worn down on one side.",
          "By spring you push off with a foot that you have never really used. Even the man with the stopwatch asks what has happened.",
        ],
        {
          disaster: [morale(-3)],
          success: [xp("pace", 30)],
          triumph: [xp("pace", 55)],
        },
      ),
      bal(
        "composure",
        "parent2",
        "Ask at home about the garage roof",
        "Tell me about it. All of it. What was I doing up there?",
        [
          "You were not supposed to know that somebody had pushed you. Now it is very quiet on the line.",
          "There are three versions, and in one of them there is a ladder.",
          "You had wanted to get the ball back. You had walked home on it, and played on it the next day.",
          "You had wanted to get the ball back. “We knew then,” they say. “Not that you would be good. That you would not stop.”",
        ],
        {
          disaster: [morale(-5)],
          success: [morale(5), bond("parent2", 5)],
          triumph: [morale(9), bond("parent2", 8)],
        },
      ),
      risky(
        "composure",
        "coach",
        "Ask him not to write it in the file",
        "It has held for ten years. Does anybody else have to know?",
        [
          "He has written it down already, and now he writes this down as well.",
          "He says no, politely, and prints it out twice.",
          "He looks at the door, and then at the picture. “It is a very old line,” he says, and closes the file.",
          "“What line?” he says. Then he shows you, off the record, how to look after it for another ten years.",
        ],
        {
          disaster: [bond("coach", -7), morale(-4)],
          success: [morale(5)],
          triumph: [morale(6), xp("strength", 40)],
        },
      ),
    ],
  ),
  moment(
    "open-ticket",
    "Somebody has collected your ticket",
    ["parent2", "friend"],
    { minWeek: 5 },
    [
      "The woman at the ticket window remembers it exactly. A grey coat, a thermos flask, and an envelope with the right money in it. “I said that family does not pay. The answer was: then he will know that I am here.”",
      "You know that thermos flask.",
      [
        "friend",
        "The one in the last row, behind the pillar? I thought that it was a scout. A very cold scout.",
      ],
    ],
    [
      safe(
        "charisma",
        "parent2",
        "Ring, and say nothing about it",
        "How was your weekend? Did you go anywhere nice?",
        [
          "“No,” says {parent2}. It is the first lie that you have ever heard from there, and it is about you.",
          "“Out and about,” says {parent2}. Then you talk about the neighbours.",
          "“Oh, a bit of fresh air,” says {parent2}. You can both hear the other one smiling.",
          "“You should lift your head more,” says {parent2}, and then it goes very quiet. You laugh until your battery is empty.",
        ],
        {
          disaster: [morale(-3)],
          success: [morale(5), bond("parent2", 4)],
          triumph: [morale(9), bond("parent2", 7), xp("vision", 25)],
        },
      ),
      bal(
        "vision",
        "friend",
        "Have the pillar seat replaced by a better one",
        "Row three, in the middle. Under the name of the thermos flask, if you have to.",
        [
          "The better seat stays empty. So does the one behind the pillar.",
          "The better seat is taken by a man with a drum.",
          "In row three there is a grey coat. You do not wave. You run a little more than usual.",
          "In row three there is a grey coat, and after an hour it is standing on the seat. You have never seen that before in your life.",
        ],
        {
          disaster: [morale(-5)],
          success: [morale(6), bond("parent2", 4)],
          triumph: [morale(10), bond("parent2", 8)],
        },
      ),
      risky(
        "composure",
        "parent2",
        "Run up to the last row after the next match",
        "Is that seat taken? No, stay where you are. Is there any tea left?",
        [
          "You run up sixty steps in studs, and sit down next to a complete stranger with a thermos flask.",
          "The seat is still warm. The bus went two minutes ago.",
          "“You play worse when you know that I am here,” says {parent2}. “That was when I was nine,” you say.",
          "You drink tea out of the lid until they turn off the lights. “I have been to eleven,” says {parent2}. “You only looked up once.”",
        ],
        {
          disaster: [morale(-4)],
          success: [morale(8), bond("parent2", 6)],
          triumph: [morale(12), bond("parent2", 10), xp("composure", 30)],
        },
      ),
    ],
  ),
  moment(
    "open-sunday-paper",
    "Page three on Sunday",
    ["journalist", "captain"],
    { minAge: 19, minWeek: 6 },
    [
      "{journalist} puts the page on the table, still warm from the printer. “DRESSING ROOM IS TIRED OF ITS STAR.” The star is you. Below it are three sentences from “somebody who changes next to him”.",
      [
        "journalist",
        "I can move it to page eleven. I cannot make it not true. Would you like to say anything?",
      ],
      ["captain", "I will find him. It will take me one lunch."],
    ],
    [
      safe(
        "composure",
        "journalist",
        "Read it to the end, and answer the three sentences",
        "The second one is fair. You can print that I said so.",
        [
          "It is printed that you agree with everything. It is on page one.",
          "It is printed as it is. You read it in the bakery, over somebody's shoulder.",
          "On Sunday most people only read your answer. It is shorter, and there is no anger in it.",
          "On Monday somebody puts a coffee on your place. There is no name on it. The second sentence never comes up again.",
        ],
        {
          disaster: [rep(-3), morale(-4)],
          success: [rep(3), xp("composure", 25)],
          triumph: [rep(4), morale(6), xp("composure", 40)],
        },
      ),
      bal(
        "charisma",
        "captain",
        "Read it out in the dressing room yourself",
        "I have something here. It is about me, and it was written by one of us. Shall I do the voices?",
        [
          "Nobody laughs. The one who said it is the only one who looks sorry, and it is not who you had hoped.",
          "People look at their socks. You have never seen so many interesting socks.",
          "By the third sentence somebody is laughing, and then somebody puts his hand up. “That was me. I had a bad week.”",
          "By the third sentence everybody is laughing. Then you go round, and each one says what gets on his nerves. It takes two hours, and the air is clear for a year.",
        ],
        {
          disaster: [morale(-6), bond("captain", -3)],
          success: [bond("captain", 5), morale(4)],
          triumph: [bond("captain", 8), morale(8), tag("dressing-room-friend")],
        },
      ),
      risky(
        "vision",
        "journalist",
        "Offer a better story for page three",
        "Forget that one. Do you want to know why the kitchen has two fridges?",
        [
          "Now there are two stories, and you are in both of them.",
          "The better story is good. It is on page four, opposite the other one.",
          "On Sunday page three is about the cook, who has fed the poor behind the stadium for ten years. Nobody misses the other one.",
          "On Sunday page three is about the cook. By Wednesday she has forty helpers, and {journalist} owes you something and knows it.",
        ],
        {
          disaster: [rep(-5), morale(-3)],
          success: [bond("journalist", 6), rep(2)],
          triumph: [bond("journalist", 12), rep(5)],
        },
      ),
    ],
  ),
  moment(
    "open-moved-peg",
    "The peg next to his",
    ["rival", "coach"],
    { minWeek: 3, maxWeek: 35 },
    [
      "Your things have moved overnight. Boots, towel, the photograph, everything in the same order, on the peg next to {rival}'s. He is sitting there already, with his elbows out.",
      ["rival", "It was not my idea. If it had been my idea you would be in the car park."],
      ["coach", "You two want the same shirt. So you can look at each other while you want it."],
    ],
    [
      safe(
        "composure",
        "rival",
        "Sit down and make yourself small",
        "Half each. The hook in the middle belongs to nobody.",
        [
          "By Friday the hook in the middle belongs to him, and so does the shelf.",
          "You both dress very slowly, so as not to touch. It takes twice as long as before.",
          "By Friday his elbows are in. He hands you your left boot without being asked.",
          "By Friday you know that he is sick before every match as well. Neither of you ever says it to anybody.",
        ],
        {
          disaster: [morale(-4)],
          success: [bond("rival", 6)],
          triumph: [bond("rival", 10), xp("composure", 30)],
        },
      ),
      bal(
        "technique",
        "rival",
        "Ask him to show you the thing that he does better",
        "That turn with the outside of your foot. How do you do it without looking down?",
        [
          "He shows you something else, very seriously. You practise it for a week before somebody tells you that it is a dance.",
          "“I just do it,” he says. You think that he really does not know.",
          "He shows you. Then he wants to know how you strike a dead ball. It is a fair price.",
          "He shows you until it is dark. The next day in training you do it to him. He swears, and then he claps.",
        ],
        {
          disaster: [morale(-4)],
          success: [xp("technique", 40), bond("rival", 4)],
          triumph: [xp("technique", 60), bond("rival", 7)],
        },
      ),
      risky(
        "composure",
        "coach",
        "Move your things back",
        "I sat over there when I got into the team. I think that I will stay there.",
        [
          "The next morning you find your things again. They are in the boiler room.",
          "He moves them, you move them, he moves them. In the end the kit man asks for a pay rise.",
          "“So you do want something,” says {coach}, and leaves you where you are.",
          "“So you do want something,” says {coach}. On Saturday the shirt is hanging on your old peg. It is the right one.",
        ],
        {
          disaster: [bond("coach", -7), morale(-4)],
          success: [morale(6), bond("coach", 3)],
          triumph: [morale(9), bond("coach", 7)],
        },
      ),
    ],
  ),
  moment(
    "open-the-vote",
    "Twenty-two votes to one",
    ["captain", "friend"],
    { minAge: 18, minWeek: 5, maxWeek: 36 },
    [
      "It comes out in the shower. While you were with the physio, the squad voted on who has to tell the manager that nobody can stand his music on the bus. It is one song. It is eleven minutes long. There were twenty-two votes for you.",
      ["friend", "The other one was for me. That was me. I thought that it would look better."],
      ["captain", "It is an honour, in a way. Think of it as an honour."],
    ],
    [
      safe(
        "vision",
        "captain",
        "Have the bus's loudspeaker break down",
        "These old buses. It would only take one cable.",
        [
          "He has a small loudspeaker of his own. It was a present. It is louder.",
          "It is mended before the first roundabout. The driver likes the song.",
          "It breaks down for three weeks. The manager hums it instead, but he gets tired before you do.",
          "It breaks down for good. In the silence people begin to talk to each other, right through the bus, and you win the card game.",
        ],
        {
          disaster: [morale(-3)],
          success: [morale(4), bond("captain", 3)],
          triumph: [morale(8), bond("captain", 6)],
        },
      ),
      bal(
        "charisma",
        "captain",
        "Tell him, in the name of the other twenty-two",
        "It is about the song, boss. I speak for a majority.",
        [
          "He asks for the names of the majority. You are the only one who is standing.",
          "“Which song?” he says. He plays it for you, all of it, so that you can be sure.",
          "It was played at his wedding. He tells you about it. After that it is on every second journey, and nobody complains again.",
          "It was played at his wedding. You tell the others, and on Saturday the whole bus sings it to him, all eleven minutes.",
        ],
        {
          disaster: [morale(-4)],
          success: [bond("captain", 5), morale(4)],
          triumph: [bond("captain", 7), morale(9), tag("dressing-room-friend")],
        },
      ),
      risky(
        "composure",
        "friend",
        "Demand a second vote, with a price on it",
        "I will do it. But whoever voted for me pays for dinner.",
        [
          "The second vote is twenty-three to nil, and one of them must have been yours.",
          "They all swear that they voted for {friend}. All twenty-two.",
          "Eleven of them pay. It is a good dinner, and you are allowed to choose the music.",
          "They all pay. There is enough for the dinner, a new loudspeaker and a trip to the sea, and you never have to tell the manager at all.",
        ],
        {
          disaster: [morale(-5), money(-0.3)],
          success: [morale(6), money(0.2)],
          triumph: [morale(10), bond("friend", 6), money(0.4)],
        },
      ),
    ],
  ),
];
