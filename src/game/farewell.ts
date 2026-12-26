import type { EventOption, StoryEvent } from "./events";
import type { Role } from "./people";
import { option } from "./preseason";

/**
 * Scenes about people leaving, and meeting again. They are written once and cast with
 * whoever it concerns: "{R}" stands for that person's role (a captain, a team-mate, the
 * manager). All of these roles are men in this version.
 */

export const REASONS = ["choice", "wants-out", "pushed-out", "sacked", "you-go"] as const;
export type DepartureReason = (typeof REASONS)[number];

interface Template {
  title: string;
  lines: { who?: "R" | "coach"; text: string }[];
  options: (role: Role) => EventOption[];
  withCoach?: boolean;
}

const stays = (role: Role) => [{ type: "stay" as const, role }];

const FAREWELLS: Record<DepartureReason, readonly [Template, ...Template[]]> = {
  choice: [
    {
      title: "A goodbye",
      lines: [
        { text: "{R} catches you by the lockers, a bag over one shoulder." },
        {
          who: "R",
          text: "I have agreed to go somewhere else. I wanted you to hear it from me first.",
        },
        { who: "R", text: "It is not about you. It is a chance I may not get twice." },
      ],
      options: (role) => [
        option(
          "wish",
          "safe",
          "composure",
          "Wish him well",
          "Go and take it. You earned it.",
          role,
          [
            "It comes out flat, as if you could not care less.",
            "An awkward handshake and not much else.",
            "He hugs you and promises to keep in touch.",
            "He presses a lucky coin into your hand. “Mine ran out here.”",
          ],
        ),
        option(
          "why",
          "balanced",
          "charisma",
          "Ask him what really decided it",
          "Why now? Truthfully.",
          role,
          [
            "It sounds like an accusation. He picks up his bag.",
            "He gives you the version he gave the press.",
            "He tells you about home, money and an offer he cannot turn down.",
            "You talk for an hour. He tells you what he wishes he had known at your age.",
          ],
          { triumph: [{ type: "xp", attribute: "composure", amount: 20 }] },
        ),
        option(
          "stay",
          "risky",
          "charisma",
          "Ask him to stay",
          "Do not go. Give it one more year.",
          role,
          [
            "“Easy for you to say.” You have never heard him so cold.",
            "He shakes his head. It is done.",
            "He sits back down, and after a long while, takes out his phone to call it off.",
            "He laughs, tears up the plan and says you owe him a season.",
          ],
          { success: stays(role), triumph: stays(role) },
        ),
      ],
    },
    {
      title: "One last lift",
      lines: [
        {
          text: "{R} offers you a lift home. He drives past your street without noticing, and then round the block again.",
        },
        {
          who: "R",
          text: "I sign on Thursday. Somewhere else. I have been trying to tell you since the bridge.",
        },
      ],
      options: (role) => [
        option(
          "drive",
          "safe",
          "composure",
          "Tell him to keep driving",
          "Go round again. I am in no hurry.",
          role,
          [
            "Neither of you says a word for three laps, and it is not the good kind of silence.",
            "He runs out of petrol, and then out of things to say.",
            "You go round until it is dark, and laugh about people who left years ago.",
            "He drives you all the way out to the sea. You get home at two, with sand in your shoes.",
          ],
          { triumph: [{ type: "morale", amount: 5 }] },
        ),
        option(
          "learn",
          "balanced",
          "vision",
          "Ask what he would do in your place",
          "If you were me, what would you do next?",
          role,
          [
            "“Drive more slowly,” he says, and that is all you get.",
            "He says that everybody has to find that out alone.",
            "He tells you the one thing he would have done sooner.",
            "He switches off the engine and goes through your whole game, one hand on the wheel as if it were the ball.",
          ],
          { triumph: [{ type: "xp", attribute: "vision", amount: 20 }] },
        ),
        option(
          "wait",
          "risky",
          "charisma",
          "Ask him to give it one more season",
          "You have not signed yet. Turn round.",
          role,
          [
            "“I knew you would make this difficult.” He stops the car, and you walk the rest.",
            "“It is done,” he says. “It was done in March.”",
            "He says nothing until your door. Then he takes out his phone and rings his agent.",
            "He turns the car round in the middle of the road. People sound their horns. He is staying.",
          ],
          { success: stays(role), triumph: stays(role) },
        ),
      ],
    },
    {
      title: "Boots on the bench",
      lines: [
        {
          text: "{R} is giving things away: shin pads, a kettle, a plant that somehow never died. There is a pair of boots on the bench with your name on a piece of tape.",
        },
        {
          who: "R",
          text: "I got an offer. I thought about it for a week, and I still said yes. The plant needs water on Mondays.",
        },
      ],
      options: (role) => [
        option(
          "plant",
          "safe",
          "composure",
          "Take the plant and shake his hand",
          "Mondays. I will write it down.",
          role,
          [
            "You drop it on the way to the car.",
            "It is a short goodbye. There are four more people behind you waiting for the kettle.",
            "“If it dies, do not tell me,” he says, and holds on to your hand a bit longer.",
            "He writes to you every Monday after that. One word: “Water.”",
          ],
        ),
        option(
          "speech",
          "balanced",
          "charisma",
          "Get the whole room to stand up for him",
          "Everybody up. He hates this, so do it properly.",
          role,
          [
            "Half of them have already gone home. He pretends not to mind.",
            "They clap, he goes red, and somebody asks about the kettle.",
            "They bang on the lockers until the kit man comes in to complain.",
            "They sing him all the way to his car. He has to sit in it for a while before he can drive.",
          ],
          { triumph: [{ type: "morale", amount: 6 }] },
        ),
        option(
          "boots",
          "risky",
          "charisma",
          "Give the boots back and tell him to stay",
          "I do not want these. I want you in them.",
          role,
          [
            "He looks at the boots, and puts them in the bin.",
            "“They would not fit me now,” he says. “I am already gone.”",
            "He sits down with the boots in his lap. The next day, all his things are back on the peg.",
            "“Damn you,” he says. He puts them on, right there, and goes out and trains.",
          ],
          { success: stays(role), triumph: stays(role) },
        ),
      ],
    },
  ],
  "wants-out": [
    {
      title: "Clearing the locker",
      lines: [
        { text: "{R} is emptying his locker, hard enough for the whole room to hear." },
        { who: "R", text: "I have asked to leave. I cannot do this place any more." },
        { who: "R", text: "And you know you are part of why." },
      ],
      options: (role) => [
        option(
          "silent",
          "safe",
          "composure",
          "Say nothing and let him go",
          "(You hold his eye and say nothing.)",
          role,
          [
            "He takes your silence as agreement, and tells people so.",
            "He leaves without looking back.",
            "He pauses at the door, nods once and goes.",
            "Your calm takes the heat out of it. “Maybe it was not all you,” he says.",
          ],
        ),
        option(
          "sorry",
          "balanced",
          "charisma",
          "Apologise for your part",
          "If I made it worse, I am sorry.",
          role,
          [
            "“Too late for that,” and the locker slams.",
            "He shrugs. The damage is done.",
            "He accepts it. You part on decent terms.",
            "He stops packing. “Say that again.” By the evening he has withdrawn the request.",
          ],
          { triumph: stays(role) },
        ),
        option(
          "running",
          "risky",
          "composure",
          "Tell him he is running away",
          "So that is it? You run?",
          role,
          [
            "It ends with the two of you being pulled apart.",
            "He calls you something that cannot be taken back.",
            "It stings, and he knows you are right. He still goes.",
            "He glares, then unpacks. “Fine. I am staying to beat you.”",
          ],
          { triumph: stays(role) },
        ),
      ],
    },
    {
      title: "The other end of the car park",
      lines: [
        {
          text: "For a week {R} has parked at the other end of the car park. Today he waits there until you come.",
        },
        {
          who: "R",
          text: "I have told them I want to go. You will hear a reason. That will not be the real one.",
        },
        { who: "R", text: "The real one is that I am tired of being angry with you." },
      ],
      options: (role) => [
        option(
          "nod",
          "safe",
          "composure",
          "Let him say it, and leave it there",
          "All right. Look after yourself.",
          role,
          [
            "“That is it?” he says. “That is exactly what I mean.”",
            "He gets into the car and does not look up again.",
            "He nods. It is the calmest talk the two of you have had for a year.",
            "He winds down the window. “You could have shouted,” he says. “Thank you.”",
          ],
        ),
        option(
          "ask",
          "balanced",
          "charisma",
          "Ask him when it went wrong",
          "Tell me when it started. I would like to know.",
          role,
          [
            "He gives you the date. He gives you the minute.",
            "“If you have to ask,” he says.",
            "It was something you said on a bus and forgot. He did not. You part on better terms.",
            "It takes an hour, on the bonnet of his car, and at the end he rings the office and says forget it.",
          ],
          { triumph: stays(role) },
        ),
        option(
          "stay",
          "risky",
          "composure",
          "Tell him to stay and be angry with you",
          "Then be angry. Just do it here, where I can use it.",
          role,
          [
            "He tells the others that you laughed at him. It is not a good week.",
            "“You always need the last word,” he says, and has it himself.",
            "He almost smiles. He still goes.",
            "He looks at you for a long time. On Monday he parks next to you.",
          ],
          { triumph: stays(role) },
        ),
      ],
    },
  ],
  "pushed-out": [
    {
      title: "Told to find a club",
      withCoach: true,
      lines: [
        { text: "{coach} has told {R} to find another club. {R} finds you in the car park." },
        { who: "R", text: "He wants me gone. Did you know about this?" },
      ],
      options: (role) => [
        option(
          "out",
          "safe",
          "composure",
          "Say you are sorry and stay out of it",
          "I am sorry. I did not know.",
          role,
          [
            "He thinks you did know.",
            "“Everyone is sorry,” he says.",
            "He thanks you for being honest.",
            "He says you are the only one who bothered to look him in the eye.",
          ],
        ),
        option(
          "word",
          "balanced",
          "charisma",
          "Promise to put in a word, quietly",
          "Let me talk to him. No promises.",
          "coach",
          [
            "The manager does not like being lobbied, least of all by you.",
            "The manager listens and changes nothing.",
            "The manager hears you out. It is not enough, but he notes who spoke up.",
            "The manager sleeps on it and keeps him.",
          ],
          { disaster: [{ type: "tag", tag: "coach-doubts" }], triumph: stays(role) },
        ),
        option(
          "fight",
          "risky",
          "charisma",
          "Go to the manager now and fight for him",
          "Give me five minutes with the boss.",
          "coach",
          [
            "“You can go with him,” the manager says, and he is not joking.",
            "You are thrown out of the office.",
            "The manager is furious, then thoughtful. He stays.",
            "The manager says he wishes more of the squad had your nerve. He stays.",
          ],
          {
            disaster: [{ type: "tag", tag: "coach-doubts" }],
            success: stays(role),
            triumph: [...stays(role), { type: "tag", tag: "coach-backer" }],
          },
        ),
      ],
    },
    {
      title: "A number with somebody else on it",
      withCoach: true,
      lines: [
        {
          text: "The new list of shirt numbers is on the wall, and {R} is not on it. {coach} walks past without stopping.",
        },
        { who: "R", text: "Nobody told me. I had to read it on a wall, next to the lunch menu." },
      ],
      options: (role) => [
        option(
          "sit",
          "safe",
          "composure",
          "Sit with him until he has read it enough",
          "Come on. The soup is bad anyway.",
          role,
          [
            "“I do not need anyone to sit with me,” he says, loudly.",
            "He eats nothing, and neither do you.",
            "After a while he asks you what you would do. You tell him, and he listens.",
            "He says that you will be the one he rings when he has found somewhere. He does.",
          ],
        ),
        option(
          "letter",
          "balanced",
          "vision",
          "Help him to find a good club",
          "Who do you know? No, better: who knows you?",
          role,
          [
            "The first person you ring tells the newspapers.",
            "Everyone says that they will ring back.",
            "By Friday there are three clubs, and one of them is a good one.",
            "By Friday there are four, and he chooses. He leaves with his head up.",
          ],
          { triumph: [{ type: "morale", amount: 5 }] },
        ),
        option(
          "wall",
          "risky",
          "charisma",
          "Take the list down and carry it to the manager",
          "There is a mistake on this. I have brought it with me.",
          "coach",
          [
            "He takes the list, crosses out your name as well, and hands it back.",
            "“There is no mistake,” he says, without looking up.",
            "He looks at the list for a long time. That evening there is a new one, with one more name.",
            "“Good,” he says. “I wondered whether anybody would.” The name goes back up in his own handwriting.",
          ],
          {
            disaster: [{ type: "tag", tag: "coach-doubts" }],
            success: stays(role),
            triumph: [...stays(role), { type: "tag", tag: "coach-backer" }],
          },
        ),
      ],
    },
  ],
  sacked: [
    {
      title: "The manager's last morning",
      lines: [
        { text: "The whiteboard is already wiped. {R} is putting photographs into a box." },
        { who: "R", text: "They have let me go. Do not look like that, it is the job." },
      ],
      options: (role) => [
        option(
          "thanks",
          "safe",
          "composure",
          "Thank him for the chance",
          "You gave me a chance. Thank you.",
          role,
          [
            "Your voice goes, and he has to comfort you instead.",
            "He nods without really hearing it.",
            "“You were worth it,” he says.",
            "He writes a number on a card. “Wherever I end up, ring me.”",
          ],
        ),
        option(
          "advice",
          "balanced",
          "vision",
          "Ask what you still need to learn",
          "What should I work on?",
          role,
          [
            "“Reading the room, for a start.”",
            "He is too tired for it today.",
            "He draws it on the empty board.",
            "He talks you through your whole game. You will remember it for years.",
          ],
          {
            success: [{ type: "xp", attribute: "vision", amount: 15 }],
            triumph: [{ type: "xp", attribute: "vision", amount: 35 }],
          },
        ),
        option(
          "public",
          "risky",
          "charisma",
          "Say publicly that the club is wrong",
          "I will say it to anyone who asks.",
          role,
          [
            "The board hears, and your next contract talk is very short.",
            "It causes a fuss and helps nobody.",
            "He is moved that you would stick your neck out.",
            "Supporters take up your words. He leaves to applause.",
          ],
          {
            disaster: [{ type: "reputation", amount: -6 }],
            triumph: [{ type: "reputation", amount: 5 }],
          },
        ),
      ],
    },
    {
      title: "On the radio",
      lines: [
        {
          text: "You hear it on the car radio, at a red light. When you get to the ground, {R} is still taking training, because nobody has told him that it is official.",
        },
        { who: "R", text: "I saw the photographers. I thought that I would finish the drill." },
      ],
      options: (role) => [
        option(
          "finish",
          "safe",
          "composure",
          "Finish the drill with him",
          "Same again, from the left?",
          role,
          [
            "Nobody can hit a pass. It is the worst session of the year.",
            "You finish it in silence.",
            "It is the best session of the year. He blows the whistle, and nobody goes in.",
            "He gives you the whistle. “In case you ever need one,” he says.",
          ],
          { triumph: [{ type: "morale", amount: 4 }] },
        ),
        option(
          "asks",
          "balanced",
          "vision",
          "Ask him what he saw in you",
          "Why did you pick me? The first time.",
          role,
          [
            "“We had injuries,” he says.",
            "He cannot remember, and it hurts him more than you.",
            "“You looked over your shoulder before the ball came,” he says. “Nobody else did.”",
            "He tells you about a wet Tuesday that you had forgotten, and every single thing you did on it.",
          ],
          {
            success: [{ type: "xp", attribute: "vision", amount: 15 }],
            triumph: [{ type: "xp", attribute: "vision", amount: 35 }],
          },
        ),
        option(
          "walk",
          "risky",
          "charisma",
          "Walk him out past the photographers",
          "We go through the front. All of us.",
          role,
          [
            "Someone shouts a question, and you answer it. That was a mistake.",
            "It makes the pictures bigger, and nothing else.",
            "He keeps his back straight all the way to the car.",
            "The whole squad walks out behind him. It is on every front page, and he comes out of it well.",
          ],
          {
            disaster: [{ type: "reputation", amount: -5 }],
            triumph: [{ type: "reputation", amount: 5 }],
          },
        ),
      ],
    },
  ],
  "you-go": [
    {
      title: "Your turn to leave",
      lines: [
        { text: "Your boots are in a carrier bag. {R} is waiting by the gate." },
        { who: "R", text: "So it is true, then. You are going." },
      ],
      options: (role) => [
        option(
          "thank",
          "safe",
          "composure",
          "Thank him for everything",
          "I would not be going without you.",
          role,
          [
            "It sounds rehearsed.",
            "He pats your shoulder and walks off.",
            "He pretends something is in his eye.",
            "He gives you the dressing room's farewell: all of them, out of nowhere, singing.",
          ],
        ),
        option(
          "explain",
          "balanced",
          "charisma",
          "Explain why you are going",
          "I have to find out how good I am.",
          role,
          [
            "He hears that this place was never good enough for you.",
            "He does not really understand.",
            "He understands. He would have done the same.",
            "“Then go and find out. And tell me what it is like up there.”",
          ],
        ),
        option(
          "outgrown",
          "risky",
          "charisma",
          "Say you have outgrown the place",
          "Honestly? I am better than this.",
          role,
          [
            "It goes round the club in an hour. You will not be welcomed back.",
            "He looks at you for a long time and turns away.",
            "“Arrogant,” he grins. “Prove it.”",
            "He roars with laughter. “At last, some nerve. Go on.”",
          ],
          { disaster: [{ type: "reputation", amount: -4 }] },
        ),
      ],
    },
    {
      title: "The last one out",
      lines: [
        {
          text: "You have handed in your key, your parking card and a tracksuit that was never yours. {R} is sitting on your peg.",
        },
        {
          who: "R",
          text: "They have already asked me who should get it. I said that it was still warm.",
        },
      ],
      options: (role) => [
        option(
          "sit",
          "safe",
          "composure",
          "Sit down next to him for a minute",
          "Move up.",
          role,
          [
            "Your lift is waiting, and sounds its horn the whole time.",
            "You both look at the floor. It could do with a clean.",
            "Neither of you says much. It is a good minute.",
            "He has scratched your initials into the wood behind the hook. They are small, and they are staying.",
          ],
          { triumph: [{ type: "morale", amount: 5 }] },
        ),
        option(
          "choose",
          "balanced",
          "vision",
          "Tell him who should have the peg",
          "Give it to the quiet one. You will see.",
          role,
          [
            "“He left yesterday,” he says. You had not noticed.",
            "He writes it down and does not look sure.",
            "He nods. He had thought of the same one.",
            "The quiet one sends you a photo in September. He is on the peg, and he has just scored.",
          ],
        ),
        option(
          "back",
          "risky",
          "charisma",
          "Tell him that you will be back one day",
          "Keep it warm. I am coming back.",
          role,
          [
            "“They all say that,” he says, and he sounds tired.",
            "He smiles, and does not believe you.",
            "“Then bring something for the shelf,” he says. By that he means a trophy.",
            "He takes out a pen and writes it on the wall, with the date, and makes you sign it.",
          ],
        ),
      ],
    },
    {
      title: "A form in three copies",
      lines: [
        {
          text: "Before you can leave, somebody has to sign that you have given everything back. {R} is standing in the doorway of the kit room and reading the list out loud.",
        },
        {
          who: "R",
          text: "Eleven shirts, four pairs of shorts, one kettle. A kettle? Whose kettle is that?",
        },
      ],
      options: (role) => [
        option(
          "kettle",
          "safe",
          "composure",
          "Leave the kettle here",
          "It stays. Somebody has to make the tea.",
          role,
          [
            "It is not yours. It never was, and its owner has been looking for it since Christmas.",
            "It goes on the list as missing all the same.",
            "He puts it back on the shelf, exactly where it was.",
            "He writes your name on it with a marker. Nobody else will ever be allowed to use it.",
          ],
        ),
        option(
          "ask",
          "balanced",
          "vision",
          "Ask what you could have done better here",
          "Before you sign it. What would you have told me, if I had asked?",
          role,
          [
            "He has a list for that as well, and it is longer.",
            "“Nothing now,” he says, and signs.",
            "He thinks about it, and says one thing. You write it on the back of your hand.",
            "He says one thing, and it is the thing that you had always hoped nobody had noticed. Now you can do something about it.",
          ],
          {
            success: [{ type: "xp", attribute: "vision", amount: 15 }],
            triumph: [{ type: "xp", attribute: "vision", amount: 25 }],
          },
        ),
        option(
          "keep",
          "risky",
          "charisma",
          "Keep one shirt, and say so",
          "Ten shirts. You can count them. Ten.",
          role,
          [
            "It is taken off your last wages, with a letter.",
            "He counts them again. You put it back.",
            "“Ten,” he says, and does not look at the bag.",
            "“Ten,” he says, and puts another one on top. It is the one from your first match.",
          ],
        ),
      ],
    },
    {
      title: "The wrong exit",
      lines: [
        {
          text: "You have said goodbye to everybody and driven off, and now you are back, because you left your passport in your locker. {R} is still there.",
        },
        { who: "R", text: "That was a lovely speech. Do we have to do all of it again?" },
      ],
      options: (role) => [
        option(
          "quick",
          "safe",
          "composure",
          "Take the passport and go",
          "I was never here.",
          role,
          [
            "The door shuts behind you, with the passport on the other side of it.",
            "It is a very long corridor the second time.",
            "He salutes. You are laughing until you reach the motorway.",
            "He salutes. When you open the passport at the border, there is a team photo in it.",
          ],
        ),
        option(
          "real",
          "balanced",
          "charisma",
          "Say what you left out the first time",
          "I forgot something else. I was happy here.",
          role,
          [
            "He looks at his watch, and then he is sorry that he did.",
            "“You will be happy there as well,” he says, and it does not help.",
            "It is quiet for a moment. “So were we,” he says.",
            "It is quiet for a moment. “So were we,” he says, and walks you to the car, and waves until you are round the corner.",
          ],
        ),
        option(
          "again",
          "risky",
          "charisma",
          "Give the whole speech again",
          "Dear friends. When I first came through that door...",
          role,
          [
            "Two new players walk in halfway through and think that it is for them.",
            "He goes on tidying up.",
            "He claps in all the wrong places.",
            "He knows it by heart already, and says it with you, louder and better.",
          ],
        ),
      ],
    },
    {
      title: "Somebody has to have your locker",
      lines: [
        {
          text: "Inside the door of your locker there are nine names, scratched one under the other: everybody who had it before you. Yours is the tenth. {R} has brought a screwdriver.",
        },
        {
          who: "R",
          text: "They are getting new ones in the summer. I thought that you might want the door.",
        },
      ],
      options: (role) => [
        option(
          "stay",
          "safe",
          "composure",
          "Ask him to put it on the new one",
          "It belongs here. Number eleven will want to know.",
          role,
          [
            "By August it has been thrown away.",
            "It does not fit the new ones. He leans it against the wall.",
            "He screws it on. It is crooked, and it is staying.",
            "He screws it on. In the autumn he sends you a photo, and there is an eleventh name.",
          ],
        ),
        option(
          "ring",
          "balanced",
          "vision",
          "Look for the other nine",
          "Do you know who they were? All of them?",
          role,
          [
            "Two of them owe him money.",
            "He knows four. The others are only names.",
            "He knows seven, and tells you about them until the lights go out.",
            "He knows all nine. The first one still comes to every match, and you find him in row four and shake his hand.",
          ],
        ),
        option(
          "take",
          "risky",
          "strength",
          "Take the door with you",
          "Hold it at the bottom. It goes on the back seat.",
          role,
          [
            "It goes through the back window.",
            "It is too long by the width of a hand.",
            "It hangs in your new hall. Visitors ask, and you tell them.",
            "It hangs in your new hall. The first thing that you do is scratch the name of the club into it, so that you never have to explain.",
          ],
        ),
      ],
    },
  ],
};

