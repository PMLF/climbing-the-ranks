import { createRng, hashSeed, type Rng } from "./rng";

/** The kinds of people the player can meet in this version. */
export const ROLES = [
  "coach",
  "captain",
  "rival",
  "friend",
  "journalist",
  "agent",
  "parent",
  "buddy",
] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  coach: "Coach",
  captain: "Captain",
  rival: "Rival for your shirt",
  friend: "Teammate and friend",
  journalist: "Journalist",
  agent: "Agent",
  parent: "Parent",
  buddy: "Friend from home",
};

/** Roles whose people belong to a club, so they are the same in every save. */
const CLUB_ROLES: readonly Role[] = ["coach", "captain", "rival", "friend", "journalist"];

export const TRAITS = [
  "ambitious",
  "loyal",
  "volatile",
  "calm",
  "cynical",
  "generous",
  "vain",
  "anxious",
] as const;
export type Trait = (typeof TRAITS)[number];

export const TRAIT_STRENGTHS: Record<Trait, string> = {
  ambitious: "Driven",
  loyal: "Loyal",
  volatile: "Passionate",
  calm: "Level-headed",
  cynical: "Sharp-eyed",
  generous: "Generous",
  vain: "Confident",
  anxious: "Careful",
};

export const TRAIT_FLAWS: Record<Trait, string> = {
  ambitious: "Ruthless",
  loyal: "Stubborn",
  volatile: "Short-tempered",
  calm: "Detached",
  cynical: "Distrusting",
  generous: "Naive",
  vain: "Self-absorbed",
  anxious: "Indecisive",
};

export type Intent = "praise" | "warn" | "demand" | "comfort";

/** Two ways each personality says each kind of thing. */
const VOICE: Record<Trait, Record<Intent, [string, string]>> = {
  ambitious: {
    praise: ["That is the standard I expect from now on.", "Good. Now do it again, and better."],
    warn: ["Stand still and someone hungrier takes your place.", "I did not come here to lose."],
    demand: ["I need more from you.", "Prove you belong at the next level."],
    comfort: ["Use it. Let it drive you.", "Bad days build champions."],
  },
  loyal: {
    praise: ["I knew you had it in you.", "That makes me proud."],
    warn: [
      "We look after our own, but do not take that for granted.",
      "Remember who stood by you.",
    ],
    demand: ["Stick with us and we will stick with you.", "I am asking you to trust the group."],
    comfort: ["We are with you, whatever happens.", "You are not alone in this."],
  },
  volatile: {
    praise: ["Yes! That is exactly it!", "Brilliant! Don't you dare stop now."],
    warn: ["Do that again and we are done!", "I will not say this twice."],
    demand: ["Give me everything, right now!", "Get your head in the game!"],
    comfort: ["Forget it, we go again. Come here.", "It hurts, I know. It hurts me too."],
  },
  calm: {
    praise: ["Well done. Steady, as always.", "That was sensible and effective."],
    warn: [
      "Think carefully about what comes next.",
      "There is no rush, but there are consequences.",
    ],
    demand: ["Take your time, then do it properly.", "Keep to the plan."],
    comfort: ["It will pass. These things always do.", "Breathe. We will sort it out."],
  },
  cynical: {
    praise: ["Not bad. Do not let it go to your head.", "Fine. Everyone has a good day."],
    warn: ["Plenty of kids like you end up in the stands.", "Do not believe everything you hear."],
    demand: ["Show me, do not tell me.", "Words are cheap in this game."],
    comfort: ["Welcome to football.", "It is never as good or as bad as people say."],
  },
  generous: {
    praise: ["Wonderful, I am so pleased for you!", "You deserve every bit of this."],
    warn: ["I only say it because I care.", "Please be careful who you trust."],
    demand: ["Could you help the team out here?", "I would love to see you try."],
    comfort: ["Come, sit, talk to me.", "Whatever you need, just ask."],
  },
  vain: {
    praise: ["Naturally. You learned from the best.", "People will say I found you."],
    warn: ["Remember, you are representing me too.", "Do not embarrass us."],
    demand: ["Make me look good.", "I did not build this to see it wasted."],
    comfort: ["Even the best have off days. I certainly did.", "Chin up. Image matters."],
  },
  anxious: {
    praise: ["Oh, thank goodness, that went well.", "That was good. I think. Was it good?"],
    warn: ["I am worried this could go wrong.", "Please, let us not take risks."],
    demand: ["Could you maybe be a bit more careful?", "I need you to be sure about this."],
    comfort: ["It is going to be fine. Probably.", "Do not worry. Well, worry a little."],
  },
};

