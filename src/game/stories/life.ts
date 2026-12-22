import type { StoryEvent } from "../events";
import {
  bal,
  bond,
  chapter,
  morale,
  opening,
  paths,
  rep,
  risky,
  safe,
  tag,
  later,
  xp,
} from "./build";

/** A child on the way, and a career that now has to fit around someone. */
const BABY: StoryEvent[] = [
  opening(
    "baby-news",
    "Two lines",
    ["partner"],
    { minAge: 21, tagsAll: ["living-together"] },
    [
      "{partner} puts a small white stick on the table between you and does not say anything at all.",
      ["partner", "Well? Your face is doing something. What is it doing?"],
    ],
    [
      safe(
        "composure",
        "partner",
        "Hold her and say you will manage",
        "We will manage. Come here.",
        [
          "She hears someone being brave, not someone being happy.",
          "A careful, worried evening.",
          "It is what she needed.",
          "You both sit on the floor laughing for no reason.",
        ],
        paths([later("baby-scan", 9)], [morale(8), later("baby-scan", 9)]),
      ),
      bal(
        "charisma",
        "partner",
        "Say you are thrilled and terrified",
        "Happiest and most frightened I have been.",
        [
          "“Only one of us gets to be terrified.”",
          "It comes out muddled.",
          "She feels exactly the same.",
          "You write the date on the kitchen wall, where it stays.",
        ],
        paths([later("baby-scan", 9)], [morale(12), later("baby-scan", 9)]),
      ),
      risky(
        "composure",
        "partner",
        "Ask what it means for your career",
        "What if a club abroad comes in?",
        [
          "She goes to stay with a friend for a week.",
          "A silence you will be reminded of.",
          "She is hurt, then practical.",
          "She had already thought about it, and has a better plan than you.",
        ],
        paths([bond("partner", -25), morale(-8), later("baby-scan", 10)], [later("baby-scan", 9)]),
      ),
    ],
  ),
  chapter(
    "baby-scan",
    "The scan and the fixture list",
    ["partner", "coach"],
    [
      "The important scan is the morning the squad leaves for three days at a training camp.",
      ["partner", "I know. I do know. I am only telling you the time."],
      ["coach", "Your decision. I will not pretend the bus waits."],
    ],
    [
      safe(
        "composure",
        "partner",
        "Travel, and be on the phone for it",
        "Ring me the second you are in there.",
        [
          "The phone is in a locker when it matters.",
          "She goes alone and does not forget it.",
          "You hear the heartbeat from a service station.",
          "The whole bus goes quiet to hear it, then cheers.",
        ],
        paths([bond("partner", -10), later("baby-born", 18)], [morale(8), later("baby-born", 18)]),
      ),
      bal(
        "charisma",
        "coach",
        "Ask to join the squad later",
        "Let me go to the scan and drive up after.",
        [
          "Traffic. You miss the scan and the first day.",
          "He says yes and leaves you out anyway.",
          "He agrees, and you make it.",
          "He tells you he missed his own daughter's, and not to be a fool.",
        ],
        paths([tag("coach-doubts"), later("baby-born", 18)], [morale(10), later("baby-born", 18)]),
      ),
      risky(
        "composure",
        "coach",
        "Miss the camp entirely",
        "I am not going. I will be at the scan.",
        [
          "A fine, a public rebuke and a shirt that someone else now wears.",
          "The club is not understanding.",
          "You are there, and it is worth it.",
          "The supporters hear why and unfurl a banner.",
        ],
        paths(
          [tag("coach-doubts"), rep(-3), later("baby-born", 18)],
          [morale(14), later("baby-born", 18)],
        ),
      ),
    ],
  ),
  chapter(
    "baby-born",
    "Three kilos",
    ["partner", "captain"],
    [
      "You have slept two hours in three days. There is a very small person asleep on your chest.",
      ["partner", "Training is at ten. One of us should look as if they can stand."],
      ["captain", "Messaged you. Welcome to being tired for ever."],
    ],
    [
      safe(
        "composure",
        "partner",
        "Do the nights and train on nothing",
        "I will do tonight. Sleep.",
        [
          "You fall asleep in a team meeting and pull a muscle in the warm-up.",
          "A fortnight of fog.",
          "Exhausting and wonderful.",
          "You have never been happier, and it shows in everything.",
        ],
        paths([morale(-5), later("baby-steps", 44)], [morale(14), later("baby-steps", 44)]),
      ),
      bal(
        "vision",
        "partner",
        "Agree a rota around match days",
        "Match eve I sleep. The rest are mine.",
        [
          "The rota survives one night.",
          "It is a negotiation at four in the morning.",
          "It works, mostly.",
          "Your families join the rota and everyone sleeps.",
        ],
        paths([later("baby-steps", 44)], [morale(12), later("baby-steps", 44)]),
      ),
      risky(
        "charisma",
        "captain",
        "Tell the supporters yourself",
        "Everyone should hear it from me.",
        [
          "You share too much, and photographers camp outside your door.",
          "A few kind words and a mountain of advice.",
          "The supporters take the baby to their hearts.",
          "A banner with a very small football on it hangs behind the goal for months.",
        ],
        paths([later("baby-steps", 44)], [morale(10), rep(5), later("baby-steps", 44)]),
      ),
    ],
  ),
  chapter(
    "baby-steps",
    "First steps",
    ["partner"],
    [
      "The very small person has started walking, towards a ball. {partner} watches you watching.",
      ["partner", "Do not start. We said we would not push."],
    ],
    [
      safe(
        "composure",
        "partner",
        "Roll the ball away and pick up a book",
        "Absolutely. Look, a nice book.",
        [
          "The book is thrown at you.",
          "The ball wins.",
          "A quiet afternoon on the rug.",
          "The child brings you the ball anyway, and you both give in.",
        ],
        paths([], [morale(8)]),
      ),
      bal(
        "technique",
        "partner",
        "Just one little pass",
        "One. Gentle. For science.",
        [
          "Tears, and a bruised shin for you.",
          "The child sits on the ball.",
          "A wobbly kick back.",
          "A clean left foot. You both stare.",
        ],
        paths([], [morale(12)]),
      ),
      risky(
        "charisma",
        "partner",
        "Film it and share it with the world",
        "People have to see this.",
        [
          "She did not agree to this, and says so at length.",
          "The comments are unpleasant.",
          "It is sweet and widely loved.",
          "It is watched millions of times.",
        ],
        paths([bond("partner", -15)], [rep(5), tag("known-face")]),
      ),
    ],
  ),
];