export const REUNION_TONES = ["warm", "cold", "warm-again", "cold-again"] as const;
export type ReunionTone = (typeof REUNION_TONES)[number];

/** How a meeting begins. "{R}" is the person. */
type Meeting = [title: string, text: string, says: string];

const REUNIONS: Record<ReunionTone, readonly Meeting[]> = {
  warm: [
    [
      "A familiar face",
      "In the tunnel, in the other colours, is {R}.",
      "Look at you. You have grown. Still lacing your boots like that?",
    ],
    [
      "The voice behind you",
      "You know the voice before you turn round. {R} is here with this week's opponents.",
      "I told them everything about you. I left out the thing with the bus.",
    ],
    [
      "Two coffees",
      "The hotel is full of people in tracksuits. One of them, {R}, has already ordered for you.",
      "No sugar. You see? I remember the important things.",
    ],
    [
      "On the wrong side",
      "{R} walks out to warm up at the other end, stops halfway, and comes over.",
      "It is strange to see you from here. You looked smaller next to me.",
    ],
    [
      "The same old laugh",
      "Somebody laughs in the corridor, and you would know that laugh anywhere. {R} has two children by the hand.",
      "This is the one I told you about. No, not the funny one. The other one.",
    ],
  ],
  cold: [
    [
      "Unfinished business",
      "In the tunnel, in the other colours, is {R}, and he has seen you.",
      "I wondered whether you would have the nerve to look at me.",
    ],
    [
      "A hand that does not come out",
      "The teams are shaking hands. {R} is the last one in the row, with both hands behind his back.",
      "You have not changed. I was hoping that you had.",
    ],
    [
      "Across the car park",
      "{R} gets off the other bus and stands there until you have seen him.",
      "They asked me what you were like. I took my time over that answer.",
    ],
    [
      "Two names on a list",
      "They have put you both down for the same interview before the match, on the same small sofa. {R} is already on it, in the middle.",
      "I will move up when they turn the camera on.",
    ],
  ],
  "warm-again": [
    [
      "Him again",
      "You see {R} before he sees you. It has been a few years.",
      "They told me you were still going. I said, of course he is.",
    ],
    [
      "Older, both of you",
      "{R} is in the other camp again. He looks at your hair, and you look at his.",
      "Not one word. You first, then me, and then we stop.",
    ],
    [
      "A habit by now",
      "Every few years it happens: a fixture list, a tunnel, and {R}.",
      "We should do this on purpose some day. With food.",
    ],
    [
      "The thing with the bus",
      "{R} is telling somebody a story at the side of the pitch. You hear your own name, and then the word “bus”.",
      "There he is. Ask him yourself. Ask him about the bus.",
    ],
    [
      "One row of seats",
      "You come out early to look at the pitch. Somebody is already sitting there, in the third row, with his feet up. It is {R}.",
      "I always come out early. I got that from you, I think. Or you from me.",
    ],
  ],
  "cold-again": [
    [
      "Still not forgotten",
      "{R} is with the other team again. The years have not made him any friendlier.",
      "I had hoped you would have stopped by now.",
    ],
    [
      "The same look",
      "It has been years, and {R} still looks at you as if it had been yesterday.",
      "Do you know, I cannot even remember how it started. I only remember that it was you.",
    ],
    [
      "The wrong door",
      "You open the wrong door at the wrong ground, and in the room behind it is {R}, with one boot on.",
      "All these doors, and you find that one.",
    ],
  ],
};

