import type { StoryEvent } from "../events";
import { bal, bond, moment, money, morale, rep, risky, safe, tag, xp } from "./build";

/**
 * The career rival (see `peer.ts`): how the player comes across him, and what is said when they
 * meet, when one of them wins, when one is far above the other, and at the end. Each `share` is
 * how likely the scene is in a week that calls for it.
 */
export const PEER: readonly StoryEvent[] = [
  {
    ...moment(
      "peer-trial",
      "The other one",
      ["peer", "parent"],
      { peer: "new" },
      [
        "On the last day of a trial, years ago, a man with a clipboard kept looking from you to another boy and back again. The other boy was {peer}. This morning he is in the paper, in the shirt of his first real club.",
        [
          "parent",
          "I remember him. His father had a flask and never offered it to anybody. Which of you did they take, in the end?",
        ],
        "Neither. There is a message on your phone from a number you do not know: “Saw your name on a team sheet. So you did not give up either.”",
      ],
      [
        safe(
          "composure",
          "peer",
          "Write back and wish him luck",
          "Good luck. I mean it. See you out there.",
          [
            "He sends back a thumb. You look at that thumb for longer than you should.",
            "“You too,” he writes. It could mean anything.",
            "“You too. You were better than me on the Tuesday.” You had forgotten the Tuesday. He had not.",
            "He writes back at once, and you talk until midnight about a trial that nobody else remembers.",
          ],
          { success: [bond("peer", 6), morale(3)], triumph: [bond("peer", 14), morale(5)] },
        ),
        bal(
          "vision",
          "parent",
          "Find out how he has been doing",
          "Read me the bit about him again. Slowly.",
          [
            "He has more goals, more games and better hair. It is a long breakfast.",
            "There are four lines about him and none about you.",
            "He has had the same three years as you: a bench, a bus and an injury. It helps to know.",
            "You read everything there is, and see what he did that you have not done yet. You start on it that afternoon.",
          ],
          {
            disaster: [morale(-4)],
            success: [morale(3)],
            triumph: [xp("vision", 35), xp("technique", 25)],
          },
        ),
        risky(
          "charisma",
          "peer",
          "Tell him that you will get there first",
          "I did not give up. And I am going to be there before you.",
          [
            "He shows it to his whole dressing room. You hear about it from three different people.",
            "“We will see,” he writes. You wish that he had been angrier.",
            "“Where is there?” he asks. Neither of you knows. It feels like a bet all the same.",
            "“Then run,” he writes. You cut it out in your head and hang it on the wall, and you run.",
          ],
          {
            disaster: [morale(-4), bond("peer", -10)],
            success: [bond("peer", -4), morale(5)],
            triumph: [xp("pace", 35), xp("strength", 25), morale(6)],
          },
        ),
      ],
    ),
    share: 1,
    quiet: true,
  },
  {
    ...moment(
      "peer-bus",
      "The number eleven bus",
      ["peer", "buddy"],
      { peer: "new" },
      [
        "{buddy} sends you a photograph of a television. On it, in a shirt that is too big for him, is {peer}, who used to sit at the back of the bus with you on the way to training.",
        [
          "buddy",
          "Is that not the one who always got off a stop early, to run the rest? Look at him now! He said that he would make it, and we all laughed. You laughed too, by the way.",
        ],
      ],
      [
        safe(
          "vision",
          "buddy",
          "Watch the match with your friend",
          "I am coming over. Put the kettle on.",
          [
            "He is very good. You talk about other things, both of you, rather loudly.",
            "He plays twenty minutes and touches the ball four times. You are ashamed of how much you enjoy it.",
            "You see him do a thing that he did on the pavement at fourteen. It works on grown men as well.",
            "You watch only his feet, for ninety minutes. By the end you know how he does it, and how to stop it.",
          ],
          {
            disaster: [morale(-3)],
            success: [xp("vision", 25)],
            triumph: [xp("vision", 45), bond("buddy", 5)],
          },
        ),
        bal(
          "charisma",
          "peer",
          "Ring him up",
          "It is me. From the bus. No, the other one.",
          [
            "He does not remember you. Then he does, and that is worse.",
            "He is on his way somewhere. He is always on his way somewhere.",
            "He laughs before you have finished your name. He still gets off a stop early, he says.",
            "You talk for an hour. He knows every result you have had, and he pretends that he looked them up by accident.",
          ],
          {
            disaster: [morale(-5)],
            success: [bond("peer", 8), morale(3)],
            triumph: [bond("peer", 15), morale(6)],
          },
        ),
        risky(
          "strength",
          "peer",
          "Get off a stop early yourself, every day",
          "Tell him that I run two stops.",
          [
            "You pull something on the second morning, in front of a full bus.",
            "It rains all week. You see why nobody else did it.",
            "By the end of the month the driver sounds his horn when he passes you.",
            "The driver starts to race you. One morning you win, and the whole bus claps.",
          ],
          {
            disaster: [morale(-4)],
            success: [xp("pace", 35)],
            triumph: [xp("pace", 45), xp("strength", 30), morale(4)],
          },
        ),
      ],
    ),
    share: 1,
    quiet: true,
  },
  {
    ...moment(
      "peer-list",
      "Ten names",
      ["peer", "journalist"],
      { peer: "new" },
      [
        "The paper has made a list of ten young players to watch. You are ninth. {peer} is eighth. You remember him from a youth tournament: he scored, he had his socks down, and you never got the ball back off him.",
        [
          "journalist",
          "Do not look at me like that. You two are the same age and I had to put somebody first. I tossed a coin. That is between us.",
        ],
      ],
      [
        safe(
          "composure",
          "journalist",
          "Say that lists are only paper",
          "Ninth is fine. Tomorrow somebody wraps fish in it.",
          [
            "It is printed the next day, under “Ninth is fine”.",
            "You say it well. You also know the list by heart.",
            "“I will remember that you said so,” comes the answer, and it sounds like respect.",
            "The two of you talk about other things for half an hour, and you are treated like a grown man from then on.",
          ],
          {
            disaster: [morale(-4), rep(-1)],
            success: [bond("journalist", 5)],
            triumph: [bond("journalist", 10), xp("composure", 30)],
          },
        ),
        bal(
          "vision",
          "journalist",
          "Ask what he has that you have not",
          "Forget the coin. What did you see in him?",
          [
            "The answer takes twenty minutes, and is very well prepared.",
            "“Goals,” is the answer. You had hoped for something more complicated.",
            "“He looks up before the ball comes. You look up after.” It is the best advice you have had all year.",
            "You are lent a whole notebook about him. You give it back the next day, and you have learnt more about yourself.",
          ],
          {
            disaster: [morale(-5)],
            success: [xp("vision", 35)],
            triumph: [xp("vision", 45), xp("composure", 25)],
          },
        ),
        risky(
          "charisma",
          "peer",
          "Send him the list, with a word of your own",
          "Eighth and ninth. One of us is going to look silly.",
          [
            "He answers with a photograph of a different list. You are not on that one.",
            "He answers a week later: “Who is this?”",
            "“It will not be me,” he writes back. You find that you like him, a little, and that it changes nothing.",
            "“Keep it,” he answers. “We will look at it when we are forty.” You fold it into your boot bag.",
          ],
          {
            disaster: [morale(-5), bond("peer", -6)],
            success: [bond("peer", 5), morale(4)],
            triumph: [bond("peer", 14), morale(7)],
          },
        ),
      ],
    ),
    share: 1,
    quiet: true,
  },
  {
    ...moment(
      "peer-first-meeting",
      "Same grass",
      ["peer", "coach"],
      { peer: "facing", fit: true },
      [
        "He is in the other team this week. {coach} has said nothing about it, but his picture is pinned to the board in the video room, and somebody has drawn an arrow from you to him.",
        [
          "coach",
          "{peer}. You know him, I hear. Good. Then you can tell the rest of them what he does when he is in trouble.",
        ],
      ],
      [
        safe(
          "vision",
          "coach",
          "Tell them everything you know",
          "He goes the same way every time he is tired. Always.",
          [
            "You talk for ten minutes, and everything in it is three years old.",
            "You tell them. He has learnt since, it turns out, and so should you.",
            "The room is quiet while you talk. Two of them write it down.",
            "{coach} hands you the pen, and sits down with the others.",
          ],
          {
            success: [bond("coach", 4), xp("vision", 25)],
            triumph: [bond("coach", 9), xp("vision", 40)],
          },
        ),
        bal(
          "composure",
          "coach",
          "Ask to be judged on your own match",
          "I would rather not play against one man. I play against eleven.",
          [
            "“Very wise,” he says. The arrow stays where it is.",
            "He nods, and you think about nobody else until the weekend.",
            "“That is the right answer,” he says, and rubs out the arrow.",
            "He rubs out the arrow and keeps you behind. You talk about how he wants you to play when you are thirty.",
          ],
          {
            disaster: [morale(-3)],
            success: [xp("composure", 30), bond("coach", 3)],
            triumph: [xp("composure", 45), bond("coach", 8)],
          },
        ),
        risky(
          "charisma",
          "peer",
          "Ring him the night before",
          "Sleep well. You are going to need it.",
          [
            "He was asleep. You were not, and you are not for the rest of the night.",
            "“Is that it?” he asks. It was, yes.",
            "He laughs, but there was a small silence first, and you both heard it.",
            "He tells you later that he did not sleep at all. You slept like a stone.",
          ],
          {
            disaster: [morale(-6), bond("peer", -6)],
            success: [morale(5)],
            triumph: [morale(9), bond("peer", -4)],
          },
        ),
      ],
    ),
    share: 0.8,
    quiet: true,
  },
  {
    ...moment(
      "peer-two-shirts",
      "Divided house",
      ["peer", "parent"],
      { peer: "facing" },
      [
        "{parent} has two tickets for the match, and a question that has clearly been waiting since Monday.",
        [
          "parent",
          "His mother rang me. They are sitting next to us. What do I do if he scores? I have known that boy since he was so high. Do I clap?",
        ],
      ],
      [
        safe(
          "composure",
          "parent",
          "Say that it is all right to clap",
          "Clap. Once. Quietly.",
          [
            "You lie awake and see it: him scoring, and one pair of hands clapping, not that quietly.",
            "“I will sit on my hands,” is the answer. You feel eight years old.",
            "“You are a good boy,” you hear, and it makes the whole week lighter.",
            "They are going to share a blanket and a flask, it turns out. He rings you to complain about it, and you both laugh.",
          ],
          {
            disaster: [morale(-3)],
            success: [bond("parent", 5), morale(4)],
            triumph: [bond("parent", 8), bond("peer", 8), morale(6)],
          },
        ),
        bal(
          "charisma",
          "parent",
          "Ask what they are like, his people",
          "And how are they? Really?",
          [
            "You hear about the new house, the new car and the new kitchen.",
            "They are well. They are always well, those people.",
            "He sends money home, like you. His mother keeps it in a drawer, and does not tell him.",
            "He rings her before every match and is too nervous to speak. You had thought that it was only you.",
          ],
          {
            disaster: [morale(-4)],
            success: [morale(4), xp("composure", 20)],
            triumph: [xp("composure", 45), bond("peer", 6)],
          },
        ),
        risky(
          "strength",
          "parent",
          "Promise that there will be nothing to clap",
          "He will not score. Put your hands in your pockets.",
          [
            "“Do not say things like that,” you hear, and it goes round in your head all week.",
            "You get a look that you last had when you broke the window.",
            "You get a kiss on the forehead and a packed lunch. You are ready.",
            "“That is what your grandfather used to say,” you hear. “He was right about half the time.”",
          ],
          { disaster: [morale(-5)], success: [morale(6)], triumph: [morale(8), bond("parent", 5)] },
        ),
      ],
    ),
    share: 0.7,
    quiet: true,
  },
  {
    ...moment(
      "peer-tunnel",
      "Arm's length",
      ["peer", "captain"],
      { peer: "facing", fit: true, minAge: 21 },
      [
        "The teams will be lined up next to each other in the tunnel this week, and {peer} is known for standing exactly level with somebody and looking straight ahead for two minutes. {captain} has been thinking about who it will be.",
        [
          "captain",
          "It will be you. I asked a friend of mine who has played with him. He counts the lights, so that he does not have to look at anybody he is worried about.",
        ],
      ],
      [
        safe(
          "composure",
          "captain",
          "Count the lights yourself",
          "How many are there?",
          [
            "There are fourteen. You count them again during the match, by mistake.",
            "You lose count, twice, and then it is time to walk out.",
            "There are fourteen. You reach the end just as he does, and neither of you has looked.",
            "You count them out loud. By nine he is smiling, and by fourteen so is the referee.",
          ],
          { success: [xp("composure", 30)], triumph: [xp("composure", 40), bond("peer", 8)] },
        ),
        bal(
          "charisma",
          "peer",
          "Say hello to him, as if it were nothing",
          "How is your knee? No, the other one.",
          [
            "He tells you exactly how it is, and how yours looked on Saturday.",
            "“Fine,” he says, to the lights.",
            "He turns round before he can stop himself. “How did you know about that?”",
            "You are still talking when the music starts. They have to push you both out.",
          ],
          {
            disaster: [morale(-4)],
            success: [bond("peer", 6), morale(4)],
            triumph: [bond("peer", 14), morale(5)],
          },
        ),
        risky(
          "strength",
          "peer",
          "Stand a little too close to him",
          "There is plenty of room. I just like it here.",
          [
            "He stands closer. You end up holding your breath, both of you, like boys in a pool.",
            "The referee puts an arm between you, as if you were a gate.",
            "He moves half a step. It is only half a step, and you take it on to the pitch with you.",
            "He moves, and your whole team sees it. Nobody says a word, and everybody stands up straighter.",
          ],
          {
            disaster: [morale(-5), bond("peer", -8)],
            success: [morale(6), bond("peer", -5)],
            triumph: [morale(9), bond("captain", 6), bond("peer", -8)],
          },
        ),
      ],
    ),
    share: 0.7,
    quiet: true,
  },
  {
    ...moment(
      "peer-after-win",
      "What he left behind",
      ["peer", "friend"],
      { peer: "won" },
      [
        "You beat him on the last match day. He was the first one down the tunnel, and he left his shirt on the hook outside your dressing room, folded, without a note.",
        [
          "friend",
          "Is it a present or an insult? I have been looking at it for ten minutes. It smells like an insult.",
        ],
      ],
      [
        safe(
          "composure",
          "friend",
          "Send him yours, folded in the same way",
          "Find me an envelope. A big one.",
          [
            "It comes back a week later: moved, address unknown. He has not moved.",
            "You hear nothing. You did not send it to hear something.",
            "He hangs it in his hall. You know because his mother tells yours.",
            "From then on you do it after every match, whoever wins. Neither of you ever mentions it.",
          ],
          {
            disaster: [morale(-3)],
            success: [bond("peer", 8)],
            triumph: [bond("peer", 16), morale(5)],
          },
        ),
        bal(
          "charisma",
          "peer",
          "Ring and ask him how he is",
          "It could have gone either way, you know.",
          [
            "“It went yours,” he says, and that is the whole call.",
            "He says that he is fine in the voice of somebody who is not.",
            "He tells you what he did wrong, and then, because he cannot help it, what you did wrong.",
            "You go through the match together, minute by minute, like two old men on a bench.",
          ],
          {
            disaster: [bond("peer", -6), morale(-3)],
            success: [bond("peer", 6), xp("vision", 25)],
            triumph: [bond("peer", 12), xp("vision", 45)],
          },
        ),
        risky(
          "strength",
          "friend",
          "Hang it over your place, where you can see it",
          "It stays there until the next time.",
          [
            "Your team-mates use it to dry their hands. You feel bad about it for reasons you cannot explain.",
            "After three days somebody from the laundry washes it and sends it back to him.",
            "You look at it every morning. It makes you do one more sprint, and then one more.",
            "You look at it every morning. You know that somewhere he is doing one more sprint because of it, and you do two.",
          ],
          {
            disaster: [morale(-4)],
            success: [xp("strength", 35)],
            triumph: [xp("strength", 45), xp("pace", 30), morale(4)],
          },
        ),
      ],
    ),
    share: 0.7,
    quiet: true,
  },
  {
    ...moment(
      "peer-rematch",
      "Your turn to be nice",
      ["peer", "journalist"],
      { peer: "won", minAge: 21 },
      [
        "You have beaten {peer} again, or at least it feels like again, and there is a microphone under your nose.",
        [
          "journalist",
          "He said this week that he always knew you would be good. Did you always know that he would?",
        ],
      ],
      [
        safe(
          "charisma",
          "journalist",
          "Say yes, because it is true",
          "I knew it before he did.",
          [
            "It is cut down to “I knew it”, and it sounds terrible.",
            "It is a nice answer. They use the one about the weather.",
            "He hears it in the car, he tells you later, and turns the radio off, to keep it.",
            "It is shown everywhere. Two boys send you a photograph of themselves, arm in arm: one in your shirt and one in his.",
          ],
          {
            disaster: [rep(-1), bond("peer", -5)],
            success: [bond("peer", 9), rep(1)],
            triumph: [bond("peer", 13), rep(3), morale(4)],
          },
        ),
        bal(
          "composure",
          "journalist",
          "Talk about the match and not about him",
          "We defended well. Ask me about that.",
          [
            "The next question is about him. So is the one after that.",
            "You talk about the match. The headline is about him.",
            "You talk well about something you understand, and for once they print it.",
            "You explain one goal so well that it is shown to coaches. {journalist} asks if you have thought about that.",
          ],
          {
            disaster: [morale(-3)],
            success: [rep(1), bond("journalist", 4)],
            triumph: [rep(3), xp("vision", 35)],
          },
        ),
        risky(
          "charisma",
          "peer",
          "Say that he will have to be better next time",
          "He knows where to find me. Tell him to bring more.",
          [
            "He cuts it out and keeps it. You will hear that sentence again, and not from yourself.",
            "You regret it before the light on the camera goes out.",
            "“I heard,” he writes. “I will.” You can hardly wait.",
            "Half the country talks about it, and the next match between you is sold out by Wednesday.",
          ],
          {
            disaster: [bond("peer", -12), rep(-2)],
            success: [rep(2), morale(5), bond("peer", -4)],
            triumph: [rep(5), morale(7), bond("peer", -5)],
          },
        ),
      ],
    ),
    share: 0.6,
    quiet: true,
  },
  {
    ...moment(
      "peer-after-loss",
      "A hand on the neck",
      ["peer", "buddy"],
      { peer: "lost" },
      [
        "He won. At the end, in front of everybody, {peer} put a hand on the back of your neck and said something in your ear. The cameras caught it, and now everybody wants to know what it was.",
        [
          "buddy",
          "They have had a lip reader on the television! She says it was either “chin up” or “wake up”. Which was it?",
        ],
      ],
      [
        safe(
          "composure",
          "buddy",
          "Say that it was chin up",
          "The first one. Leave it there.",
          [
            "It was the other one, and your face says so.",
            "“She thought so too,” you hear, and there is a silence with a lot in it.",
            "It was the other one. But you have decided, and after a while it is nearly true.",
            "It was the first one. You are only now ready to believe it, and it does you good.",
          ],
          {
            disaster: [morale(-5)],
            success: [morale(4), xp("composure", 20)],
            triumph: [morale(6), bond("peer", 10)],
          },
        ),
        bal(
          "strength",
          "buddy",
          "Do what he said",
          "He told me to wake up. So I am going to bed.",
          [
            "You are up at five, and asleep on the bench by ten. {buddy} has a picture.",
            "You are up at five for three days. It is a start, and an end.",
            "You are the first in all week. You think of his hand on your neck, and lift a little more.",
            "You are the first in for a month. When you see him next, you are going to thank him. Afterwards.",
          ],
          {
            disaster: [morale(-4)],
            success: [xp("strength", 35)],
            triumph: [xp("strength", 45), xp("pace", 35)],
          },
        ),
        risky(
          "charisma",
          "peer",
          "Ring him and ask why he did it there",
          "You could have said it in the tunnel.",
          [
            "“I could,” he says. “Good night.”",
            "He did not see any cameras, he says. He plays in front of forty of them a year.",
            "He is quiet, and then he says sorry, and you both change the subject at the same time.",
            "Somebody did it to him, he says, the worst day of his life, and it was the only thing that helped. You had never thought that he had one.",
          ],
          {
            disaster: [bond("peer", -10), morale(-4)],
            success: [bond("peer", 7)],
            triumph: [bond("peer", 16), morale(5)],
          },
        ),
      ],
    ),
    share: 0.7,
    quiet: true,
  },
  {
    ...moment(
      "peer-replay",
      "Every angle",
      ["peer", "coach"],
      { peer: "lost", fit: true },
      [
        "It is Tuesday, and {coach} has the match on again, with the lights off. He stops the picture every time {peer} has the ball. He stops it often.",
        [
          "coach",
          "I am not showing you this to be unkind. I am showing you because you are the only one in here who can do what he does. So why does he do it and you do not?",
        ],
      ],
      [
        safe(
          "vision",
          "coach",
          "Ask to see it again",
          "Go back. No, further. Before he gets the ball.",
          [
            "You watch it eleven times. The twelfth time you are asleep.",
            "You see a man who runs a lot. You knew that he ran a lot.",
            "There it is: he moves before the pass, not after it. You would have sworn it was after.",
            "You take the control out of his hand and explain the match to him. He turns the lights on to look at you.",
          ],
          {
            success: [xp("vision", 35)],
            triumph: [xp("vision", 45), xp("technique", 30), bond("coach", 7)],
          },
        ),
        bal(
          "composure",
          "coach",
          "Admit that you were thinking about him",
          "I was playing against him. I forgot the other ten.",
          [
            "“I know,” he says. “So did they.”",
            "He writes something down, and does not say what.",
            "“Good,” he says. “Then it will not happen twice.” He means it as a compliment, and as a warning.",
            "He tells you about the man he never stopped thinking about, and what it cost him. You have never heard him talk for so long.",
          ],
          {
            disaster: [morale(-4), bond("coach", -3)],
            success: [xp("composure", 35), bond("coach", 4)],
            triumph: [xp("composure", 45), bond("coach", 9)],
          },
        ),
        risky(
          "charisma",
          "coach",
          "Tell him that the difference is the team",
          "Put me in his team and stop the picture then.",
          [
            "He turns off the television. It would have been better if he had shouted.",
            "“Perhaps,” he says. “But you are in mine.”",
            "He thinks about it for longer than you expected. On Thursday the whole team trains something new.",
            "He laughs in the dark. “Then let us build you one,” he says, and starts to draw.",
          ],
          {
            disaster: [bond("coach", -10), morale(-5)],
            success: [bond("coach", 5), morale(4)],
            triumph: [tag("coach-backer"), morale(8)],
          },
        ),
      ],
    ),
    share: 0.6,
    quiet: true,
  },
  {
    ...moment(
      "peer-billboard",
      "Nine metres tall",
      ["peer", "friend"],
      { peer: "above", minWeek: 6 },
      [
        "On the road to training there is a new poster. {peer} is nine metres tall on it, with a razor in his hand and foam on one cheek. The club bus stops right in front of it, every morning, for the red light.",
        [
          "friend",
          "You came up together, did you not? I only say it because he is looking straight at you. He is looking at everybody, but at you a bit more.",
        ],
      ],
      [
        safe(
          "composure",
          "friend",
          "Laugh about it",
          "He has missed a bit. Under the chin.",
          [
            "You laugh. The light stays red for a very long time.",
            "It is funny on Monday. By Thursday it is a poster.",
            "The whole bus says good morning to him from then on, and it takes the sting out.",
            "You send him a photograph with a beard drawn on it. He makes it his picture for a week.",
          ],
          {
            disaster: [morale(-4)],
            success: [morale(4), bond("friend", 4)],
            triumph: [morale(6), bond("peer", 10)],
          },
        ),
        bal(
          "strength",
          "friend",
          "Look at it properly, every morning",
          "Leave the curtain open. I want to see it.",
          [
            "You look at it until it is the only thing you see. That is not good for anybody's football.",
            "It rains, and he peels a little. You feel nothing, which is a surprise.",
            "You are the first off the bus every day, and you know exactly why.",
            "One morning they take it down. You find that you do not need it any more.",
          ],
          {
            disaster: [morale(-6)],
            success: [xp("strength", 35)],
            triumph: [xp("strength", 45), xp("technique", 35), morale(4)],
          },
        ),
        risky(
          "charisma",
          "peer",
          "Ring him and ask what it is like up there",
          "You are blocking my view. How is it?",
          [
            "Somebody else answers his phone. He has somebody for that now.",
            "“Busy,” he says. In the background somebody asks him to turn his head.",
            "He is lonely, he says, and laughs, so that you can both pretend it was a joke.",
            "He tells you what nobody told him: who to listen to, what to sign, and when to sleep. “Hurry up,” he says at the end.",
          ],
          {
            disaster: [morale(-6)],
            success: [bond("peer", 8), morale(3)],
            triumph: [bond("peer", 14), xp("composure", 45), morale(5)],
          },
        ),
      ],
    ),
    share: 0.06,
    quiet: true,
  },
  {
    ...moment(
      "peer-word-for-you",
      "He said your name",
      ["peer", "agent"],
      { peer: "above", minAge: 20 },
      [
        "{agent} rings at a strange hour and speaks very slowly.",
        [
          "agent",
          "I have just come from a dinner. There was a sporting director at it, a big one, and he asked me about you. I asked him who had mentioned you. He said that {peer} had. Twice. Why would he do that?",
        ],
      ],
      [
        safe(
          "composure",
          "agent",
          "Say that he is like that",
          "Because it is true, I hope. And because he is like that.",
          [
            "“Nobody is like that,” you hear, and it spoils it.",
            "You both think about it for a while. Nobody finds the catch.",
            "The name of the club is never mentioned again, but you play all month as if somebody were watching.",
            "Somebody is watching. He comes to three matches, and tells everybody what he saw.",
          ],
          {
            disaster: [morale(-3)],
            success: [morale(5), bond("peer", 5)],
            triumph: [rep(4), morale(7), bond("peer", 8)],
          },
        ),
        bal(
          "charisma",
          "peer",
          "Ring him and thank him",
          "I heard about the dinner. You did not have to.",
          [
            "“What dinner?” he says. He is either very kind or it was somebody else.",
            "He says that it was nothing, and it sounds as if he wished that you had not heard.",
            "“I am bored,” he says. “There is nobody up here who knows my tricks. Come up.”",
            "“I told him that you were the only one I was ever afraid of,” he says. You need a minute.",
          ],
          { success: [bond("peer", 9), morale(5)], triumph: [bond("peer", 16), morale(9)] },
        ),
        risky(
          "charisma",
          "agent",
          "Tell your agent to use it",
          "Ring them tomorrow. Say that I am expensive.",
          [
            "They say that they were only being polite. The whole market hears about it by lunchtime.",
            "They will “keep an eye on it”. It is the eye that never blinks.",
            "They ask for a video, and then for another one. Your name goes round some very good offices.",
            "They ask what you would cost. Nothing comes of it this year, but from now on everybody knows the question.",
          ],
          { disaster: [rep(-3), morale(-4)], success: [rep(3)], triumph: [rep(6), morale(5)] },
        ),
      ],
    ),
    share: 0.06,
    quiet: true,
  },
  {
    ...moment(
      "peer-small-ground",
      "More seats than people",
      ["peer", "sibling"],
      { peer: "below", minWeek: 6 },
      [
        "{sibling} was at a small ground at the weekend, for a friend, and saw {peer} play. There were more seats than people, and a dog that nobody seemed to know.",
        [
          "sibling",
          "He was the best one on the pitch. He ran as if it were a final. And then he helped them carry the goals in. I did not know whether to say hello. Should I have said hello?",
        ],
      ],
      [
        safe(
          "charisma",
          "peer",
          "Ring him, and talk about anything but football",
          "Do you still wear your socks down?",
          [
            "He asks why you are ringing. You do not have a good answer, and he has all evening.",
            "You talk about the weather in two cities. It is raining in both.",
            "He laughs twice. When you hang up, you realise that you had needed it as much as he did.",
            "You talk for two hours. At the end he says that nobody else has rung since the summer.",
          ],
          {
            disaster: [morale(-4), bond("peer", -5)],
            success: [bond("peer", 10), morale(4)],
            triumph: [bond("peer", 18), morale(7)],
          },
        ),
        bal(
          "composure",
          "sibling",
          "Say that it could have been you",
          "It was a coin, you know. It could have come down the other way.",
          [
            "You think about it so much that you begin to play as if it still could.",
            "“But it did not,” you hear, and there is no answer to that.",
            "You train that week like somebody who has been given something.",
            "You keep the sentence. Years later you will still say it to young players, and mean it.",
          ],
          {
            disaster: [morale(-5)],
            success: [xp("composure", 35), bond("sibling", 4)],
            triumph: [xp("composure", 45), xp("strength", 30), bond("sibling", 6)],
          },
        ),
        risky(
          "vision",
          "sibling",
          "Go and watch him yourself, without telling anybody",
          "Which bus goes there? I will wear a hat.",
          [
            "The hat does not work. You sign things for an hour, and he sees all of it from the pitch.",
            "He is substituted at half-time. You sit there in your hat.",
            "He sees you in the second half. He does not wave. He plays the best twenty minutes of his season.",
            "He finds you by the fence afterwards. “Nice hat,” he says. You eat a sausage together in the car park, and it is the best evening of your year.",
          ],
          {
            disaster: [bond("peer", -8), morale(-4)],
            success: [bond("peer", 9), xp("vision", 25)],
            triumph: [bond("peer", 18), morale(8)],
          },
        ),
      ],
    ),
    share: 0.06,
    quiet: true,
  },
  {
    ...moment(
      "peer-favour",
      "He has never asked before",
      ["peer", "agent"],
      { peer: "below", minAge: 22 },
      [
        "It is a long message, and you can see that he has started it more than once. {peer} asks if you could say a word for him at your club. He has never asked you for anything.",
        [
          "agent",
          "I would be careful. If you put your name on somebody, it stays there. On the other hand, he must have looked at that button for a week before he pressed it.",
        ],
      ],
      [
        safe(
          "composure",
          "agent",
          "Ask your agent to help him quietly",
          "Do it for me. And do not tell him that it was me.",
          [
            "He finds out, and he would rather have had a no.",
            "He gets two phone calls out of it, and no club.",
            "He gets a trial at a decent club, and thinks that he was lucky. You let him.",
            "He gets a better contract where he is. He tells you about it as if it were a miracle, and you say well done.",
          ],
          {
            disaster: [bond("peer", -8)],
            success: [bond("agent", 4), morale(4)],
            triumph: [morale(8), bond("agent", 6)],
          },
        ),
        bal(
          "charisma",
          "peer",
          "Tell him honestly that it would not work",
          "They would say no, and you would hear it from me. Let me spare us both.",
          [
            "He reads it. You can see that he has read it. That is all you will ever see.",
            "“Of course,” he writes. “Silly of me.” You feel like somebody who has stepped on something.",
            "“Thank you for not lying,” he writes. A day later he sends a joke, and you know that it is all right.",
            "He rings. You go through what he should work on, as you did when you were boys, and he does it.",
          ],
          {
            disaster: [bond("peer", -15), morale(-5)],
            success: [bond("peer", 4)],
            triumph: [bond("peer", 14), xp("vision", 30)],
          },
        ),
        risky(
          "charisma",
          "peer",
          "Go to the club and ask for him",
          "Take him. If he is no good, take it out of my wages.",
          [
            "They laugh, kindly. Then they really do ask about your wages.",
            "They say no. You tell him, and he says that you should not have, and that he will not forget it.",
            "They have a full squad, but they ring a club that has not. He starts on the bench there, and he starts.",
            "They say no, but half the football world hears what you said. He finds it printed, and keeps it.",
          ],
          {
            disaster: [money(-1), rep(-1)],
            success: [bond("peer", 14), morale(5)],
            triumph: [bond("peer", 20), rep(4), morale(7)],
          },
        ),
      ],
    ),
    share: 0.06,
    quiet: true,
  },
  {
    ...moment(
      "peer-knees",
      "Two old men",
      ["peer", "parent2"],
      { peer: "facing", minAge: 31 },
      [
        "You are going to play against {peer} this week. Nobody has made a poster of it. The two of you are older than everybody else on the sheet, and one of these times is going to be the last.",
        [
          "parent2",
          "I found the photograph from that tournament. You are both in it, with your socks down. Shall I send it to him, or do you want to give it to him?",
        ],
      ],
      [
        safe(
          "composure",
          "parent2",
          "Give it to him in the tunnel",
          "I will take it. He will pretend that he does not care.",
          [
            "You forget it in your coat, and find it again when he has gone.",
            "He looks at it, says “look at our hair”, and gives it back.",
            "He puts it in his sock, against his shin, and plays the whole match with it there.",
            "He has the same one in his bag. He was going to give it to you.",
          ],
          {
            disaster: [morale(-3)],
            success: [bond("peer", 8), morale(4)],
            triumph: [bond("peer", 15), morale(9)],
          },
        ),
        bal(
          "vision",
          "peer",
          "Ask him how he still does it",
          "Truthfully. What do you do with your knees?",
          [
            "He gives you the name of a cream. You smell like a church for a week.",
            "“I lie,” he says. “To everybody, starting with the knees.”",
            "He sleeps in the afternoon and has not eaten bread since March. You try the first half of it.",
            "He sends you the whole list: what he eats, when he sleeps, and what he stopped doing. It is the most honest thing anybody has given you.",
          ],
          {
            success: [xp("strength", 30)],
            triumph: [xp("strength", 45), xp("pace", 40), bond("peer", 7)],
          },
        ),
        risky(
          "charisma",
          "peer",
          "Bet him that you will play for longer",
          "The first one to stop buys dinner. A good one.",
          [
            "“I stop in June,” he says. You had not known. Nobody had. Then he laughs, and you do not think that it is funny.",
            "He wants to know who pays if it is on the same day.",
            "He shakes on it. You both run back to your own half a bit faster than you need to.",
            "He shakes on it, and adds the wine. At the end of the match neither of you wants to be the first to walk off.",
          ],
          {
            disaster: [morale(-5)],
            success: [morale(6), xp("pace", 25)],
            triumph: [morale(10), bond("peer", 10)],
          },
        ),
      ],
    ),
    share: 0.9,
    quiet: true,
  },
  {
    ...moment(
      "peer-stops",
      "The seat is free",
      ["peer", "friend"],
      { peer: "retired" },
      [
        "{peer} has stopped. There was no match for it, and no speech: four lines on a club website, and a photograph in which he is looking at something outside the picture. You read it in the dressing room, with one boot on.",
        [
          "friend",
          "What do you do now? Who are you going to look for in the results on Sunday night? I have seen you do it. Every week.",
        ],
      ],
      [
        safe(
          "composure",
          "peer",
          "Write to him tonight",
          "I looked for your name every Sunday. I wanted you to know that.",
          [
            "You write it, and rub it out, and write “congratulations”. You are angry with yourself for days.",
            "He answers with one word, and it is your name.",
            "“So did I,” he answers. “Every single one.”",
            "He answers with a photograph of a notebook: every match of yours, with the score, in his handwriting, since the beginning.",
          ],
          {
            disaster: [morale(-6)],
            success: [bond("peer", 12), morale(5)],
            triumph: [bond("peer", 20), morale(11)],
          },
        ),
        bal(
          "strength",
          "friend",
          "Put the other boot on",
          "Now there is only one of us left. Come on.",
          [
            "You go out, and for the first time in your life you do not know who you are running against.",
            "It is an ordinary session. That is the strange thing about it.",
            "You run for two that morning. Nobody asks why.",
            "You are the best on the pitch all week. The young ones look at each other, and you know what they are thinking, and they are wrong.",
          ],
          {
            disaster: [morale(-5)],
            success: [xp("strength", 35)],
            triumph: [xp("strength", 45), morale(7)],
          },
        ),
        risky(
          "charisma",
          "peer",
          "Ask him to be there for your last match",
          "When it is my turn, I want you in the stand.",
          [
            "He says that he has had enough of stands. He may change his mind. You hope that he does.",
            "“Which year?” he asks. “I am a busy man now.”",
            "“Front row,” he says. “I will be the one who boos.”",
            "“I have had the ticket for years,” he says. “It only needs a date.”",
          ],
          {
            disaster: [morale(-4)],
            success: [bond("peer", 10), morale(5)],
            triumph: [bond("peer", 15), morale(10)],
          },
        ),
      ],
    ),
    share: 0.5,
    quiet: true,
  },
];
