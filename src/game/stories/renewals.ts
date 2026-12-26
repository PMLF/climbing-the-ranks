import type { StoryEvent } from "../events";
import { bal, moment, money, morale, renew, rep, risky, safe, tag } from "./build";

/** Talks about a new contract, each told once in a career. */
export const RENEWALS: readonly StoryEvent[] = [
  moment(
    "renewal-lunch",
    "Lunch with the director",
    ["agent"],
    { minWeek: 14, maxWeek: 36, contractEnding: true },
    [
      "The director has booked a table at the back and ordered for everybody. There is a folder under the bread basket.",
      ["agent", "Eat slowly. Whoever asks for the bill first pays for it."],
    ],
    [
      safe(
        "composure",
        "agent",
        "Read it, and sign it over coffee",
        "Where do I put my name?",
        [
          "There was a second page. You read it in the car.",
          "It is what they offered in the first place, and the fish was cold.",
          "A fair contract, signed before the plates are cleared.",
          "The director had room for a little more, and gives it because you were easy company.",
        ],
        {
          disaster: [renew(0.85)],
          setback: [renew(0.95)],
          success: [renew(1)],
          triumph: [renew(1.15)],
        },
      ),
      bal(
        "vision",
        "agent",
        "Ask for more when you play more",
        "Pay me for the matches I play.",
        [
          "The director puts the folder back in his bag, and the bread basket stays where it was.",
          "The director will think about it. He is still thinking at the end of the month.",
          "So much a week, and so much more for every start.",
          "The director agrees to all of it, because he does not believe you will get there. You will.",
        ],
        { success: [renew(1.1)], triumph: [renew(1.25)] },
      ),
      risky(
        "charisma",
        "agent",
        "Tell him what the others are offering",
        "You are not the only one buying me lunch.",
        [
          "“Which others?” You name one. He plays golf with their director.",
          "The director wishes you luck with them, and pays for the lunch.",
          "The director writes a new number on the napkin.",
          "The director leaves the table to make a call, and comes back with a figure that stops your agent in the middle of a mouthful.",
        ],
        {
          disaster: [rep(-3), morale(-4)],
          success: [renew(1.3)],
          triumph: [renew(1.8), morale(6)],
        },
      ),
    ],
  ),
  moment(
    "renewal-coach",
    "The door left open",
    ["coach"],
    { minWeek: 20, maxWeek: 36, contractEnding: true },
    [
      "{coach} calls you in and leaves the door open, which nobody can remember happening before.",
      ["coach", "They asked me whether to keep you. I would like to hear what you think I said."],
    ],
    [
      safe(
        "composure",
        "coach",
        "Say that you want to stay",
        "I hope you said yes. I like it here.",
        [
          "“I said it depends.” The offer that comes depends as well.",
          "He nods, and says the club will be in touch. It takes them weeks.",
          "“I said yes.” The papers are on your peg in the morning.",
          "“I said that if you go, I want to know who is replacing me too.”",
        ],
        {
          disaster: [renew(0.85)],
          success: [renew(1)],
          triumph: [renew(1.1), tag("coach-backer")],
        },
      ),
      bal(
        "vision",
        "coach",
        "Ask what he needs from you",
        "What would make it an easy yes?",
        [
          "He gives you a list. It is a long one, and he has clearly had it for a while.",
          "“Ask me again when we are safe.”",
          "Two things, both of them fair. The contract follows.",
          "You talk for an hour with the door still open, and half the staff hear him say you are the future of this side.",
        ],
        { success: [renew(1.05)], triumph: [renew(1.15), morale(8)] },
      ),
      risky(
        "charisma",
        "coach",
        "Say that you have not decided about him",
        "I was asked the same about you.",
        [
          "He closes the door. You are on the wrong side of it.",
          "He does not laugh, and you wait for him to.",
          "He laughs until he has to sit down, and rings upstairs while you are there.",
          "“Give him what he wants,” he says into the phone, “before I am the one who has to ask.”",
        ],
        { success: [renew(1.2)], triumph: [renew(1.5)] },
      ),
    ],
  ),
  moment(
    "renewal-free",
    "Free in the summer",
    ["agent"],
    { minWeek: 20, maxWeek: 36, minAge: 23, contractEnding: true },
    [
      "Your name is on a list in the paper: the best players nobody will have to pay for in July.",
      ["agent", "Best advertising I have ever had, and it cost me nothing. What do we do with it?"],
    ],
    [
      safe(
        "composure",
        "agent",
        "Give your club the first word",
        "Ring them before you ring anyone.",
        [
          "They take it for weakness, and the offer looks like it.",
          "They thank you for calling and send the offer they had last year.",
          "They have been waiting for that call. You sign within the week.",
          "They send the offer round by hand, and it has been typed again since the list came out.",
        ],
        {
          disaster: [renew(0.9)],
          setback: [renew(0.95)],
          success: [renew(1.05)],
          triumph: [renew(1.2)],
        },
      ),
      bal(
        "vision",
        "agent",
        "Ask for money for signing",
        "They are saving a fee. Some of it is mine.",
        [
          "They say no to that, and then to the rest of it.",
          "They will talk about it once the season is safe.",
          "You sign, and there is something extra in the account on Friday.",
          "They pay it at once, and ask you not to tell the squad. The squad knows by lunch.",
        ],
        { success: [renew(1), money(10)], triumph: [renew(1.1), money(20)] },
      ),
      risky(
        "charisma",
        "agent",
        "Tell the paper that you are listening",
        "Everybody has my agent's number.",
        [
          "Nobody rings. The supporters do sing, but not the song you know.",
          "Two clubs ring, and both of them wanted somebody else on the list.",
          "The phone does not stop, and your club hears it ringing.",
          "Your club beats every offer before your agent has finished reading them out.",
        ],
        {
          disaster: [rep(-5), morale(-5)],
          success: [renew(1.35), rep(3)],
          triumph: [renew(1.9), rep(6)],
        },
      ),
    ],
  ),
  moment(
    "renewal-young",
    "A pen with your name on it",
    ["parent", "agent"],
    { minWeek: 14, maxWeek: 36, maxAge: 22, contractEnding: true },
    [
      "The club want you to sign for longer, with a photographer in the room and {parent} next to you in a good jacket.",
      ["parent", "Is this the one? I bought a pen, in case it is the one."],
    ],
    [
      safe(
        "composure",
        "parent",
        "Sign with the new pen",
        "This is the one.",
        [
          "The pen does not work. In every photo you are borrowing the director's.",
          "It is not much of a rise, and {parent} is too proud for you to say so.",
          "You sign, and the photo is on the kitchen wall by the evening.",
          "The director sees {parent} crying and finds a bonus nobody had talked about.",
        ],
        {
          disaster: [renew(0.9)],
          setback: [renew(0.95)],
          success: [renew(1), morale(5)],
          triumph: [renew(1.15), morale(8)],
        },
      ),
      bal(
        "vision",
        "agent",
        "Ask for matches before years",
        "I will sign it when I know where I will play.",
        [
          "“Boys your age usually say thank you,” says the director. Nothing is signed.",
          "They promise to look into it, and the photographer goes home.",
          "They show you the plan for the next two seasons, and you are in it.",
          "They take the photo with you holding a first-team shirt, not the one they had brought.",
        ],
        { success: [renew(1.1)], triumph: [renew(1.25), rep(3)] },
      ),
      risky(
        "charisma",
        "agent",
        "Ask to be paid like a first-team player",
        "I do the same job. I should have the same payslip.",
        [
          "The room goes quiet. {parent} puts the cap back on the pen.",
          "“Next year,” they say, and mean it as a kindness.",
          "They blink first.",
          "They pay it, and by Monday two other youngsters are asking for the same.",
        ],
        { disaster: [morale(-5)], success: [renew(1.5)], triumph: [renew(2.2), morale(6)] },
      ),
    ],
  ),
];