/** How many ways there are of meeting someone again in this mood. */
export const reunionWords = (tone: ReunionTone): number => REUNIONS[tone].length;

type Answer = readonly [label: string, reply: string, outcomes: [string, string, string, string]];
/** What the player can do about it: a safe, a balanced and a risky answer. */
type Answers = readonly [Answer, Answer, Answer];

const TALK: Answer = [
  "Take a minute to clear the air",
  "Have you got a minute? Properly.",
  [
    "An old argument starts again and the referee has to wait.",
    "Neither of you finds the words.",
    "Whatever it was, it matters less now.",
    "By the time the teams walk out, it is as if you never parted.",
  ],
];
const NEEDLE: Answer = [
  "Promise him an afternoon to forget",
  "Hope you slept well. You will need it.",
  [
    "He says he will make you pay for that, and he means it.",
    "He is not amused, and neither is your manager.",
    "He grins. It is on, and you are sharper for it.",
    "You see it in his face: you are already inside his head.",
  ],
];

const WARM_ANSWERS: readonly Answers[] = [
  [
    [
      "Shake hands and get your head right",
      "Good to see you. After the match.",
      [
        "You are still thinking about it at half-time.",
        "A stiff handshake that stays with you.",
        "A quick, decent moment, and your mind is on the game.",
        "He pulls you into a hug in front of both teams.",
      ],
    ],
    [
      "Ask how he really is",
      "And you? Not the version for the cameras.",
      [
        "He tells you. The bus is waiting, and it is not a short story.",
        "“Fine,” he says. You both know that it is the version for the cameras.",
        "It is a good minute, and it does you both good.",
        "He says that nobody has asked him that in a year.",
      ],
    ],
    NEEDLE,
  ],
  [
    [
      "Give him your number again, for later",
      "It is a new one. Use it this time.",
      [
        "You spend the first half wondering whether it was wise to be seen laughing.",
        "He writes it on his hand, and washes his hands.",
        "He rings on Sunday. You talk about everything but the match.",
        "There is a message before you are home: a photo of the two of you, years ago, with terrible hair.",
      ],
    ],
    [
      "Swap shirts now, before anyone can lose",
      "Now. In an hour one of us will be in a mood.",
      [
        "Your kit man sees it. He has not brought a second one.",
        "His is two sizes too small, and somebody takes a picture.",
        "You hang it up at home, next to the old one.",
        "Under his, he has one of yours on. He has kept it all this time.",
      ],
    ],
    [
      "Bet him dinner on the match",
      "The loser pays. The winner chooses. You will hate it.",
      [
        "Somebody hears the word “bet”, and you both have to explain it to a man in a blazer.",
        "He has become careful with money. He says that he will think about it.",
        "You shake on it. You have rarely wanted a dinner so much.",
        "By kick-off both dressing rooms know, and nobody wants to be the reason that you pay.",
      ],
    ],
  ],
  [
    [
      "Show him a photo from home",
      "Quick. Look. This is the kitchen, before and after.",
      [
        "Your manager sees two telephones in the tunnel, and one of them is yours.",
        "The screen has gone black. You both look at your own faces.",
        "He has one of his own. His is worse, and you both feel better.",
        "He has one of his own. By the time the referee comes there are nine of you standing round two telephones.",
      ],
    ],
    [
      "Ask him what he would tell your team",
      "If you were still one of us, what would you say about them?",
      [
        "He tells you, and all of it is wrong, and he enjoyed it.",
        "“That I miss you,” he says. It is no use at all.",
        "He says nothing. He only looks at their full-back, once, for a little too long.",
        "“That you should shoot more,” he says. You shoot more.",
      ],
    ],
    [
      "Do the old handshake, all of it",
      "Do you still know it? The long one?",
      [
        "He remembers the version with the jump. You remember the one without.",
        "Your hands have forgotten it.",
        "All eleven parts. Half of the stand is watching, and nobody understands any of it.",
        "All eleven parts. By Monday children are doing it in both towns.",
      ],
    ],
  ],
];

