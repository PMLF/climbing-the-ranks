import type { StoryEvent } from "../events";
import { bal, bond, chapter, morale, opening, paths, rep, risky, safe, tag, later } from "./build";

/** A stranger offers money for a very small thing on a football pitch. */
const FIX: StoryEvent[] = [
  opening(
    "stranger-offer",
    "A man who knows your name",
    ["agent"],
    { minAge: 18, minWeek: 6, maxWeek: 32 },
    [
      "A pleasant man buys your coffee. All he wants, he says, is one yellow card before half-time on a day of your choosing. The envelope is very thick.",
      "He leaves a number. You ring the only person you can think of.",
      ["agent", "Tell me you did not take anything. What are you going to do?"],
    ],
    [
      safe(
        "composure",
        "agent",
        "Throw the number away and forget it",
        "Nothing. It never happened.",
        [
          "You were photographed together. The man now has something on you.",
          "He knows where you buy your coffee, and he is back.",
          "You hear nothing more, for a while.",
          "You hear nothing more, for a while.",
        ],
        paths([later("fix-returns", 3)], [later("fix-returns", 12)]),
      ),
      bal(
        "charisma",
        "agent",
        "Report it to the league that afternoon",
        "I am ringing the integrity line. Now.",
        [
          "You tell it badly and sound as if you were negotiating.",
          "A tired voice takes notes and promises nothing.",
          "They take it very seriously indeed.",
          "They have been after this man for two years. You are the piece they needed.",
        ],
        paths([rep(-2), later("fix-hearing", 10)], [later("fix-hearing", 8)]),
      ),
      risky(
        "vision",
        "agent",
        "Meet him again to learn who is behind it",
        "I want names before I report anything.",
        [
          "He records you asking how much. Out of context it is damning.",
          "He smells it and turns threatening.",
          "You come away with a name.",
          "You come away with three names and a photograph.",
        ],
        {
          disaster: [later("fix-returns", 3)],
          setback: [morale(-6), later("fix-returns", 4)],
          success: [later("fix-hearing", 6)],
          triumph: [rep(4), later("fix-hearing", 5)],
        },
      ),
    ],
    3,
  ),
  chapter(
    "fix-returns",
    "He is back",
    ["parent"],
    [
      "A photograph arrives of you and the pleasant man. Then one of the house you grew up in.",
      ["parent", "Someone was asking about you at the door. Is everything all right?"],
    ],
    [
      safe(
        "composure",
        "parent",
        "Go to the police with the photographs",
        "No. It is not. I am sorting it today.",
        [
          "The delay looks bad, and you are questioned for hours.",
          "A long, frightening month.",
          "The police act quickly.",
          "A patrol car sits outside your family's house until it is over.",
        ],
        paths([rep(-5), later("fix-hearing", 8)], [later("fix-hearing", 6)]),
      ),
      bal(
        "charisma",
        "parent",
        "Tell your family everything first",
        "Sit down. I have to tell you something.",
        [
          "They panic and tell a neighbour, who tells a newspaper.",
          "Nobody sleeps.",
          "They steady you, and you report it together.",
          "{parent} picks up the phone before you can change your mind.",
        ],
        paths([rep(-6), later("fix-hearing", 6)], [morale(6), later("fix-hearing", 6)]),
      ),
      risky(
        "composure",
        "parent",
        "Pay him to go away",
        "It is nothing. I will handle it.",
        [
          "He takes the money and sells the story anyway.",
          "He takes it and asks for more.",
          "He takes it and disappears, and you will wonder for ever.",
          "He is arrested the next week with your money on him, and you must explain.",
        ],
        {
          disaster: [rep(-15), tag("mocked"), later("fix-hearing", 4)],
          setback: [morale(-10), later("fix-hearing", 8)],
          success: [morale(-8)],
          triumph: [later("fix-hearing", 3)],
        },
      ),
    ],
  ),
  chapter(
    "fix-hearing",
    "The hearing",
    ["journalist"],
    [
      "A wood-panelled room, three people behind a desk and your account of events read back to you.",
      ["journalist", "There is a crowd outside. Hero or suspect: they have not decided."],
    ],
    [
      safe(
        "composure",
        "journalist",
        "Give your evidence and leave by the back",
        "No comment. Not today.",
        [
          "Leaving by the back is the photograph they use.",
          "The doubt follows you around.",
          "You are cleared, quietly.",
          "The panel praises you by name, without you having to.",
        ],
        paths([rep(-8)], [rep(6)]),
      ),
      bal(
        "charisma",
        "journalist",
        "Make a short statement on the steps",
        "He offered money. I said no. That is it.",
        [
          "A fine for speaking out of turn, on top of everything.",
          "Your voice shakes and the clip is everywhere.",
          "It is exactly enough.",
          "It leads every bulletin, and the man's friends start talking to save themselves.",
        ],
        paths([rep(-5)], [rep(10), tag("known-face"), later("fix-ambassador", 30)]),
      ),
      risky(
        "charisma",
        "journalist",
        "Say the game is full of it and name names",
        "Ask these people. I will give you their names.",
        [
          "You cannot prove half of it. The lawyers' letters arrive in a stack.",
          "Football closes ranks against you.",
          "Two of the names are charged.",
          "It blows the whole thing open.",
        ],
        {
          disaster: [rep(-12), morale(-10)],
          setback: [rep(-6)],
          success: [rep(8), tag("known-face"), later("fix-ambassador", 30)],
          triumph: [rep(15), tag("known-face"), later("fix-ambassador", 26)],
        },
      ),
    ],
  ),
  chapter(
    "fix-ambassador",
    "A room of sixteen-year-olds",
    ["journalist"],
    [
      "The league asks you to tell academy players what to do when a pleasant man buys them coffee.",
      ["journalist", "They are on their phones already. Good luck."],
    ],
    [
      safe(
        "composure",
        "journalist",
        "Read the league's leaflet",
        "Right. Page one.",
        [
          "A boy at the back is openly asleep.",
          "Polite boredom.",
          "The message gets across.",
          "A coach asks for you to come back every year.",
        ],
        paths([], [rep(3)]),
      ),
      bal(
        "charisma",
        "journalist",
        "Tell them how frightened you were",
        "I did not sleep for a month.",
        [
          "Your voice goes and you have to stop.",
          "They are not sure what to do with it.",
          "Every phone is face down.",
          "One stays behind and says a man has been messaging him.",
        ],
        paths([], [morale(10), rep(5)]),
      ),
      risky(
        "charisma",
        "journalist",
        "Put a fake envelope on the table",
        "Who wants it? Be honest.",
        [
          "Half the room puts a hand up and a parent complains.",
          "It becomes a joke.",
          "The silence that follows does your work for you.",
          "The league films it and shows it at every academy in the country.",
        ],
        paths([rep(-3)], [rep(8), tag("known-face")]),
      ),
    ],
  ),
];