export interface Person {
  key: string;
  role: Role;
  name: string;
  age: number;
  nationality: string;
  /** Main personality, which sets how they talk. */
  traitMain: Trait;
  /** Secondary personality. */
  traitSecond: Trait;
  clubId?: string;
  status: "active" | "moved" | "retired";
  /** Hidden twist drawn for this save. It only comes out through events. */
  twist?: string;
}

/** What a person says. The same person always speaks in the same voice. */
export function say(person: Person, intent: Intent, rng: Rng): string {
  return rng.pick(VOICE[person.traitMain][intent]);
}

const TWISTS: Partial<Record<Role, { id: string; weight: number }[]>> = {
  agent: [
    { id: "skims", weight: 35 },
    { id: "genuine", weight: 65 },
  ],
  coach: [
    { id: "backs-youth", weight: 35 },
    { id: "plain", weight: 50 },
    { id: "under-pressure", weight: 15 },
  ],
  rival: [
    { id: "hiding-injury", weight: 30 },
    { id: "plain", weight: 70 },
  ],
};

interface NamePool {
  first: string[];
  last: string[];
}

const NAME_POOLS: Record<string, NamePool> = {
  portuguese: {
    first: [
      "João",
      "Rui",
      "Tiago",
      "Miguel",
      "Diogo",
      "Nuno",
      "André",
      "Pedro",
      "Bruno",
      "Ricardo",
      "Marta",
      "Inês",
      "Sofia",
      "Catarina",
    ],
    last: [
      "Silva",
      "Costa",
      "Ferreira",
      "Almeida",
      "Rocha",
      "Pinto",
      "Carvalho",
      "Teixeira",
      "Nogueira",
      "Matos",
      "Cardoso",
      "Tavares",
      "Moreira",
      "Barros",
    ],
  },
  english: {
    first: [
      "Jack",
      "Harry",
      "Tom",
      "Callum",
      "Ryan",
      "Liam",
      "Connor",
      "Ben",
      "Luke",
      "Daniel",
      "Emma",
      "Hannah",
      "Sarah",
      "Kate",
    ],
    last: [
      "Walker",
      "Hughes",
      "Bennett",
      "Clarke",
      "Turner",
      "Foster",
      "Hayes",
      "Morgan",
      "Dawson",
      "Fletcher",
      "Barnes",
      "Holmes",
      "Reid",
      "Knight",
    ],
  },
  spanish: {
    first: [
      "Carlos",
      "Javier",
      "Álvaro",
      "Sergio",
      "Pablo",
      "Iván",
      "Hugo",
      "Adrián",
      "Diego",
      "Raúl",
      "Lucía",
      "Carmen",
      "Elena",
      "Marta",
    ],
    last: [
      "García",
      "Fernández",
      "Ruiz",
      "Navarro",
      "Molina",
      "Ortega",
      "Delgado",
      "Castro",
      "Vidal",
      "Ramos",
      "Herrera",
      "Iglesias",
      "Santos",
      "Medina",
    ],
  },
  italian: {
    first: [
      "Marco",
      "Luca",
      "Matteo",
      "Andrea",
      "Davide",
      "Simone",
      "Federico",
      "Alessio",
      "Paolo",
      "Stefano",
      "Giulia",
      "Chiara",
      "Elena",
      "Sara",
    ],
    last: [
      "Rossi",
      "Conti",
      "Greco",
      "Bruno",
      "Gallo",
      "Ferri",
      "Moretti",
      "Barbieri",
      "Lombardi",
      "Fontana",
      "Serra",
      "Riva",
      "Costa",
      "Villa",
    ],
  },
  french: {
    first: [
      "Julien",
      "Antoine",
      "Lucas",
      "Maxime",
      "Hugo",
      "Théo",
      "Nicolas",
      "Romain",
      "Baptiste",
      "Étienne",
      "Camille",
      "Léa",
      "Manon",
      "Claire",
    ],
    last: [
      "Martin",
      "Bernard",
      "Dubois",
      "Moreau",
      "Laurent",
      "Lefebvre",
      "Roux",
      "Fournier",
      "Girard",
      "Bonnet",
      "Mercier",
      "Faure",
      "Blanc",
      "Lambert",
    ],
  },
  german: {
    first: [
      "Jonas",
      "Lukas",
      "Felix",
      "Leon",
      "Niklas",
      "Moritz",
      "Tobias",
      "Jan",
      "Florian",
      "Matthias",
      "Anna",
      "Lena",
      "Julia",
      "Laura",
    ],
    last: [
      "Müller",
      "Schmidt",
      "Becker",
      "Hoffmann",
      "Koch",
      "Richter",
      "Wolf",
      "Neumann",
      "Braun",
      "Krüger",
      "Lehmann",
      "Vogel",
      "Keller",
      "Huber",
    ],
  },
  world: {
    first: [
      "Kwame",
      "Amadou",
      "Yusuf",
      "Kenji",
      "Min-jun",
      "Mateo",
      "Santiago",
      "Omar",
      "Tariq",
      "Sipho",
      "Daniel",
      "Ahmed",
      "Ivan",
      "Luka",
    ],
    last: [
      "Mensah",
      "Diallo",
      "Okafor",
      "Tanaka",
      "Park",
      "Silva",
      "Rojas",
      "Haddad",
      "Nasser",
      "Dlamini",
      "Petrovic",
      "Novak",
      "Kovac",
      "Santos",
    ],
  },
};