const COLD_ANSWERS: readonly Answers[] = [
  [
    [
      "Shake hands and get your head right",
      "Good to see you. After the match.",
      [
        "You are still thinking about it at half-time.",
        "A stiff handshake that stays with you.",
        "A quick, decent moment, and your mind is on the game.",
        "He holds on to your hand a second longer. It is as close to peace as you will get.",
      ],
    ],
    TALK,
    NEEDLE,
  ],
  [
    [
      "Nod, and keep walking",
      "Afternoon.",
      [
        "He says something behind your back, and you turn round. That was what he wanted.",
        "It is a long way to the dressing room with somebody looking at you.",
        "You are past him, and it is over, and you can think about football.",
        "“Is that all?” he says. That is all. He is still standing there when you look back.",
      ],
    ],
    [
      "Say that you were wrong too",
      "It was not only you. I have had time to think about it.",
      [
        "“Not only me?” he says. It was the word “only”.",
        "He nods, as you nod at somebody who has got your order wrong.",
        "He does not know what to do with that. In the end he puts out his hand.",
        "He looks at the floor for a while. “I had a speech ready,” he says. “Now what do I do with it?”",
      ],
    ],
    [
      "Tell him that you never think about him",
      "Sorry, where was it that we met?",
      [
        "He tells you where, and when, and what you said. He has thought about it a lot.",
        "It sounded better in your head.",
        "One of his new team-mates laughs, and he has to laugh too.",
        "He goes looking for you all afternoon, and forgets the ball.",
      ],
    ],
  ],
];

