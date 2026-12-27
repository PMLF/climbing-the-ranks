import { CHATTER, STAGE_LINES, type Mood, type Stage } from "./chatterLines";
import { bondBetween } from "./characters";
import type { Tier } from "./dice";
import { voiceOf, type Person, type Role } from "./people";
import type { Rng } from "./rng";

/** What the player says when choosing an option, by "event/option". */
export const PLAYER_LINES: Record<string, string> = {
  "coach-extra-session/work": "Whatever you need, boss.",
  "coach-extra-session/weakness": "Can we work on what I am worst at?",
  "coach-extra-session/trial": "Give me a first-team session. I am ready.",
  "captain-kit-bags/carry": "Sure.",
  "captain-kit-bags/joke": "Do I get a tip for this?",
  "captain-kit-bags/refuse": "Carry your own.",
  "rival-wind-up/ignore": "(You walk past without a word.)",
  "rival-wind-up/answer": "Relax. There is room on the bench for both of us.",
  "rival-wind-up/duel": "One on one. Right now.",
  "journalist-interview/cliche": "I am just taking it one game at a time.",
  "journalist-interview/honest": "Playing every week, and still learning.",
  "journalist-interview/bold": "Best in the world. Write that down.",
  "journalist-callback/double": "I meant every word.",
  "journalist-callback/humble": "I have everything still to prove.",
  "journalist-callback/decline": "I would rather let my football talk.",
  "agent-window/stay": "I am staying. I am not done here.",
  "agent-window/negotiate": "If I stay, I want it on paper.",
  "agent-window/move": "Get me a bigger club.",
  "agent-suspicion/check": "(You say it is nothing, and start digging.)",
  "agent-suspicion/ask": "Where is my money?",
  "agent-suspicion/fire": "You are done. Do not call me again.",
  "parent-call/fine": "All good, honestly.",
  "parent-call/open": "It has been harder than I thought.",
  "parent-call/promise": "I am going to make it. I promise.",
  "friend-night-out/stay": "Not this one. Next time.",
  "friend-night-out/hour": "One hour. Then I am gone.",
  "friend-night-out/all": "Why not. You only live once.",
  "viral-clip/silent": "(You close the app.)",
  "viral-clip/thanks": "Thanks, everyone. The work goes on.",
  "viral-clip/clap-back": "(You reply to the loudest critic.)",
  "knock-in-training/physio": "It is my ankle. I want the physio to look.",
  "knock-in-training/play-on": "Tape it. I am fine.",
  "knock-in-training/hide": "Nothing. Just a knock.",
  "benched-talk/accept": "Understood. I will keep working.",
  "benched-talk/ask": "What do I need to do?",
  "benched-talk/demand": "Why am I not playing?",
};

/** Whether the player has heard these words before, and not too long ago. */
type Heard = (text: string) => boolean;
const never: Heard = () => false;

/** What happened was nothing special: most of the time nobody says anything about it. */
const REMARKS = 0.4;

/**
 * The main person's reaction to how a choice went, in their own voice. Nothing, when it is not
 * worth a word or they have said all they had to say.
 */
export function reaction(
  person: Person,
  tier: Tier,
  feeling: number,
  rng: Rng,
  heard: Heard = never,
): string | null {
  if ((tier === "success" || tier === "setback") && !rng.chance(REMARKS)) return null;
  const good = tier === "triumph" || tier === "success";
  const intent = good ? "praise" : tier === "disaster" && feeling >= 15 ? "comfort" : "warn";
  const fresh = voiceOf(person, intent).filter((line) => !heard(line));
  return fresh.length > 0 ? rng.pick(fresh) : null;
}

const HALF_TIME = {
  ahead: [
    "Nil–nil. As far as I am concerned it is nil–nil. Out you go.",
    "Good. They will come at us now. Let them.",
    "Do not sit back. If you sit back, I will come and sit with you.",
    "I have nothing to say, so I am going to say it quietly. More of that.",
    "Drink something. And somebody tell the keeper that he can stop shouting.",
    "That was a very good half. There is another one.",
    "They are arguing next door. Can you hear it? Keep it like that.",
    "Whoever is thinking about tonight, think about the next corner.",
    "The next goal is the one that matters. Get it.",
    "I like it. I do not trust it, but I like it.",
  ],
  level: [
    "They are no better than we are. They are no worse either. Somebody has to run more.",
    "We are playing it as if it were hot. Keep it. It is only a ball.",
    "Ten yards further up, all of you. That is all I have.",
    "It is there. You can all feel that it is there.",
    "Who wants it more? I am asking. I have not seen it yet.",
    "Stop hitting it long. The grass is free.",
    "Their left side is tired. I am not going to say it twice.",
    "One goal. It does not have to be pretty.",
    "Boots off, shake them out, boots on. New match.",
    "I have drawn something on the board. Forget it. Just play.",
  ],
  behind: [
    "Look at me. It is forty-five minutes. That is a very long time.",
    "I am not angry. That is what should worry you.",
    "Win the first ball. Then the second one. Then we talk about goals.",
    "Those people out there have paid. Some of them have come by bus.",
    "Somebody say something. It does not always have to be me.",
    "We are not losing to them. We are losing to ourselves.",
    "Heads up. I want to see faces, not hair.",
    "One goal, and they will start to think. I have seen how they think.",
    "I had a speech. It was for another half than this one.",
    "Go out early. Let them find you standing there.",
  ],
} as const;

/** What is said in the dressing room, by how the match stands: goals ahead, or behind. */
export function halfTime(margin: number, rng: Rng, heard: Heard = never): string {
  const lines = HALF_TIME[margin > 0 ? "ahead" : margin < 0 ? "behind" : "level"];
  const fresh = lines.filter((line) => !heard(line));
  return rng.pick(fresh.length > 0 ? fresh : lines);
}

