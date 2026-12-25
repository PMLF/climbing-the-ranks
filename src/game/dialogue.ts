import { bondBetween, describePerson } from "./characters";
import type { Tier } from "./dice";
import { say, type Person, type Role } from "./people";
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

/** The main person's reaction to how a choice went, in their own voice. */
export function reaction(person: Person, tier: Tier, feeling: number, rng: Rng): string {
  if (tier === "triumph" || tier === "success") return say(person, "praise", rng);
  if (tier === "disaster" && feeling >= 15) return say(person, "comfort", rng);
  return say(person, "warn", rng);
}

export type Mood =
  "won" | "lost" | "drew" | "scored" | "benched" | "injured" | "tired" | "window" | "quiet";

const CHATTER: Record<Role, Partial<Record<Mood, string[]>>> = {
  coach: {
    won: [
      "Good result. Monday we start again from zero.",
      "I liked what I saw. Do not tell anyone.",
    ],
    lost: [
      "We watch it back at nine. All of it.",
      "Nobody leaves this club feeling sorry for himself.",
    ],
    scored: ["A goal is nice. Your pressing was better."],
    benched: [
      "You were close. Closer than you think.",
      "I pick the team on what I see on Tuesdays.",
    ],
    injured: ["Do not rush back. I need you in May, not on Saturday."],
    tired: ["You look heavy. Sleep is training too."],
    quiet: [
      "How are you settling in? Be honest.",
      "Stay behind on Thursday if you want. Door is open.",
    ],
  },
  captain: {
    won: ["Songs on the bus. You are doing the first one.", "That is how we do it here."],
    lost: ["Heads up. We lose together, we fix it together."],
    scored: ["Kid scored. Drinks are on you, that is the rule."],
    benched: ["I sat there for a year once. It passes if you make it pass."],
    injured: ["Come in anyway. Being around the lads helps."],
    drew: ["A point is a point. It will feel better in a week."],
    quiet: [
      "You eating with us or hiding in your car again?",
      "Anyone giving you trouble, you come to me.",
    ],
  },
  rival: {
    won: ["Enjoy it. Next week the shirt is mine."],
    lost: ["Bad night to be you. Or me. Both of us."],
    scored: ["Nice finish. Do it twice and I might worry."],
    benched: ["Warm bench? I kept it for you."],
    injured: ["I am not glad you are hurt. Not completely."],
    quiet: ["You stayed late again. Trying to make me look bad?", "Funny thing, I used to be you."],
  },
  friend: {
    won: ["Did you see my pass? Nobody saw my pass."],
    lost: ["I have snacks and a terrible film. Come round."],
    scored: ["I am telling everyone I taught you that."],
    benched: ["Sat next to me, at least. Best seat in the house."],
    tired: ["You look like a ghost. Go home."],
    injured: ["I will bring your boots home. And your dignity."],
    quiet: ["Question: does cereal count as dinner?", "My mum says you are too thin. Come Sunday."],
  },
  journalist: {
    won: ["Good night for the club. Any words for the readers?"],
    lost: ["Tough one. I will be kind. Mostly."],
    scored: ["Your name is in my first paragraph tomorrow."],
    window: ["I hear things about you. Anything you want to deny?"],
    quiet: ["Slow news week. Do something interesting."],
  },
  agent: {
    scored: ["My phone moved today. Keep it moving."],
    benched: ["Say the word and I find you minutes somewhere else."],
    injured: ["Get fit. Injured players are hard to sell."],
    window: ["Window is open. I am listening to offers on your behalf."],
    quiet: [
      "Do not sign anything you have not shown me.",
      "A boot company asked about you. Small one. It is a start.",
    ],
  },
  parent: {
    won: ["I screamed so loud the neighbours knocked."],
    lost: ["You are still my favourite player, you know."],
    scored: ["I have watched it forty times. Forty-one."],
    benched: ["They will see it. Be patient, love."],
    injured: ["Ice it. And call me properly, not a message."],
    tired: ["You sound exhausted. Are you sleeping?"],
    quiet: ["The house is very quiet without your boots in the hall."],
  },
  parent2: {
    won: ["I did not cry. I had something in my eye."],
    lost: ["There is always next week. Eat something."],
    scored: ["I told the whole street. Some of them even asked."],
    benched: ["Want me to speak to the manager? I am joking. Mostly."],
    quiet: ["Your mail is piling up here.", "Do you need money? Do not be proud."],
  },
  sibling: {
    won: ["Fine, that was decent. Do not get used to me saying it."],
    lost: ["I could have done better in my socks."],
    scored: ["I am charging my friends for your autograph."],
    injured: ["Does this mean you are coming home? I have your room now."],
    quiet: [
      "I broke your old trophy. Hypothetically.",
      "Can you get me two tickets? Make it three.",
    ],
  },
  partner: {
    won: ["You won? Good. You are cooking, then."],
    lost: ["Come home. No football talk tonight."],
    scored: ["My mum rang to tell me. She does not even like football."],
    benched: ["Their loss. I would put you in."],
    injured: ["Sit down. No, properly. I will get the ice."],
    tired: ["You fell asleep mid-sentence yesterday."],
    quiet: [
      "When is your day off? I want you for all of it.",
      "I told you about my day. Twice. Were you listening?",
    ],
  },
  buddy: {
    won: ["Whole pub cheered. All three of us."],
    lost: ["Rubbish ref. I did not see it, but rubbish ref."],
    scored: ["That was the school-yard move! I saw it!"],
    benched: ["Bench? Tell your coach I will have words."],
    quiet: [
      "Remember me when you are famous. Actually, remember me now.",
      "I am coming up one weekend. Hide the good food.",
    ],
  },
  // They speak to the player in their own scenes, not between weeks.
  selector: {},
  skipper: {},
};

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

/** What people from past clubs say when they get in touch. */
const FROM_THE_PAST = [
  "Saw your result. Still cannot believe we are not in the same dressing room.",
  "Do you remember the first week? You were so quiet.",
  "Heard good things. Do not let it change you.",
  "If our paths cross on the pitch, do not expect mercy.",
  "The place is not the same. Come and see us.",
];

export function pastLine(rng: Rng): string {
  return rng.pick(FROM_THE_PAST);
}

export interface Chatter {
  person: Person;
  text: string;
}

/**
 * Something someone says between weeks, picked from what has just happened, what they
 * remember and how they get on with others. Returns null when nobody has anything to say.
 */
export function chatter(people: Person[], moods: Mood[], tags: string[], rng: Rng): Chatter | null {
  if (people.length === 0) return null;
  const memories = MEMORIES.filter((memory) => tags.includes(memory.tag)).flatMap((memory) =>
    people
      .filter((person) => person.role === memory.role)
      .map((person) => ({ person, text: memory.line })),
  );
  if (memories.length > 0 && rng.chance(0.25)) return rng.pick(memories);

  for (const person of rng.shuffle(people)) {
    const rivalry = people.find((other) => bondBetween(person, other) === "tension");
    if (rivalry && rng.chance(0.12)) {
      return {
        person,
        text: `Between you and me, ${rivalry.name}, ${describePerson(rivalry, person.clubId ?? "")}, and I are not really talking. Stay out of it if you can.`,
      };
    }
    for (const mood of [...moods, "quiet" as const]) {
      const lines = CHATTER[person.role][mood];
      if (lines) return { person, text: rng.pick(lines) };
    }
  }
  return null;
}