const reunionOptions = (tone: ReunionTone, role: Role, words: number): EventOption[] => {
  const all = tone.startsWith("warm") ? WARM_ANSWERS : COLD_ANSWERS;
  const [safe, balanced, risky] = all[words % all.length]!;
  return [
    option("shake", "safe", "composure", safe[0], safe[1], role, safe[2]),
    option("talk", "balanced", "charisma", balanced[0], balanced[1], role, balanced[2]),
    option("needle", "risky", "composure", risky[0], risky[1], role, risky[2], {
      triumph: [{ type: "xp", attribute: "composure", amount: 20 }],
    }),
  ];
};

/** Puts a role into the "{R}" places of a template. */
function cast(role: Role, lines: Template["lines"]): StoryEvent["lines"] {
  return lines.map((line) => ({
    who: line.who === "R" ? role : line.who,
    text: line.text.replaceAll("{R}", `{${role}}`),
  }));
}

/** How many ways there are of telling a goodbye for this reason. */
export const farewellWords = (reason: DepartureReason): number => FAREWELLS[reason].length;

export function farewellEvent(
  reason: DepartureReason,
  role: Role,
  words = 0,
): StoryEvent | undefined {
  const template = FAREWELLS[reason][words];
  if (!template) return undefined;
  return {
    id: `farewell:${reason}:${role}${words > 0 ? `:${words}` : ""}`,
    title: template.title,
    roles: template.withCoach ? [role, "coach"] : [role],
    weight: 0,
    followUp: true,
    lines: cast(role, template.lines),
    options: template.options(role),
  };
}

export function reunionEvent(tone: ReunionTone, role: Role, words = 0): StoryEvent | undefined {
  const meeting = REUNIONS[tone][words];
  if (!meeting) return undefined;
  const [title, text, says] = meeting;
  return {
    id: `reunion:${tone}:${role}:${words}`,
    title,
    roles: [role],
    weight: 0,
    followUp: true,
    lines: cast(role, [{ text }, { who: "R", text: says }]),
    options: reunionOptions(tone, role, words),
  };
}