/** A film crew follows the club for a season, and mostly follows you. */
const DOCUMENTARY: StoryEvent[] = [
  opening(
    "film-crew",
    "There is a camera in the physio room",
    ["journalist", "coach"],
    { minWeek: 2, maxWeek: 14 },
    [
      "A film company is making a series about {club}. The director thinks you have a face people will follow.",
      ["journalist", "They want you wired for sound. Home as well, if you will."],
      ["coach", "If one of those things gets into my team talk, it goes out of the window."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Stay out of shot",
        "Not me. Film the others.",
        [
          "They film you anyway, from a distance, looking sullen.",
          "You are the moody one in the background.",
          "You barely appear.",
          "The mystery makes people curious about you.",
        ],
        paths([later("film-airs", 18)], [tag("coach-backer")]),
      ),
      bal(
        "charisma",
        "journalist",
        "Let them film at the club only",
        "Here, yes. Not at home.",
        [
          "They find a bad morning and film all of it.",
          "You are stiff on camera.",
          "You come across as yourself.",
          "The director rebuilds the first episode around you.",
        ],
        paths([later("film-airs", 18)], [rep(2), later("film-airs", 18)]),
      ),
      risky(
        "charisma",
        "journalist",
        "Let them in everywhere",
        "Come round. I have nothing to hide.",
        [
          "They catch a family argument and a very unflattering breakfast.",
          "Your family are not speaking to the director.",
          "It is open and likeable.",
          "They say you are a natural.",
        ],
        paths([morale(-5), later("film-airs", 16)], [rep(4), later("film-airs", 16)]),
      ),
    ],
  ),
  chapter(
    "film-airs",
    "Episode three",
    ["coach", "journalist"],
    [
      "The series is out. In episode three, something you muttered about the manager is played twice, with music.",
      ["coach", "My mother has seen it. My mother."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Apologise in private",
        "I was wrong to say it. I am sorry.",
        [
          "He says sorry in private for something said in public is cheap.",
          "He nods and stays cold.",
          "He accepts it.",
          "He laughs, eventually, and does an impression of you.",
        ],
        paths([tag("coach-doubts")], [later("film-fame", 8)]),
      ),
      bal(
        "charisma",
        "journalist",
        "Explain what they cut",
        "Play the next ten seconds. Please.",
        [
          "The next ten seconds are worse.",
          "Nobody wants the longer version.",
          "The full clip shows you were joking.",
          "The company releases it, and you and the manager come out looking like friends.",
        ],
        paths([rep(-4), tag("coach-doubts")], [rep(3), later("film-fame", 8)]),
      ),
      risky(
        "charisma",
        "coach",
        "Stand by every word",
        "I said it because it is true.",
        [
          "You are dropped, and episode four covers that too.",
          "A long freeze.",
          "He respects it more than he will say.",
          "He changes the thing you complained about.",
        ],
        paths([tag("coach-doubts"), bond("coach", -20)], [rep(6), later("film-fame", 6)]),
      ),
    ],
    { atClub: true },
  ),
  chapter(
    "film-fame",
    "Recognised in the bakery",
    ["agent"],
    [
      "People who have never watched a match know what you have for breakfast. Brands have noticed.",
      ["agent", "I have a game show, a clothing line and a hair transplant clinic."],
    ],
    [
      safe(
        "composure",
        "agent",
        "Turn them all down",
        "I am a footballer. Say no to all of it.",
        [
          "The brands decide you are difficult, and so does your agent.",
          "Money you will not see again.",
          "Your life stays your own.",
          "People like you more for it.",
        ],
        paths([], [morale(6), tag("coach-backer")]),
      ),
      bal(
        "vision",
        "agent",
        "Pick one that you actually believe in",
        "One. Let me choose it.",
        [
          "You pick the one that collapses in a month.",
          "A dull campaign.",
          "A good fit, well paid.",
          "It raises money for the youth pitches back home, and you front it.",
        ],
        paths([rep(-2)], [rep(6), morale(5)]),
      ),
      risky(
        "charisma",
        "agent",
        "Take the lot",
        "All three. Make hay.",
        [
          "You are on every screen and nowhere on the pitch. The songs are not kind.",
          "The hair advert will follow you for ever.",
          "Exhausting, and very profitable.",
          "You turn out to be good at it. All of it.",
        ],
        paths([rep(-4), tag("mocked"), tag("coach-doubts")], [rep(10), tag("known-face")]),
      ),
    ],
  ),
];

export const SPOTLIGHT: readonly StoryEvent[] = [...FIX, ...DOCUMENTARY];
