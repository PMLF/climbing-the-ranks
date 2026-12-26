import type { StoryEvent } from "../events";
import {
  bal,
  bond,
  chapter,
  depart,
  later,
  money,
  morale,
  opening,
  paths,
  rep,
  risky,
  safe,
  tag,
  xp,
} from "./build";

/** A new owner, big promises, and what the club is worth when they run out. */
const TAKEOVER: StoryEvent[] = [
  opening(
    "new-owner",
    "A very expensive coat",
    ["captain"],
    { minWeek: 4, maxWeek: 24 },
    [
      "{club} has a new owner. He walks into the dressing room in a coat that cost more than your car and promises everything.",
      [
        "captain",
        "Heard it before. He wants a few of us in a video tonight, saying how happy we are.",
      ],
    ],
    [
      safe(
        "composure",
        "captain",
        "Keep your head down and train",
        "I will believe it when I see it.",
        [
          "The owner notices who would not smile, and remembers.",
          "You are left out of the new posters.",
          "Nobody can accuse you of anything.",
          "The captain says that is exactly the right answer.",
        ],
        paths([later("owner-wages", 10)], [later("owner-wages", 14)]),
      ),
      bal(
        "charisma",
        "captain",
        "Do the video and welcome him",
        "Why not? Could be good for us.",
        [
          "The video is edited so you appear to insult the old board.",
          "It is cringeworthy.",
          "The owner is delighted and learns your name.",
          "Your line becomes the club's slogan, and your face goes up on the stand.",
        ],
        {
          disaster: [tag("mocked"), later("owner-wages", 12)],
          setback: [later("owner-wages", 12)],
          success: [rep(3), later("owner-favourite", 9)],
          triumph: [rep(6), later("owner-favourite", 8)],
        },
      ),
      risky(
        "vision",
        "captain",
        "Ask him where the money comes from",
        "Where is all this coming from?",
        [
          "He stares, then asks the staff for your contract.",
          "A smooth non-answer and a cold look.",
          "He dodges, and the whole room sees him dodge.",
          "He stumbles badly. The captain starts asking questions of his own.",
        ],
        paths([bond("captain", 5), later("owner-wages", 10)], [later("owner-wages", 12)]),
      ),
    ],
    4,
  ),
  chapter(
    "owner-favourite",
    "The owner's table",
    ["coach"],
    [
      "The owner has taken to you. He wants you at dinners, and last night he told a table of strangers that you will start every match.",
      ["coach", "Did you ask him for that? Because he does not pick my team."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Say you asked for nothing",
        "Not a word from me. I will earn it.",
        [
          "He does not believe you, and drops you to make the point.",
          "He is not sure.",
          "He believes you.",
          "He tells the owner to leave you both alone, and you are grateful.",
        ],
        paths([tag("coach-doubts"), later("owner-wages", 12)], [later("owner-wages", 14)]),
      ),
      bal(
        "charisma",
        "coach",
        "Offer to stop going to the dinners",
        "I will stop going. It is your team.",
        [
          "The owner takes offence and the manager gets no thanks for it.",
          "It is awkward on both sides.",
          "The manager appreciates it.",
          "The manager says he has never seen a player turn down a free dinner for him.",
        ],
        paths([later("owner-wages", 10)], [tag("coach-backer"), later("owner-wages", 12)]),
      ),
      risky(
        "charisma",
        "coach",
        "Say the owner can see who is good",
        "Maybe he knows a player when he sees one.",
        [
          "You do not play for a month.",
          "The dressing room hears and stops saving you a seat.",
          "He has no choice but to pick you, and hates it.",
          "You back it up in training so completely that he cannot argue.",
        ],
        paths([tag("coach-doubts"), later("owner-wages", 9)], [rep(4), later("owner-wages", 14)]),
      ),
    ],
    { atClub: true },
  ),
  chapter(
    "owner-wages",
    "The wages are late",
    ["captain"],
    [
      "It is the ninth of the month and nobody has been paid. The kit man has not been paid in two.",
      ["captain", "We are voting. We do not train until the money is in. Are you with us?"],
    ],
    [
      safe(
        "composure",
        "captain",
        "Go with whatever the squad decides",
        "I am with the group.",
        [
          "You vote last and the captain calls it hiding.",
          "A week of empty pitches and no answer.",
          "The squad holds together.",
          "One voice from everyone, and the owner starts to sweat.",
        ],
        paths([later("owner-collapse", 6)], [later("owner-collapse", 8)]),
      ),
      bal(
        "charisma",
        "captain",
        "Offer to cover the staff's wages between you",
        "The kit man first. Who is in?",
        [
          "Nobody else puts in, and you are out of pocket alone.",
          "A thin collection.",
          "The squad chips in and the staff eat.",
          "It becomes a story the town will tell for years.",
        ],
        paths(
          [morale(-5), money(-2), later("owner-collapse", 7)],
          [rep(6), money(-0.5), tag("dressing-room-friend"), later("owner-collapse", 7)],
        ),
      ),
      risky(
        "composure",
        "captain",
        "Refuse to strike and keep training",
        "I came here to play. I am training.",
        [
          "You train alone while your team-mates watch from the car park. Some never forgive it.",
          "The captain does not speak to you for weeks.",
          "A few quietly join you.",
          "Supporters cheer you through the gates, which only makes it stranger.",
        ],
        {
          disaster: [tag("captain-grudge"), bond("captain", -20), later("owner-collapse", 6)],
          setback: [bond("captain", -12), later("owner-collapse", 7)],
          success: [later("owner-collapse", 8)],
          triumph: [rep(5), later("owner-collapse", 8)],
        },
      ),
    ],
    { atClub: true },
  ),
  chapter(
    "owner-collapse",
    "The gates are locked",
    ["captain"],
    [
      "The coat has gone, and so has the man in it. There is a chain on the training ground gate and a debt with five noughts.",
      [
        "captain",
        "The supporters are trying to buy the club. They have asked if we will stand with them.",
      ],
    ],
    [
      safe(
        "composure",
        "captain",
        "Wait for your agent's advice",
        "I need to think about my own future first.",
        [
          "It is quoted, and you are the face of the players who walked.",
          "The captain is quietly disappointed.",
          "Sensible. Nobody blames you much.",
          "You keep your options open and your dignity intact.",
        ],
        paths([rep(-6)], [later("club-saved", 12)]),
      ),
      bal(
        "charisma",
        "captain",
        "Stand with them at the public meeting",
        "I will be there. I will speak.",
        [
          "You freeze in front of a hall of frightened people.",
          "A short, flat speech.",
          "You say it plainly, and they believe you.",
          "The hall is on its feet and the money starts coming in that night.",
        ],
        paths([later("club-saved", 14)], [rep(5), later("club-saved", 10)]),
      ),
      risky(
        "composure",
        "captain",
        "Defer your own wages for the season",
        "Pay me when you can. I am not going.",
        [
          "It is not enough, and you have signed away money you needed.",
          "Your family think you have lost your mind.",
          "Others follow, and it buys the club time.",
          "It is the act that saves the club. Your name will be on something here for ever.",
        ],
        {
          disaster: [morale(-8), money(-8), later("club-saved", 14)],
          setback: [later("club-saved", 12)],
          success: [rep(8), later("club-saved", 10)],
          triumph: [rep(14), tag("known-face"), later("club-saved", 8)],
        },
      ),
    ],
    { atClub: true },
  ),
  chapter(
    "club-saved",
    "Ours again",
    ["captain"],
    [
      "The papers are signed. {club} belongs to eleven hundred people with very different opinions.",
      ["captain", "They want a player on the new board. I am too old and too rude. You?"],
    ],
    [
      safe(
        "composure",
        "captain",
        "Say someone else should do it",
        "I will do my talking on the pitch.",
        [
          "Someone with an axe to grind takes the seat.",
          "A missed chance.",
          "A good choice is found.",
          "You propose the kit man, and he cries.",
        ],
        paths([], [morale(6)]),
      ),
      bal(
        "vision",
        "captain",
        "Take the seat and do the reading",
        "I will do it. Send me the accounts.",
        [
          "The meetings run until midnight and your football suffers.",
          "You are out of your depth.",
          "You ask the questions that need asking.",
          "You find a saving that pays for the youth team.",
        ],
        paths([morale(-6)], [xp("vision", 40), rep(5)]),
      ),
      risky(
        "charisma",
        "captain",
        "Demand a say in signings too",
        "A seat, yes. And a say on who comes in.",
        [
          "It is leaked as a player trying to run the club.",
          "The members vote it down.",
          "They agree, within limits.",
          "Your first suggestion turns out to be an inspired one.",
        ],
        paths([rep(-4), tag("coach-doubts")], [rep(6), tag("dressing-room-friend")]),
      ),
    ],
    { atClub: true },
  ),
];