/** Which name pool each nationality uses. Anything not listed uses the world pool. */
const POOL_FOR: Record<string, string> = {
  Portugal: "portuguese",
  Brazil: "portuguese",
  Angola: "portuguese",
  "Cape Verde": "portuguese",
  Mozambique: "portuguese",
  England: "english",
  Scotland: "english",
  Wales: "english",
  Ireland: "english",
  "United States": "english",
  Australia: "english",
  Canada: "english",
  Spain: "spanish",
  Argentina: "spanish",
  Mexico: "spanish",
  Colombia: "spanish",
  Chile: "spanish",
  Uruguay: "spanish",
  Italy: "italian",
  France: "french",
  Belgium: "french",
  Senegal: "french",
  Germany: "german",
  Austria: "german",
  Switzerland: "german",
};

/** Every nationality that can be chosen. */
export const NATIONALITIES: readonly string[] = [
  ...Object.keys(POOL_FOR),
  "Netherlands",
  "Croatia",
  "Serbia",
  "Poland",
  "Denmark",
  "Sweden",
  "Norway",
  "Turkey",
  "Greece",
  "Nigeria",
  "Ghana",
  "Morocco",
  "Egypt",
  "Japan",
  "South Korea",
  "South Africa",
].sort((a, b) => a.localeCompare(b));

/** The first ten first names of each pool are men's names and the rest women's. */
const MEN_IN_POOL = 10;

export function nameFor(nationality: string, rng: Rng, men: boolean): string {
  const pool = NAME_POOLS[POOL_FOR[nationality] ?? "world"] as NamePool;
  const first = men ? pool.first.slice(0, MEN_IN_POOL) : pool.first.slice(MEN_IN_POOL);
  return `${rng.pick(first)} ${rng.pick(pool.last)}`;
}

/** Roles that are always men in this version (the setting is men's football). */
const MEN_ROLES: readonly Role[] = ["coach", "captain", "rival", "friend", "agent"];

/** Everyone's country: club people share the club's country, others the player's. */
export interface PersonContext {
  worldSeed: number;
  saveSeed: number;
  clubId: string;
  clubCountryName: string;
  playerNationality: string;
}

/** The person-key for a role at a club, or for the save's own circle. */
export function personKey(role: Role, clubId: string): string {
  return CLUB_ROLES.includes(role) ? `club:${clubId}:${role}` : `save:${role}`;
}

/**
 * Creates someone the first time the player meets them. Club people are made from the
 * fixed world seed, so a club's coach is the same in every save; the agent and family
 * come from the save's own seed. Hidden twists always come from the save seed.
 */
export function createPerson(role: Role, context: PersonContext): Person {
  const isClubRole = CLUB_ROLES.includes(role);
  const key = personKey(role, context.clubId);
  const rng = createRng(
    isClubRole ? hashSeed(context.worldSeed, key) : hashSeed(context.saveSeed, key),
  );
  const nationality = isClubRole ? context.clubCountryName : context.playerNationality;
  const traitMain = rng.pick(TRAITS);
  let traitSecond = rng.pick(TRAITS);
  while (traitSecond === traitMain) traitSecond = rng.pick(TRAITS);
  const ages: Record<Role, [number, number]> = {
    coach: [38, 62],
    captain: [27, 35],
    rival: [18, 26],
    friend: [17, 22],
    journalist: [28, 55],
    agent: [35, 58],
    parent: [38, 52],
    buddy: [17, 19],
  };
  const [minAge, maxAge] = ages[role];
  const twistOptions = TWISTS[role];
  const twist = twistOptions
    ? createRng(hashSeed(context.saveSeed, "twist", key)).weighted(
        twistOptions.map((option) => ({ item: option.id, weight: option.weight })),
      )
    : undefined;
  return {
    key,
    role,
    name: nameFor(nationality, rng, MEN_ROLES.includes(role) || rng.chance(0.5)),
    age: rng.int(minAge, maxAge),
    nationality,
    traitMain,
    traitSecond,
    clubId: isClubRole ? context.clubId : undefined,
    status: "active",
    twist,
  };
}
