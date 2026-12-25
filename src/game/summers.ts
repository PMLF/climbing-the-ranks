import type { Effect, EventOption, Requirements, StoryEvent } from "./events";
import type { Risk, Tier } from "./dice";
import type { Role } from "./people";
import type { Attribute } from "./player";

/** Ways a new pre-season can begin, so that no two summers in a row are the same. */

type Line = string | [Role, string];
type Reply = [attribute: Attribute, role: Role, label: string, say: string];
type Texts = [disaster: string, setback: string, success: string, triumph: string];

function reply(
  risk: Risk,
  [attribute, role, label, say]: Reply,
  texts: Texts,
  effects: Partial<Record<Tier, Effect[]>> = {},
): EventOption {
  const [disaster, setback, success, triumph] = texts;
  return {
    id: risk,
    label,
    say,
    risk,
    attribute,
    role,
    outcomes: {
      disaster: { text: disaster, effects: effects.disaster },
      setback: { text: setback, effects: effects.setback },
      success: { text: success, effects: effects.success },
      triumph: { text: triumph, effects: effects.triumph },
    },
  };
}

function summer(
  id: string,
  title: string,
  roles: Role[],
  requires: Requirements,
  lines: Line[],
  options: EventOption[],
): StoryEvent {
  return {
    id,
    title,
    roles,
    weight: 0,
    requires,
    lines: lines.map((line) =>
      typeof line === "string" ? { text: line } : { who: line[0], text: line[1] },
    ),
    options,
  };
}

const bond = (role: Role, amount: number): Effect => ({ type: "relationship", role, amount });
const xp = (attribute: Attribute, amount: number): Effect => ({ type: "xp", attribute, amount });
const morale = (amount: number): Effect => ({ type: "morale", amount });
const tag = (name: string): Effect => ({ type: "tag", tag: name });