/** The manager sees a different player in you. */
const PROJECT: StoryEvent[] = [
  opening(
    "new-role",
    "The manager's idea",
    ["coach"],
    { fit: true, minWeek: 3, maxWeek: 24, minAge: 18 },
    [
      "{coach} has drawn a pitch on a napkin. The cross with your name on it is nowhere near where you play.",
      [
        "coach",
        "I think you could do something here that you do not know about yet. Will you try?",
      ],
    ],
    [
      safe(
        "composure",
        "coach",
        "Try it in training only",
        "In training, yes. Let us see.",
        [
          "You treat it as a joke, and he stops asking.",
          "Half-hearted work shows.",
          "You learn a few things without risking much.",
          "It suits you better than you expected, and he can see it.",
        ],
        paths([bond("coach", -8)], [later("role-test", 5)]),
      ),
      bal(
        "vision",
        "coach",
        "Ask him to show you why",
        "Show me what you are seeing.",
        [
          "You argue with every clip he plays.",
          "You nod without understanding.",
          "It begins to make sense.",
          "You finish his sentence, and he knows he is right about you.",
        ],
        paths([later("role-test", 6)], [xp("vision", 25), later("role-test", 4)]),
      ),
      risky(
        "composure",
        "coach",
        "Throw yourself into it completely",
        "All of it. Starting this morning.",
        [
          "You are lost all session, and the lads enjoy it.",
          "A muddle.",
          "Rough edges, real promise.",
          "He looks at the napkin and then at you, and grins.",
        ],
        paths([morale(-6), later("role-test", 6)], [tag("coach-backer"), later("role-test", 4)]),
      ),
    ],
  ),
  chapter(
    "role-test",
    "Not there yet",
    ["coach"],
    [
      "Weeks into it, you are good for an hour and lost for half. The old position is looking very comfortable.",
      ["coach", "This is the part where most people ask to go back."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Ask to go back",
        "I want my old job back.",
        [
          "Someone else has it now, and he is not giving it up.",
          "He agrees, with visible regret.",
          "He agrees, and you return a wiser player.",
          "“Fine,” he says. “But you will use what you learned.” You do.",
        ],
        paths([tag("coach-doubts")], [xp("composure", 20)]),
      ),
      bal(
        "vision",
        "coach",
        "Study it every evening",
        "Give me the footage. All of it.",
        [
          "You overthink every touch and play like a stranger.",
          "Information without instinct.",
          "The pieces start to fit.",
          "One morning it simply clicks.",
        ],
        paths([morale(-6)], [xp("vision", 40), later("role-master", 10)]),
      ),
      risky(
        "technique",
        "coach",
        "Play it your own way",
        "Let me do it how I see it.",
        [
          "You leave a hole that costs a goal in training, and then another.",
          "He takes you out of the experiment.",
          "Your version is odd, and it works.",
          "He rubs out the napkin and draws what you just did.",
        ],
        paths([tag("coach-doubts")], [xp("technique", 40), later("role-master", 9)]),
      ),
    ],
    { atClub: true, same: ["coach"] },
  ),
  chapter(
    "role-master",
    "Everyone wants one",
    ["coach", "journalist"],
    [
      "Other managers are asking where {coach} found a player like you. He found you on his own training pitch.",
      ["journalist", "So who gets the credit for this?"],
    ],
    [
      safe(
        "composure",
        "coach",
        "Give him all of it",
        "He saw it. I did not.",
        [
          "It sounds like you are asking for a favour.",
          "A bland line.",
          "He pretends not to be touched.",
          "He says, on record, that he has never coached anyone quicker to learn.",
        ],
        paths([], [tag("coach-backer"), rep(4)]),
      ),
      bal(
        "charisma",
        "journalist",
        "Share it fairly",
        "His idea, my legs.",
        [
          "The manager reads only the second half.",
          "Nobody remembers it.",
          "A good line, well received.",
          "It is the headline, and both of you frame it.",
        ],
        paths([bond("coach", -10)], [rep(5)]),
      ),
      risky(
        "charisma",
        "journalist",
        "Say you always knew you could",
        "I was ready. Somebody just had to ask.",
        [
          "The manager puts you straight back where you were.",
          "The squad rolls its eyes.",
          "Cocky, and people rather like it.",
          "It reaches clubs who like a player with a high opinion of himself.",
        ],
        paths([tag("coach-doubts"), bond("coach", -15)], [rep(8), tag("known-face")]),
      ),
    ],
    { atClub: true, same: ["coach"] },
  ),
];