/** A child at the fence, and what a few minutes of your time turns into. */
const FENCE: StoryEvent[] = [
  opening(
    "kid-at-fence",
    "The same face every day",
    ["parent2"],
    { minWeek: 3, maxWeek: 30 },
    [
      "A boy of about ten has been at the training ground fence every afternoon, in boots two sizes too big, copying you.",
      "You mention him on the phone home.",
      ["parent2", "Somebody stopped for you once. Do you remember?"],
    ],
    [
      safe(
        "composure",
        "parent2",
        "Sign something and wave",
        "I will take him a shirt.",
        [
          "You give the shirt to the wrong child, in front of him.",
          "He says thank you and looks as if he wanted more.",
          "He sleeps in the shirt for a month.",
          "His mother writes that he has not stopped smiling.",
        ],
        paths([], [morale(5), later("kid-grown", 70)]),
      ),
      bal(
        "technique",
        "parent2",
        "Spend ten minutes with him after training",
        "He wants to learn. I can show him one thing.",
        [
          "He twists his ankle in the big boots.",
          "You are in a hurry and it shows.",
          "One trick, learned properly.",
          "He is startlingly good. You tell the academy coach.",
        ],
        {
          success: [morale(8), later("kid-grown", 70)],
          triumph: [morale(10), rep(2), later("kid-grown", 55)],
        },
      ),
      risky(
        "charisma",
        "parent2",
        "Buy him boots and speak to his family",
        "I am going to find his parents.",
        [
          "The family take it as charity and he stops coming.",
          "Awkward on a doorstep.",
          "They accept, and invite you in.",
          "You eat with them, and gain a second family in this town.",
        ],
        paths([morale(-3)], [morale(12), later("kid-grown", 55)]),
      ),
    ],
  ),
  chapter(
    "kid-grown",
    "The boots fit now",
    ["parent2"],
    [
      "A message reaches you through three people. The boy from the fence has been offered a place at an academy.",
      ["parent2", "He says it is because of you. His family cannot afford the travel."],
    ],
    [
      safe(
        "composure",
        "parent2",
        "Send your congratulations",
        "Tell him well done from me.",
        [
          "The place goes to someone who can get there.",
          "A kind note and nothing else.",
          "They find a way, with your note in his pocket.",
          "He frames the note. His club raises the fare.",
        ],
        paths([], [morale(5)]),
      ),
      bal(
        "vision",
        "parent2",
        "Pay for the travel for a year",
        "A year of tickets. Keep my name out.",
        [
          "He is released after six months and thinks he has let you down.",
          "The money goes on something else.",
          "He makes the most of every journey.",
          "He is made captain of his age group.",
        ],
        paths([morale(-3)], [morale(12), rep(3)]),
      ),
      risky(
        "charisma",
        "parent2",
        "Start a small fund for children like him",
        "Not just him. How many are there?",
        [
          "It is badly run, and there are questions about the money.",
          "Three donations and a lot of forms.",
          "Six children get to training who could not before.",
          "It grows into something that will outlast your career.",
        ],
        paths([rep(-5)], [morale(14), rep(10), xp("charisma", 30)]),
      ),
    ],
  ),
];