export const SUMMERS: readonly StoryEvent[] = [
  summer(
    "summer-first-day",
    "First day, new badge",
    ["captain", "coach"],
    { newClub: true },
    [
      "Your car does not have a parking space yet. In the dressing room at {club} there is one free peg, and it is by the door that does not shut.",
      [
        "captain",
        "The last one who had it scored forty goals. Or fourteen. I am bad with numbers.",
      ],
    ],
    [
      reply(
        "safe",
        ["composure", "captain", "Hang up your things and listen", "Then it is a good peg."],
        [
          "You listen so quietly that someone asks if you speak the language.",
          "You learn nine names and forget seven.",
          "By lunch you know who to sit next to, and who not to.",
          "Your captain fixes the door himself the next day. “Only for people I like.”",
        ],
        { triumph: [bond("captain", 7)] },
      ),
      reply(
        "balanced",
        [
          "charisma",
          "captain",
          "Shake every hand in the building",
          "I will start with the kitchen.",
        ],
        [
          "You introduce yourself to the same man three times.",
          "It takes all day, and you miss the photo.",
          "People say hello to you by name the next morning.",
          "The cook has your favourite dinner on the menu by Friday, and nobody will say who told her.",
        ],
        { triumph: [morale(7)] },
      ),
      reply(
        "risky",
        [
          "technique",
          "coach",
          "Show them on the first ball why you are here",
          "Give me the ball. Let us not wait.",
        ],
        [
          "The first ball goes over the fence and into a garden with a dog in it.",
          "You try too much, and your manager tells you so.",
          "Someone whistles, the good kind of whistle.",
          "It goes quiet for a second. “All right,” says your manager. “That is why.”",
        ],
        { disaster: [bond("coach", -5)], triumph: [bond("coach", 9)] },
      ),
    ],
  ),
  summer(
    "summer-scales",
    "The scales",
    ["coach", "friend"],
    { minAge: 19 },
    [
      "The first morning back, everyone queues for the scales in their underwear. {friend} is holding on to the wall with one finger and hopes that nobody sees it.",
      ["coach", "I do not care what you ate. I care what you weigh. In that order."],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "coach",
          "Step on and take what comes",
          "I had two weddings and an aunt. Go on.",
        ],
        [
          "The number is read out twice, because he did not believe it.",
          "Two kilos. There is a list, and you are on it.",
          "It is exactly what it was in May.",
          "You are lighter than you were in May. He taps the scales, and then he taps your shoulder.",
        ],
        { triumph: [bond("coach", 6)] },
      ),
      reply(
        "balanced",
        [
          "strength",
          "coach",
          "Say you have been running all summer",
          "Ask me to run. Forget the scales.",
        ],
        [
          "He asks you to run.",
          "You have been running. It turns out that it was not enough.",
          "You finish in the front group and can still talk.",
          "You are the last one still going, and he has to call you in.",
        ],
        { success: [xp("strength", 20)], triumph: [xp("strength", 40), bond("coach", 5)] },
      ),
      reply(
        "risky",
        [
          "charisma",
          "friend",
          "Lean on the wall as well",
          "Do not laugh. If you laugh, I will laugh.",
        ],
        [
          "You laugh. Both of you run until it is dark.",
          "He has seen this trick every summer for twenty years.",
          "You both get away with it.",
          "He looks at the two of you, takes his glasses off, and steps on the scales himself, one hand on the wall.",
        ],
        { disaster: [bond("coach", -6)], triumph: [bond("friend", 8), morale(6)] },
      ),
    ],
  ),
  summer(
    "summer-new-signing",
    "Somebody else's boots",
    ["rival", "coach"],
    { minAge: 20 },
    [
      "The club has been shopping. There are two new players for your position, and {rival} has worked it out on his fingers.",
      [
        "rival",
        "That makes four of us. For one shirt. I have started to like you more, if I compare.",
      ],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "rival",
          "Get to know the new ones first",
          "Let us see them play before we bury anybody.",
        ],
        [
          "They are very good, and very friendly, which is worse.",
          "One of them has your locker.",
          "One is a winger, really, and the other one is homesick. You take him to dinner.",
          "They both ask you how things work here. You notice that you know everything.",
        ],
        { triumph: [morale(7), xp("charisma", 25)] },
      ),
      reply(
        "balanced",
        ["vision", "coach", "Ask your manager where that leaves you", "Four of us. Where am I?"],
        [
          "“Fourth,” he says. He may be joking.",
          "“That depends on you,” he says, as they always do.",
          "“Ahead,” he says. “Not by much. Stay there.”",
          "He opens the folder with the plan for the season. Your name is in ink, and the other ones are in pencil.",
        ],
        { disaster: [morale(-6)], triumph: [bond("coach", 5), morale(8)] },
      ),
      reply(
        "risky",
        [
          "strength",
          "rival",
          "Make the first training session a hard one",
          "Shin pads, everybody. Today it counts.",
        ],
        [
          "One of the new ones limps off, and it was your foot.",
          "All four of you are on the floor within ten minutes.",
          "They know who you are now.",
          "“I should buy players more often,” your manager says at the end of it.",
        ],
        { disaster: [tag("coach-doubts")], triumph: [bond("coach", 6), xp("strength", 30)] },
      ),
    ],
  ),
  summer(
    "summer-hill",
    "The hill",
    ["friend", "captain"],
    { minAge: 18 },
    [
      "There is a hill behind the training camp. Every club has one. This one has a chapel at the top and nineteen bends, and you are running it before breakfast.",
      ["friend", "I counted twenty last year. Either they have moved the hill, or I fainted."],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "friend",
          "Run it with your friend, at his pace",
          "Bend by bend. Do not look up.",
        ],
        [
          "You are both picked up by the van.",
          "You arrive together, in the last group.",
          "You talk all the way up, which means that you were not going fast enough.",
          "On the last bend he starts to sing, and people in front of you turn round and slow down to join in.",
        ],
        { triumph: [bond("friend", 8), morale(5)] },
      ),
      reply(
        "balanced",
        ["strength", "captain", "Stay on the captain's shoulder", "You go. I will be behind you."],
        [
          "He drops you at bend six without even noticing.",
          "You hold on until the chapel is in sight.",
          "At the top he looks round, and you are there.",
          "He slows down at the end so that you get there side by side. He says that he had something in his shoe.",
        ],
        { success: [xp("strength", 25)], triumph: [xp("strength", 45), bond("captain", 6)] },
      ),
      reply(
        "risky",
        ["pace", "captain", "Go for the record", "What is the record? No, do not tell me."],
        [
          "You go off like a rocket and walk from bend nine.",
          "You are first to bend fifteen, and eleventh at the top.",
          "You are first. Nobody has the breath to congratulate you.",
          "The old record is painted on the chapel wall. They hand you the brush.",
        ],
        { disaster: [morale(-5)], triumph: [xp("pace", 45), morale(9)] },
      ),
    ],
  ),
  summer(
    "summer-last-evening",
    "The last evening",
    ["parent", "sibling"],
    {},
    [
      "The bags are by the door. It is the last evening at home before it all starts again, and nobody wants to be the one who says that it is late.",
      ["parent", "Ten months. It goes quickly. That is what I tell the neighbours."],
    ],
    [
      reply(
        "safe",
        ["composure", "parent", "Stay at the table until the end", "Is there any more of that?"],
        [
          "Your phone rings all evening, and in the end you answer it.",
          "You are already thinking about the traffic.",
          "Nobody says anything important, and it is lovely.",
          "They get the old photographs out. You leave at one in the morning, with one of them in your jacket.",
        ],
        { triumph: [morale(9), bond("parent", 5)] },
      ),
      reply(
        "balanced",
        [
          "charisma",
          "sibling",
          "Ask them how their year is going to be",
          "Enough about me. What have you got coming?",
        ],
        [
          "There is something they have not told you, and now is a bad time.",
          "“Fine,” they say. “Normal.”",
          "It takes a while, and then everybody is talking at the same time.",
          "You find out more in an hour than in the whole of last year. You write the dates down.",
        ],
        { success: [bond("sibling", 5)], triumph: [bond("sibling", 9), morale(5)] },
      ),
      reply(
        "risky",
        [
          "vision",
          "parent",
          "Tell them what you want from this season",
          "I am going to say it out loud, once. Do not laugh.",
        ],
        [
          "There is a silence, and then someone asks who wants coffee.",
          "“As long as you are healthy,” they say.",
          "They do not laugh.",
          "They write it on a piece of paper, date it, and put it behind the clock. “We will open that in May.”",
        ],
        { disaster: [morale(-4)], triumph: [morale(11)] },
      ),
    ],
  ),
  summer(
    "summer-one-more",
    "One more",
    ["captain", "coach"],
    { minAge: 31 },
    [
      "You are the first one in, because it takes you longer to get ready now. The kit man has put your things out as he has every summer. He has added a cushion.",
      ["coach", "I will be honest with you. I did not know if you would come through that door."],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "coach",
          "Agree on how much you will train",
          "Not every day. But every day that I am here, I am here.",
        ],
        [
          "The others start asking for days off as well.",
          "He agrees, and then forgets that he did.",
          "You shake hands on four days a week.",
          "“I would rather have four of yours than seven of most people's,” he says.",
        ],
        { triumph: [bond("coach", 8)] },
      ),
      reply(
        "balanced",
        [
          "vision",
          "captain",
          "Say what you can still give the team",
          "I am not quick any more. I am early. It is nearly the same.",
        ],
        [
          "“Nearly,” says one of the young ones.",
          "They nod, politely.",
          "You move ten metres back in the first practice match, and it fits you.",
          "At the end of it nobody has got past you, and you have hardly run. The young ones want to know how.",
        ],
        { success: [xp("vision", 30)], triumph: [xp("vision", 55), morale(5)] },
      ),
      reply(
        "risky",
        ["strength", "coach", "Give the cushion back", "Give it to somebody old."],
        [
          "You need the cushion by Wednesday.",
          "The kit man is a little hurt. He had sewn it himself.",
          "You train every session of the first week.",
          "You win the first sprint, and the whole row stands up. The cushion goes to your manager.",
        ],
        { disaster: [morale(-6)], triumph: [morale(12)] },
      ),
    ],
  ),
];