/** The captain has noticed you do not agree with how he runs the room. */
const CAPTAINCY: StoryEvent[] = [
  opening(
    "two-camps",
    "Two ends of the room",
    ["captain", "friend"],
    { minWeek: 8, maxWeek: 30, minAge: 21 },
    [
      "The dressing room has split: the old lot by the showers, the young lot by the door. {friend} says the young lot want you to speak for them.",
      ["friend", "Somebody has to tell the captain his fines are a joke."],
      ["captain", "Something on your mind over there?"],
    ],
    [
      safe(
        "composure",
        "captain",
        "Refuse to be anyone's spokesman",
        "Nothing from me.",
        [
          "The young ones decide you have been bought.",
          "{friend} is let down.",
          "You stay out of it, for now.",
          "Both ends respect you for not stirring it.",
        ],
        paths([bond("friend", -12), later("camps-boil", 6)], [later("camps-boil", 10)]),
      ),
      bal(
        "charisma",
        "captain",
        "Ask to talk in private",
        "Five minutes, just us?",
        [
          "He makes you say it in front of everyone anyway.",
          "He hears you out and changes nothing.",
          "He listens, and bends a little.",
          "He says he did not know, and fixes it that afternoon.",
        ],
        paths([later("camps-boil", 6)], [bond("captain", 8), xp("charisma", 25)]),
      ),
      risky(
        "charisma",
        "captain",
        "Say it out loud, for all of them",
        "The fines are a joke and you know it.",
        [
          "The room explodes, and you are at the centre of it.",
          "Silence. None of the young lot backs you up.",
          "He glares, then concedes the point.",
          "Even the old lot are nodding. Something has shifted in here, towards you.",
        ],
        paths(
          [tag("captain-grudge"), later("camps-boil", 5)],
          [tag("dressing-room-friend"), later("camps-boil", 12)],
        ),
      ),
    ],
  ),
  chapter(
    "camps-boil",
    "A clear-the-air meeting",
    ["captain", "coach"],
    [
      "Results have turned and everybody blames the other end of the room. {coach} locks the door and says nobody leaves until it is sorted.",
      ["captain", "Go on, then. You usually have an opinion."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Talk only about the football",
        "We are not tracking runners. Start there.",
        [
          "Each side hears you blaming them.",
          "A dull, careful meeting.",
          "It gives everyone something to agree on.",
          "The manager writes your three points on the board and keeps them there.",
        ],
        paths([morale(-6)], [xp("vision", 20)]),
      ),
      bal(
        "charisma",
        "captain",
        "Admit your side's faults first",
        "We have been sulking. That is on us.",
        [
          "Your own friends turn on you.",
          "Nobody else follows your lead.",
          "The captain does the same, and the room softens.",
          "He walks across, takes your hand and holds it up.",
        ],
        paths([bond("captain", -8)], [bond("captain", 20), tag("vice-captain")]),
      ),
      risky(
        "charisma",
        "captain",
        "Say the captain is the problem",
        "It starts at the top. It starts with you.",
        [
          "The manager sides with his captain, and wants you to think about your future.",
          "He does not look at you again this season.",
          "It is brutal, and he takes it.",
          "He takes off the armband, thinks, and says he will earn it back.",
        ],
        {
          disaster: [tag("coach-doubts"), tag("captain-grudge"), bond("captain", -30)],
          setback: [tag("captain-grudge")],
          success: [rep(3), tag("dressing-room-friend")],
          triumph: [rep(6), tag("dressing-room-friend"), depart("captain", "wants-out")],
        },
      ),
    ],
    { atClub: true, same: ["captain"] },
  ),
];

export const CLUB: readonly StoryEvent[] = [...TAKEOVER, ...PROJECT, ...CAPTAINCY];
