import type { StoryEvent } from "../events";
import { bal, injury, moment, morale, rep, risky, safe, tag, xp } from "./build";

/** The things that go wrong in an ordinary week. */
export const TROUBLES: readonly StoryEvent[] = [
  moment(
    "burgled",
    "The door is open",
    ["parent"],
    { minAge: 18, minWeek: 6 },
    [
      "You get back from an away match to find your flat turned over. Your first shirt is gone from the wall.",
      ["parent", "Are you hurt? Are you there on your own?"],
    ],
    [
      safe(
        "composure",
        "parent",
        "Report it and change the locks",
        "I am fine. The police are coming.",
        [
          "You lie awake listening, night after night.",
          "Nothing is found.",
          "You feel safe again within the week.",
          "The shirt turns up at a market stall, and comes home.",
        ],
        { disaster: [morale(-10)], triumph: [morale(8)] },
      ),
      bal(
        "charisma",
        "parent",
        "Ask the supporters to look out for the shirt",
        "I do not care about the telly. I want the shirt.",
        [
          "Strangers now know where you live.",
          "Many messages, no shirt.",
          "People rally round.",
          "A boy returns it, and the town closes ranks around you.",
        ],
        { disaster: [morale(-8)], success: [rep(3)], triumph: [rep(6), morale(10)] },
      ),
      risky(
        "strength",
        "parent",
        "Ask round the neighbours yourself",
        "Somebody must have seen something.",
        [
          "You accuse the wrong man, loudly.",
          "A wasted, angry night.",
          "A neighbour names a name for the police.",
          "You get the shirt back with a mumbled apology attached.",
        ],
        { disaster: [rep(-8), tag("mocked")], triumph: [morale(8)] },
      ),
    ],
  ),
  moment(
    "late",
    "The alarm that did not ring",
    ["coach"],
    { minWeek: 3 },
    [
      "You wake at the exact minute training starts. Your phone is dead.",
      ["coach", "Where are you? Think carefully before you answer."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Tell him the truth",
        "In bed. My fault.",
        [
          "He makes you train alone for a week.",
          "A fine and a long stare.",
          "A fine, and it is forgotten.",
          "He says in twenty years nobody has just said that.",
        ],
        { disaster: [tag("coach-doubts")] },
      ),
      bal(
        "charisma",
        "coach",
        "Blame the traffic",
        "Awful traffic, boss.",
        [
          "A team-mate has already told him you were asleep.",
          "He checks. There is no traffic.",
          "He lets it go.",
          "The radio reports a crash on your road. Luck is with you.",
        ],
        { disaster: [tag("coach-doubts"), tag("mocked")] },
      ),
      risky(
        "strength",
        "coach",
        "Throw your kit on and race in",
        "Twenty minutes, boss!",
        [
          "You go straight in without a warm-up and pull a muscle.",
          "You arrive late with your shirt inside out.",
          "He sees you sprint from the car park and lets it pass with a fine.",
          "You train as if your life depends on it, and he forgets you were late.",
        ],
        { disaster: [injury(2), tag("coach-doubts")], triumph: [xp("pace", 20)] },
      ),
    ],
  ),
  moment(
    "online-abuse",
    "Four hundred messages",
    ["buddy"],
    { minWeek: 8, maxForm: 0 },
    [
      "A clip of one bad touch has gone round, and your phone will not stop. Some of them mention your family.",
      ["buddy", "I have read some. Please tell me you have not."],
    ],
    [
      safe(
        "composure",
        "buddy",
        "Delete the apps",
        "Done. Gone. All of them.",
        [
          "You reinstall them at three in the morning.",
          "Quiet, but the words stay with you.",
          "A calm week follows.",
          "You do not miss any of it, and sleep like a child.",
        ],
        {
          disaster: [morale(-10)],
          success: [morale(5)],
          triumph: [morale(10), xp("composure", 25)],
        },
      ),
      bal(
        "charisma",
        "buddy",
        "Report the worst and say so publicly",
        "People should know what gets sent.",
        [
          "It brings ten times as many.",
          "Nothing is done about any of them.",
          "The club backs you, and it stops.",
          "Players across the league post their own. Something changes.",
        ],
        { disaster: [morale(-12)], success: [rep(3)], triumph: [rep(7), tag("known-face")] },
      ),
      risky(
        "composure",
        "buddy",
        "Answer one of them",
        "Just this one.",
        [
          "Your reply is the story now.",
          "He enjoys the attention.",
          "He turns out to be fifteen and very sorry.",
          "Your answer is so kind that he apologises in front of everyone.",
        ],
        { disaster: [rep(-8), morale(-10), tag("mocked")], triumph: [rep(5), morale(8)] },
      ),
    ],
  ),
  moment(
    "agent-rival",
    "Another card in your pocket",
    ["agent"],
    { minAge: 18, minWeek: 10 },
    [
      "A sharper agent in a sharper suit has been buying you lunch. {agent} has heard.",
      ["agent", "I found you when nobody was looking. Is there something I should know?"],
    ],
    [
      safe("composure", "agent", "Say it was only lunch", "A sandwich. That is all.", [
        "{agent:He} does not believe it, and stops working so hard.",
        "{agent:He} is wounded.",
        "{agent:He} believes you.",
        "{agent:He} admits {agent:he} has been coasting, and picks up the phone that afternoon.",
      ]),
      bal(
        "vision",
        "agent",
        "Say what they offered, and ask for the same",
        "This is what they promised. Can you?",
        [
          "{agent:He} says go to them, then.",
          "{agent:He} cannot, and says so sourly.",
          "{agent:He} matches most of it.",
          "{agent:He} beats it, and you realise what {agent:he} is capable of.",
        ],
        { triumph: [rep(5)] },
      ),
      risky(
        "charisma",
        "agent",
        "Say you are keeping your options open",
        "I am looking around.",
        [
          "{agent:He} tells every club you are trouble.",
          "A long, frosty fortnight.",
          "{agent:He} raises {agent:his} game.",
          "{agent:He} works as though {agent:his} house depends on it.",
        ],
        { disaster: [rep(-6), tag("seen-as-disloyal")], success: [rep(2)], triumph: [rep(7)] },
      ),
    ],
  ),
  moment(
    "slump",
    "The ball has turned against you",
    ["coach"],
    { fit: true, maxForm: -2 },
    [
      "You have not done a simple thing well in a month. Passes you could make in your sleep go out of play.",
      ["coach", "Get out of your own head. I do not care how you do it."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Go back to basics against a wall",
        "Me and a wall. One hour a day.",
        [
          "Even the wall seems to be beating you.",
          "Dull, and no better.",
          "The touch starts to return.",
          "Something unlocks. You come back sharper than before.",
        ],
        {
          disaster: [morale(-8)],
          success: [morale(6), xp("technique", 15)],
          triumph: [morale(12), xp("technique", 30)],
        },
      ),
      bal(
        "charisma",
        "coach",
        "Admit you are struggling",
        "I do not know what has happened.",
        [
          "He takes it as an offer to be rested for a long while.",
          "He has nothing to say.",
          "He tells you it happened to him too.",
          "He spends a whole afternoon with you. You will not forget it.",
        ],
        {
          disaster: [tag("coach-doubts")],
          success: [morale(8)],
          triumph: [morale(12), tag("coach-backer")],
        },
      ),
      risky(
        "strength",
        "coach",
        "Ask for a few days away",
        "Boss, I need to get away for a few days.",
        [
          "He says yes, and somebody else takes your place.",
          "You come back just as lost, and behind on fitness.",
          "A few days at home do what training could not.",
          "You return a different player, and he says he should have sent you sooner.",
        ],
        { disaster: [tag("coach-doubts"), rep(-3)], success: [morale(10)], triumph: [morale(15)] },
      ),
    ],
  ),
];
