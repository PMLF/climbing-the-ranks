import type { EventOption, Outcome, StoryEvent } from "../events";
import { bal, depart, moment, morale, rep, risky, safe, tag, untag, xp } from "./build";

/**
 * Whatever the player does, the thing that caused the scene is dealt with.
 */
export function answers(cause: string, event: StoryEvent): StoryEvent {
  return {
    ...event,
    options: event.options.map((option) => ({
      ...option,
      outcomes: mapOutcomes(option.outcomes, (outcome) => ({
        ...outcome,
        effects: [untag(cause), ...(outcome.effects ?? [])],
      })),
    })),
  };
}

const mapOutcomes = (
  outcomes: EventOption["outcomes"],
  change: (outcome: Outcome) => Outcome,
): EventOption["outcomes"] => ({
  disaster: change(outcomes.disaster),
  setback: change(outcomes.setback),
  success: change(outcomes.success),
  triumph: change(outcomes.triumph),
});

/** Scenes that only happen because of something you did before. */
export const ECHOES: readonly StoryEvent[] = [
  answers(
    "photo-scandal",
    moment(
      "scandal-sponsor",
      "The photograph comes back",
      ["agent"],
      { tagsAll: ["photo-scandal"] },
      [
        "A sponsor has seen the photograph from that night. Their man uses the word 'values' three times.",
        ["agent", "We can still save this. How much pride have you got?"],
      ],
      [
        safe(
          "composure",
          "agent",
          "Apologise and mean it",
          "It was stupid. I will say so.",
          [
            "The apology is read as insincere and the deal goes.",
            "They shelve you for a while.",
            "They accept it.",
            "They build a campaign about second chances around you.",
          ],
          { disaster: [rep(-5)], success: [rep(2)], triumph: [rep(7)] },
        ),
        bal(
          "charisma",
          "agent",
          "Offer to do their community work for free",
          "Give me your charity visits. No fee.",
          [
            "You miss the first visit.",
            "They are lukewarm.",
            "Good work, quietly done.",
            "You love it, and it shows.",
          ],
          { success: [rep(4)], triumph: [rep(8), morale(8)] },
        ),
        risky(
          "charisma",
          "agent",
          "Say your nights are your own",
          "I did nothing wrong. Tell them.",
          [
            "Every sponsor you have reads it.",
            "The deal is gone.",
            "Some people cheer you for it.",
            "A rival brand signs you for exactly that attitude.",
          ],
          { disaster: [rep(-12)], setback: [rep(-4)], triumph: [rep(8), tag("known-face")] },
        ),
      ],
    ),
  ),
  answers(
    "captain-grudge",
    moment(
      "grudge-showdown",
      "He has not forgotten",
      ["captain"],
      { tagsAll: ["captain-grudge"] },
      [
        "You are on the worst running drill again. {captain} chose the groups.",
        ["captain", "Something to say? Say it now, or run."],
      ],
      [
        safe(
          "composure",
          "captain",
          "Run it, every metre",
          "(You run.)",
          [
            "You collapse and he walks past.",
            "He adds another lap.",
            "He watches you finish and says nothing, which is progress.",
            "He hands you his water. It seems to be over.",
          ],
          { triumph: [xp("strength", 30), morale(5)] },
        ),
        bal(
          "charisma",
          "captain",
          "Ask to settle it once and for all",
          "What do I have to do?",
          [
            "“Leave,” he says, and he is not joking.",
            "He shrugs and walks off.",
            "He tells you, and it is fair.",
            "You shake hands, and he apologises for his side of it.",
          ],
          {
            disaster: [morale(-8)],
            success: [morale(6)],
            triumph: [morale(10), tag("dressing-room-friend")],
          },
        ),
        risky(
          "charisma",
          "captain",
          "Take it to the manager",
          "(You knock on the office door.)",
          [
            "The manager backs his captain and you are the problem.",
            "The captain finds out and it gets worse.",
            "The manager has a word, and it stops.",
            "It turns out you are not the first. The captain is told to find a club.",
          ],
          { disaster: [tag("coach-doubts")], triumph: [depart("captain", "pushed-out")] },
        ),
      ],
    ),
  ),
  moment(
    "players-rep",
    "Everyone's problem is yours",
    ["friend", "coach"],
    { tagsAll: ["dressing-room-friend"], minAge: 20, minWeek: 6 },
    [
      "People have started bringing you things: bonuses, bus seats, a feud about the music.",
      ["friend", "The lads want you to ask about the win bonus. You are good at this."],
      ["coach", "You have the look of a man with a list."],
    ],
    [
      safe(
        "composure",
        "friend",
        "Say you are only a player",
        "Ask the captain. I just play here.",
        [
          "They feel you only want to be popular when it is easy.",
          "A little disappointment.",
          "No harm done.",
          "The captain thanks you for not going round him.",
        ],
      ),
      bal(
        "vision",
        "coach",
        "Ask for ten minutes and come prepared",
        "I have the figures. Ten minutes?",
        [
          "Your figures are wrong.",
          "He listens and says no.",
          "A fair compromise.",
          "He agrees to the lot and asks where you learned to do that.",
        ],
        { disaster: [tag("mocked")], triumph: [rep(4), xp("vision", 30)] },
      ),
      risky(
        "charisma",
        "coach",
        "Say the squad is not happy",
        "Nobody is happy. I am the polite one.",
        [
          "He marks you down as the ringleader.",
          "A cold meeting.",
          "He takes it seriously.",
          "The money is found and your name is gold in that room.",
        ],
        {
          disaster: [tag("coach-doubts")],
          success: [morale(5)],
          triumph: [morale(10), tag("vice-captain")],
        },
      ),
    ],
  ),
  answers(
    "bold-claim",
    moment(
      "bold-words",
      "The quote on their wall",
      ["journalist"],
      { tagsAll: ["bold-claim"], minWeek: 10 },
      [
        "This week's opponents have put your old boast on a banner, and a picture of it is everywhere.",
        ["journalist", "Any regrets? You have about a minute."],
      ],
      [
        safe(
          "composure",
          "journalist",
          "Walk past it",
          "I have a match to play.",
          [
            "You think of nothing else all week.",
            "It gets under your skin.",
            "It rolls off you.",
            "You do not even see it, and they can tell.",
          ],
          { triumph: [xp("composure", 30)] },
        ),
        bal(
          "charisma",
          "journalist",
          "Ask them to send it so you can sign it",
          "Send it over. I will sign it.",
          [
            "It comes back in very small pieces.",
            "They never send it.",
            "Even they have to laugh.",
            "Their supporters thank you in public. Unheard of.",
          ],
          { success: [rep(3)], triumph: [rep(7), tag("known-face")] },
        ),
        risky(
          "charisma",
          "journalist",
          "Say it again, louder",
          "Tell them to print a bigger one.",
          [
            "You trip over your own words and the clip goes round for days.",
            "The noise is dreadful.",
            "The nerve of it carries you.",
            "The whole country is talking about you.",
          ],
          { disaster: [tag("mocked"), morale(-8)], triumph: [rep(9), morale(8)] },
        ),
      ],
    ),
  ),
  moment(
    "married-away",
    "The empty side of the bed",
    ["partner"],
    { tagsAll: ["married"], minWeek: 8 },
    [
      "It is the sixth weekend away in eight. {partner} has stopped asking what time you will be back.",
      ["partner", "I married you, not a fixture list. When are we ever in the same room?"],
    ],
    [
      safe(
        "composure",
        "partner",
        "Promise the next free week",
        "The break in the calendar. It is yours.",
        [
          "The break is filled with a club trip.",
          "She has heard it before.",
          "You keep it, and it helps.",
          "The best week either of you can remember.",
        ],
        { disaster: [morale(-10)], success: [morale(8)], triumph: [morale(14)] },
      ),
      bal(
        "vision",
        "partner",
        "Plan the season together on the kitchen table",
        "Get the calendar. Every date.",
        [
          "Seeing it written down makes it worse.",
          "It is a bleak-looking calendar.",
          "You find more days than either of you thought.",
          "She finds a way to travel to half the away games.",
        ],
        { disaster: [morale(-8)], success: [morale(6)], triumph: [morale(12)] },
      ),
      risky(
        "composure",
        "partner",
        "Remind her what this life pays for",
        "Somebody has to pay for the room.",
        [
          "She sleeps somewhere else for a while.",
          "A very long silence.",
          "A row that finally gets to the point.",
          "You both laugh at how pompous you sounded, and start again.",
        ],
        { disaster: [morale(-15)], setback: [morale(-8)], triumph: [morale(10)] },
      ),
    ],
  ),
  moment(
    "armband-test",
    "Your turn to say something",
    ["captain"],
    { tagsAll: ["vice-captain"], minWeek: 6 },
    [
      "The captain is out and you have the armband. It is half-time and two goals down in a practice match that is going very badly.",
      "The captain, injured, watches from the side.",
      ["captain", "Well? They are all looking at you."],
    ],
    [
      safe(
        "composure",
        "captain",
        "Speak quietly to each man",
        "(You work your way round the room.)",
        [
          "You run out of time and the whistle goes.",
          "Nothing changes.",
          "They settle.",
          "You turn it round, and he stops drinking his coffee to watch.",
        ],
        { success: [xp("charisma", 15)], triumph: [xp("charisma", 35), morale(8)] },
      ),
      bal(
        "vision",
        "captain",
        "Change how you are lining up",
        "Their left is open. Listen.",
        [
          "You concede three more.",
          "Confusion.",
          "It stops the rot.",
          "It wins the match. He says he would not have seen it.",
        ],
        {
          disaster: [morale(-6)],
          success: [xp("vision", 20)],
          triumph: [xp("vision", 40), rep(3)],
        },
      ),
      risky(
        "charisma",
        "captain",
        "Let them have it",
        "Is this what you came here for?",
        [
          "A senior man tells you where to put your armband.",
          "Silence, and not the good kind.",
          "It wakes them up.",
          "They run through walls for you.",
        ],
        {
          disaster: [morale(-8), tag("mocked")],
          triumph: [morale(12), tag("dressing-room-friend")],
        },
      ),
    ],
  ),
];
