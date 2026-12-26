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
const rep = (amount: number): Effect => ({ type: "reputation", amount });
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
          "One of them plays somewhere else, really, and the other one is homesick. You take him to dinner.",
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
  summer(
    "summer-altitude",
    "Two thousand metres",
    ["coach", "captain"],
    { minAge: 19 },
    [
      "Pre-season is in the mountains this year. There is no signal, no shop, and not enough air. On the first morning, a cow overtakes the back group.",
      ["coach", "In two weeks you will thank me. Until then, I do not want to hear it."],
    ],
    [
      reply(
        "safe",
        ["composure", "coach", "Run at your own pace", "I will get there. Do not wait."],
        [
          "Your pace turns out to be the cow's.",
          "You get there. It is dark.",
          "By the second week you are talking on the hills.",
          "By the second week you are the one at the front who looks back.",
        ],
        { triumph: [xp("pace", 25)] },
      ),
      reply(
        "balanced",
        [
          "charisma",
          "captain",
          "Get the back group through it together",
          "Nobody walks alone. Not even you two.",
        ],
        [
          "You all get lost together.",
          "You all come last together, in one long line.",
          "The ones at the back start to sing. It annoys the ones at the front.",
          "At the end the front group comes back down to walk the last part with you.",
        ],
        { triumph: [bond("captain", 7), morale(5)] },
      ),
      reply(
        "risky",
        [
          "strength",
          "coach",
          "Race the manager to the top",
          "You as well. Come on. You said that it was good for us.",
        ],
        [
          "He used to be a mountain runner. Nobody had told you.",
          "You both have to sit down halfway, on the same stone.",
          "You beat him by a minute, and he does not speak at dinner.",
          "You arrive together. He gives you his hand on the last stone, or you give him yours.",
        ],
        { disaster: [morale(-4)], triumph: [bond("coach", 9)] },
      ),
    ],
  ),
  summer(
    "summer-wrong-hotel",
    "The other hotel",
    ["friend", "coach"],
    {},
    [
      "The training camp has been booked into the wrong hotel. It is full of dancers. There is a championship, and the only pitch is also the car park.",
      [
        "friend",
        "They get up earlier than we do. One of them has just told me that I have terrible posture.",
      ],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "coach",
          "Train around them",
          "We take the car park until ten. After that it belongs to the tango.",
        ],
        [
          "Somebody kicks a ball into a sequin dress.",
          "The tango starts at nine.",
          "It works, as long as nobody looks at the clock.",
          "They watch you train and you watch them dance. Both sides clap.",
        ],
      ),
      reply(
        "balanced",
        [
          "technique",
          "friend",
          "Ask them to teach you footwork",
          "Show me that again. Slowly. The thing with the heel.",
        ],
        [
          "You tread on a semi-finalist.",
          "It is much harder than a step-over.",
          "Your hips hurt in places that you did not know about, and you turn faster.",
          "At the end of the week you beat your marker with a tango step. They see it from the balcony, and scream.",
        ],
        { success: [xp("technique", 15)], triumph: [xp("technique", 30)] },
      ),
      reply(
        "risky",
        [
          "charisma",
          "friend",
          "Enter the two of you in the beginners' class",
          "Number fifty-eight. It is already on your back.",
        ],
        [
          "There are photos. There is a lift in them, and a fall.",
          "You come last. The judges are very kind about it.",
          "You come fourth out of nineteen, and he wants to know who the judges were.",
          "You win a very small cup. It stands in the trophy cabinet, between two big ones.",
        ],
        { disaster: [morale(-3)], triumph: [morale(10), bond("friend", 7)] },
      ),
    ],
  ),
  summer(
    "summer-new-number",
    "Which number?",
    ["captain", "agent"],
    { newClub: true },
    [
      "The kit man at {club} opens a notebook. There are three numbers left: a 2, a 38, and one that nobody wants to say anything about.",
      [
        "captain",
        "It is not cursed. The last three who wore it only had very bad luck. All three.",
      ],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "captain",
          "Take the 38",
          "Thirty-eight. Nobody has ever been afraid of a thirty-eight.",
        ],
        [
          "They print it upside down. It takes a moment until somebody sees it.",
          "The 8 comes off in the wash.",
          "It is yours, and nobody has ever worn it before you.",
          "By the winter children are asking for 38 in the club shop, and the shop has run out of eights.",
        ],
        { triumph: [morale(6)] },
      ),
      reply(
        "balanced",
        ["vision", "captain", "Ask about the three men", "Who were they? No, tell me properly."],
        [
          "It takes an hour, and at the end you believe in it too.",
          "A knee, a bus, and a goat. You take the 38.",
          "It was three knees and an old pitch. The pitch is gone. You take the number.",
          "You ring the last one of them. He is glad that somebody is wearing it again, and comes to your first match.",
        ],
        { triumph: [morale(8)] },
      ),
      reply(
        "risky",
        [
          "charisma",
          "agent",
          "Take the cursed one, and laugh about it",
          "Give it here. I have never been lucky, so what can happen?",
        ],
        [
          "You shut your hand in the car door that same afternoon.",
          "Nobody wants the peg next to yours.",
          "Nothing happens. After a month, people start to look disappointed.",
          "Nothing happens, again and again, and by Christmas it is the number that everybody wants.",
        ],
        { disaster: [morale(-6)], triumph: [morale(9)] },
      ),
    ],
  ),
  summer(
    "summer-flat",
    "Fourth floor, no lift",
    ["buddy", "parent2"],
    { newClub: true, minAge: 18 },
    [
      "New club, new town, new flat. The furniture is on the pavement. {buddy} came to help, and has been looking at the staircase for ten minutes.",
      ["buddy", "What is in this one? It says “kitchen”, and it weighs as much as you do."],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "buddy",
          "Carry it up, piece by piece",
          "One floor at a time. We have got all day.",
        ],
        [
          "It takes all day and the next one, and the bed does not fit through the door.",
          "You have to leave the sofa on the third floor. Somebody is using it.",
          "By evening there are two chairs, a lamp and a pizza. It is home.",
          "The whole building has helped. You know everybody's name, and somebody has brought a plant.",
        ],
        { triumph: [morale(8)] },
      ),
      reply(
        "balanced",
        [
          "vision",
          "parent2",
          "Ring home and ask how they would do it",
          "You moved four times with three children. How?",
        ],
        [
          "They come. They bring more furniture.",
          "“With a lift,” they say.",
          "You take the legs off. It had not occurred to either of you.",
          "They talk you through it by telephone, up to the picture hooks. It is the best evening for months.",
        ],
        { triumph: [bond("parent2", 7), morale(5)] },
      ),
      reply(
        "risky",
        ["strength", "buddy", "Use a rope and the window", "I have seen this in a film."],
        [
          "There was a car under the window.",
          "The sofa hangs between the second floor and the third until the fire brigade comes.",
          "It works, and half the street has come out to watch.",
          "It works, and a lady on the second floor puts a cake on the sofa as it goes past.",
        ],
        { disaster: [morale(-6)], triumph: [morale(9), bond("buddy", 6)] },
      ),
    ],
  ),
  summer(
    "summer-friendly-village",
    "Eleven farmers",
    ["coach", "friend"],
    {},
    [
      "The first friendly is in a village with more tractors than people. Their goalkeeper is the baker, and he has been up since three. They have been looking forward to this since last July.",
      ["coach", "Nobody gets hurt, nobody shows off, and everybody stays for the soup."],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "coach",
          "Play properly, and stay for the soup",
          "Two bowls. It would be rude not to.",
        ],
        [
          "You are ill for three days. It was the soup.",
          "You win by nine, and it feels wrong.",
          "You win, and nobody remembers by how much. The soup was very good.",
          "You win, and stay until dark. The baker shows you his ovens, and you leave with twelve loaves.",
        ],
        { triumph: [morale(8)] },
      ),
      reply(
        "balanced",
        ["charisma", "friend", "Change sides at half-time", "I will play for them. Fair is fair."],
        [
          "You score against your own club, and your manager has to laugh with his mouth closed.",
          "They do not need you. They have a plan, and you are not in it.",
          "The village goes mad when you all score together.",
          "The village's first goal in eleven years is yours to set up. The baker is carried off on their shoulders.",
        ],
        { disaster: [bond("coach", -4)], triumph: [morale(10), rep(2)] },
      ),
      reply(
        "risky",
        [
          "technique",
          "friend",
          "Give their number ten a match to remember",
          "Watch this one. He is really good.",
        ],
        [
          "He nutmegs you, twice. It is on film, and there is a cow in the background.",
          "He kicks you by mistake, says sorry, and kicks you again.",
          "The two of you have a match of your own, and the crowd sees nothing else.",
          "You tell the club's scout about him. In October he is in the under-23s, and he sends you a cheese.",
        ],
        { disaster: [morale(-5)], success: [xp("technique", 15)], triumph: [rep(4), morale(6)] },
      ),
    ],
  ),
  summer(
    "summer-heat",
    "Thirty-nine degrees",
    ["coach", "captain"],
    { minAge: 20 },
    [
      "It has been thirty-nine degrees for a week. Training is at six in the morning. The goalkeepers have started to sleep at the training ground, because it has a cellar.",
      [
        "captain",
        "The ice machine has given up. It just stands there and hums. Like the rest of us.",
      ],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "captain",
          "Drink, rest, and do what the plan says",
          "Water, shade, bed. In that order.",
        ],
        [
          "You drink so much that you hear yourself when you run.",
          "The week goes by like chewing gum.",
          "You come through it better than most.",
          "You come through it better than anybody. The doctor puts your numbers up on the wall.",
        ],
        { success: [xp("composure", 15)], triumph: [xp("composure", 30)] },
      ),
      reply(
        "balanced",
        [
          "charisma",
          "coach",
          "Suggest training in the river",
          "It is wet, it is cold, and it pulls you the wrong way. What more do you want?",
        ],
        [
          "The river takes eleven balls and one assistant coach. The assistant coach comes back.",
          "He thinks about it for a day, and by then it is raining.",
          "Running against the current is the hardest thing you have ever done, and nobody wants to get out.",
          "It is in the plan every summer from now on. They have named the spot after you.",
        ],
        { success: [bond("coach", 4)], triumph: [bond("coach", 7), morale(7)] },
      ),
      reply(
        "risky",
        [
          "strength",
          "coach",
          "Stay on and do extra",
          "Give me another twenty minutes. The season will not be cooler.",
        ],
        [
          "You wake up in the shade with your feet on a cool box.",
          "The doctor sends you inside. He does not ask.",
          "You are tired for a fortnight, and then you fly.",
          "The others see you out there. One after the other, they come back out.",
        ],
        {
          disaster: [{ type: "injury", weeks: 1 }],
          success: [xp("strength", 20)],
          triumph: [xp("strength", 35)],
        },
      ),
    ],
  ),
  summer(
    "summer-new-manager-rules",
    "House rules",
    ["coach", "captain"],
    { minAge: 21 },
    [
      "There is a sheet of paper on every peg. It has twenty-two rules on it. Number nine is about socks. Number seventeen only says “No.”",
      [
        "captain",
        "I have asked him what seventeen means. He said that I would know when the time came.",
      ],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "coach",
          "Learn all twenty-two",
          "Nine is socks. Eleven is telephones. Seventeen is no.",
        ],
        [
          "You break number four while you are reading number five.",
          "You know them all. Nobody asks.",
          "You are the only one who has not paid a fine by September.",
          "“You can explain seventeen to the others,” says your manager. He still does not tell you what it means.",
        ],
        { triumph: [bond("coach", 7)] },
      ),
      reply(
        "balanced",
        [
          "charisma",
          "captain",
          "Ask for a rule from the players",
          "We would like to have number twenty-three.",
        ],
        [
          "Twenty-three says that players do not make rules.",
          "He asks for it in writing, in three copies.",
          "Twenty-three: on Fridays the music is ours. He signs it.",
          "Twenty-three is about birthdays, and there is cake. It is the only one that everybody keeps.",
        ],
        { success: [bond("captain", 4)], triumph: [bond("captain", 7), morale(6)] },
      ),
      reply(
        "risky",
        [
          "composure",
          "coach",
          "Break seventeen, to find out what it is",
          "There is only one way to find out.",
        ],
        [
          "It was that. You run until dinner.",
          "Nobody notices. That is almost worse.",
          "He stands behind you and says it: “No.” So that is what it means.",
          "He laughs, for the first time since he was born. “I wanted to see who would try,” he says.",
        ],
        { disaster: [bond("coach", -7)], triumph: [bond("coach", 10)] },
      ),
    ],
  ),
  summer(
    "summer-old-shirt-van",
    "The van",
    ["friend", "buddy"],
    { minAge: 24 },
    [
      "The kit van has broken down on the way to the first friendly, with everything in it. There is a petrol station, a field, and a man who sells honey.",
      [
        "friend",
        "The match is in ninety minutes. We have eleven players, no shirts, and four kinds of honey.",
      ],
    ],
    [
      reply(
        "safe",
        [
          "composure",
          "friend",
          "Wait for the second van",
          "They will bring something. They always do.",
        ],
        [
          "They bring the training bibs of the under-nines.",
          "It starts an hour late, and nobody minds much.",
          "Everybody lies in the field and looks at the clouds. It is the best hour of the summer.",
          "The honey man knows somebody who knows somebody. The shirts arrive in a hearse, on time.",
        ],
        { triumph: [morale(8)] },
      ),
      reply(
        "balanced",
        [
          "vision",
          "friend",
          "Borrow the other team's away kit",
          "We will be them, and they will be them. How bad can it be?",
        ],
        [
          "You pass to the wrong ones for ninety minutes.",
          "It is two sizes too small. Nobody can lift their arms.",
          "It is confusing for ten minutes, and then it is fun.",
          "The referee gives up in the end and counts all the goals together.",
        ],
        { triumph: [morale(7)] },
      ),
      reply(
        "risky",
        ["strength", "buddy", "Push the van", "Everyone behind it. It is only four kilometres."],
        [
          "It is downhill after two. Nobody had thought of the brakes.",
          "You push it to the next bend. There is a hill.",
          "You arrive covered in dust and in very good spirits.",
          "The people from the village come to meet you and push as well. Nobody ever talks about the score.",
        ],
        { disaster: [{ type: "injury", weeks: 1 }], triumph: [morale(10), bond("friend", 5)] },
      ),
    ],
  ),
];