const MEMORIES: { tag: string; role: Role; line: string }[] = [
  {
    tag: "bold-claim",
    role: "captain",
    line: "So. Best in the world, is it? Start with best in training.",
  },
  { tag: "bold-claim", role: "buddy", line: "I printed the headline. It is on my wall." },
  { tag: "mocked", role: "friend", line: "People forget these things. Give it a week." },
  {
    tag: "photo-scandal",
    role: "parent",
    line: "Your aunt sent me a photo. We will talk about it.",
  },
  {
    tag: "photo-scandal",
    role: "coach",
    line: "I have seen the photo. I do not want a second one.",
  },
  { tag: "known-face", role: "agent", line: "People know your face now. That is worth money." },
  { tag: "coach-backer", role: "rival", line: "Teacher's favourite now, are we?" },
  {
    tag: "coach-doubts",
    role: "friend",
    line: "The boss asked about you. Not in a good way. Watch yourself.",
  },
];

/** Where someone from a past dressing room is now, as seen from the player's club. */
export interface Past {
  /** They are still at the club where they met. */
  stayed: boolean;
  /** The player is. */
  behind: boolean;
  retired: boolean;
}

/** What people from past clubs say when they get in touch, whoever it was that left. */
const FROM_THE_PAST = [
  "I still have your charger. I am never giving it back.",
  "Do you still hate the cold? It is minus four here. I thought of you.",
  "Ring me when the season is over. There is a story I cannot write down.",
  "My son has your shirt. The old one. He will not let me wash it.",
  "Do you remember the first week? You were so quiet.",
  "Heard good things. Do not let it change you.",
  "I found a photo of the whole squad. Half of us have no hair now.",
  "I am in your town on Tuesday. One coffee. You pay.",
  "I saw you warming up on television. You still tie the left one twice.",
  "We were not that good, were we? But I have never laughed so much.",
];

/** The player left, and they did not. */
const STAYED = [
  "Somebody sat in your old place on the bus today. It looked wrong.",
  "They have painted the gate at the training ground green. You would hate it.",
  "The place is not the same. Come and see us.",
  "They still tell the story about you and the fire alarm. It gets longer every year.",
  "We have your picture in the corridor. It hangs a little crooked. Nobody dares.",
  "Your record on the hill has gone. I thought that you would rather hear it from me.",
  "Somebody at the club still gets your mail. It is mostly pizza.",
  "The cook has retired. She asked for you to be told.",
];

/** They left, and the player did not. */
const LEFT_YOU = [
  "Is my place in the car park still empty? Do not tell me who has got it.",
  "I drove to your training ground this morning. By mistake. I sat there for a minute.",
  "Nobody here knows how to lose at cards. Say hello to everybody.",
  "Does the third shower still scream? I miss it a little.",
  "Water the plant on the windowsill. It was mine. I never told anybody.",
];

/** They play or work for somebody else now. */
const MOVED = [
  "They asked me about you here. I only told them the good things. Most of them.",
  "Saw your result. Still cannot believe we are not in the same dressing room.",
  "If we play each other this year, I am not going to be nice.",
  "I told my new team about the bus and the goat. They do not believe me. Please write to them.",
];

const STOPPED = [
  "I coach the under-eights now. One of them runs like you. I have told his parents to be brave.",
  "I opened the bakery. The one I always talked about. Nobody thought that I would, me included.",
];

/** Something not heard lately, or null when it has all been said. */
export function pastLine(rng: Rng, past: Past, heard: Heard = never): string | null {
  const where = past.retired ? STOPPED : past.stayed ? STAYED : MOVED;
  const lines = [...FROM_THE_PAST, ...where, ...(past.behind ? LEFT_YOU : [])];
  const fresh = lines.filter((line) => !heard(line));
  return fresh.length > 0 ? rng.pick(fresh) : null;
}

export interface Chatter {
  person: Person;
  text: string;
}

/**
 * Something someone says between weeks, picked from what has just happened, what they
 * remember and how they get on with others. Only `speakers` may say it. Returns null when nobody has anything to say.
 */
export function chatter(
  people: Person[],
  moods: Mood[],
  tags: string[],
  rng: Rng,
  {
    stage,
    heard = never,
    speakers = people,
    peopleSeed = 0,
  }: { stage?: Stage; heard?: Heard; speakers?: Person[]; peopleSeed?: number } = {},
): Chatter | null {
  if (speakers.length === 0) return null;
  const memories = MEMORIES.filter((memory) => tags.includes(memory.tag)).flatMap((memory) =>
    speakers
      .filter((person) => person.role === memory.role)
      .map((person) => ({ person, text: memory.line }))
      .filter((memory) => !heard(memory.text)),
  );
  if (memories.length > 0 && rng.chance(0.25)) return rng.pick(memories);

  for (const person of rng.shuffle(speakers)) {
    const rivalry = people.find((other) => bondBetween(person, other, peopleSeed) === "tension");
    if (rivalry && rng.chance(0.12)) {
      const text = `Between you and me: ${rivalry.name} and I are not talking. Stay out of it if you can.`;
      if (!heard(text)) return { person, text };
    }
    for (const mood of [...moods, "quiet" as const]) {
      const lines = CHATTER[person.role][mood]?.filter((line) => !heard(line)) ?? [];
      const staged = stage && mood === "quiet" ? (STAGE_LINES[stage][person.role] ?? []) : [];
      const options = [...lines, ...staged.filter((line) => !heard(line))];
      if (options.length > 0) return { person, text: rng.pick(options) };
    }
  }
  return null;
}