/** Something to do with your head besides football. */
const STUDY: StoryEvent[] = [
  opening(
    "night-class",
    "A leaflet on the coach",
    ["sibling"],
    { minAge: 19, minWeek: 2, maxWeek: 16 },
    [
      "A players' union leaflet, left on the team bus, offers a degree you can do between matches. {sibling} finds it in your bag.",
      ["sibling", "You? Studying? You once revised the wrong subject."],
    ],
    [
      safe(
        "composure",
        "sibling",
        "Try one short course",
        "One course. Then we will see.",
        [
          "You never open the box of books.",
          "You limp to the end of it.",
          "You pass, and rather enjoy it.",
          "Top of the group. Your tutor suggests the full thing.",
        ],
        paths([], [later("exam-week", 16)]),
      ),
      bal(
        "vision",
        "sibling",
        "Enrol for the whole degree",
        "All of it. Business and sport.",
        [
          "You fall behind in the first month.",
          "It is harder than you thought.",
          "You keep up, on buses and in hotel rooms.",
          "Two team-mates sign up because of you.",
        ],
        paths([later("exam-week", 14)], [xp("vision", 30), later("exam-week", 14)]),
      ),
      risky(
        "charisma",
        "sibling",
        "Bet your sibling you will finish first",
        "Enrol too. Loser buys dinner for life.",
        [
          "They finish with honours. You do not finish.",
          "You are losing badly.",
          "Neck and neck, and both working.",
          "You are well ahead and unbearable about it.",
        ],
        paths([morale(-4), later("exam-week", 16)], [morale(8), later("exam-week", 14)]),
      ),
    ],
  ),
  chapter(
    "exam-week",
    "Exam on Thursday, match on Saturday",
    ["coach"],
    [
      "There are books on the physio's table and revision notes open on your phone.",
      ["coach", "Is that going to be a problem for me?"],
    ],
    [
      safe(
        "composure",
        "coach",
        "Tell him football comes first",
        "No, boss. I will resit if I must.",
        [
          "You fail, and give it up.",
          "A scraped resit, months later.",
          "You pass, just, and your training does not suffer.",
          "He lets you off Thursday anyway.",
        ],
        paths([morale(-5)], [tag("coach-backer"), xp("composure", 20)]),
      ),
      bal(
        "vision",
        "coach",
        "Plan both around the training week",
        "I have a timetable. Look.",
        [
          "Both go badly.",
          "One goes well, and it is not the football.",
          "Both are done properly.",
          "Distinction on Thursday, and the sharpest man in training on Friday.",
        ],
        paths([morale(-8), tag("coach-doubts")], [xp("vision", 45), morale(10)]),
      ),
      risky(
        "strength",
        "coach",
        "Revise through the night and tell nobody",
        "Not a problem at all.",
        [
          "You fall asleep on the massage table and miss the team meeting.",
          "You sleep through the alarm.",
          "You survive on coffee and pass.",
          "Somehow you are brilliant at both on no sleep.",
        ],
        paths([tag("coach-doubts"), morale(-6)], [xp("vision", 35), xp("strength", 20)]),
      ),
    ],
  ),
];

export const LIFE: readonly StoryEvent[] = [...BABY, ...FENCE, ...STUDY];
