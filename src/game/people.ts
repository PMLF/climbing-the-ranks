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
  "parent2",
  "sibling",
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
  parent2: "Parent",
  sibling: "Sibling",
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

/** A few ways each personality says each kind of thing. */
const VOICE: Record<Trait, Record<Intent, string[]>> = {
  ambitious: {
    praise: [
      "That's more like it.",
      "Good. Keep that level.",
      "Now we're talking.",
      "That's the player I want to see.",
    ],
    warn: [
      "Careful. Others want this too.",
      "Don't let it slip now.",
      "Somebody else will take that if you don't.",
      "You can't afford many of those.",
    ],
    demand: [
      "I want to see more from you.",
      "Show me you want this.",
      "Raise it a level.",
      "Don't settle for that.",
    ],
    comfort: [
      "Park it and go again.",
      "One bad day. Fix it.",
      "Forget it by tomorrow.",
      "Use it next time.",
    ],
  },
  loyal: {
    praise: [
      "Pleased for you.",
      "I knew you could.",
      "That's good to see.",
      "I'd have backed you either way.",
    ],
    warn: [
      "Think about the people backing you.",
      "Don't let anyone down on this.",
      "I'd have handled that differently.",
      "Remember who's in your corner.",
    ],
    demand: [
      "Be straight with me.",
      "Stick with us on this.",
      "I need to know you're in.",
      "Do it for the group.",
    ],
    comfort: [
      "I'm still with you.",
      "You're not on your own.",
      "We'll sort it between us.",
      "Nobody here has given up on you.",
    ],
  },
  volatile: {
    praise: [
      "Yes! Exactly that!",
      "Brilliant, honestly!",
      "Ha! Did you see that?",
      "That's the stuff!",
    ],
    warn: [
      "Don't push it with me.",
      "I'm not saying it again.",
      "What was that?",
      "You're testing my patience.",
    ],
    demand: [
      "Come on, wake up!",
      "Give me something!",
      "Do it like you mean it!",
      "No half measures!",
    ],
    comfort: [
      "Come here. It's done, forget it.",
      "I'm annoyed for you, not at you.",
      "Right. Deep breath, both of us.",
      "We'll get them back.",
    ],
  },
  calm: {
    praise: [
      "Nicely done.",
      "That was sensible.",
      "A good piece of work.",
      "Quietly, that was very good.",
    ],
    warn: [
      "Give that some thought.",
      "Slow down a little.",
      "That's worth learning from.",
      "Not your best choice.",
    ],
    demand: [
      "Take a second, then tell me.",
      "Let's do this properly.",
      "Keep it clear in your head.",
      "One thing at a time.",
    ],
    comfort: [
      "It'll settle.",
      "Nothing there we can't fix.",
      "Sleep on it.",
      "It matters less than it feels.",
    ],
  },
  cynical: {
    praise: [
      "Not bad at all.",
      "All right, I'll give you that.",
      "I didn't see that coming.",
      "Fine. That was good.",
    ],
    warn: [
      "I've seen this go wrong before.",
      "Watch who you listen to.",
      "That'll come back to bite you.",
      "I wouldn't be proud of that.",
    ],
    demand: ["Let's see it, then.", "Convince me.", "Words won't do it.", "Prove it on the grass."],
    comfort: [
      "It happens to everyone.",
      "Could have been worse.",
      "People forget fast.",
      "No one will remember by spring.",
    ],
  },
  generous: {
    praise: [
      "I'm so happy for you.",
      "You deserve that.",
      "That's lovely to hear.",
      "Tell me all about it.",
    ],
    warn: [
      "Look after yourself, yes?",
      "I'd go carefully there.",
      "I'm a bit worried about that one.",
      "Maybe think of the others too.",
    ],
    demand: [
      "Can you do something for me?",
      "Have a proper go at it.",
      "I'd love to see you try.",
      "Give it your honest best.",
    ],
    comfort: [
      "Want to talk about it?",
      "Whatever you need.",
      "Come round, I'll cook.",
      "You did what you could.",
    ],
  },
  vain: {
    praise: [
      "You're learning from the right people.",
      "Look at you.",
      "I taught you well.",
      "People will notice. I did.",
    ],
    warn: [
      "That reflects on me too.",
      "Don't make me look silly.",
      "I'd never have done that.",
      "Think how that looks.",
    ],
    demand: [
      "Don't waste my time on this.",
      "Make it look good.",
      "I expect something worth watching.",
      "Impress me.",
    ],
    comfort: [
      "I've had worse days, believe me.",
      "Chin up.",
      "Even I get it wrong. Rarely.",
      "Hold your head up. People are looking.",
    ],
  },
  anxious: {
    praise: [
      "Oh good. I was worried.",
      "That went well, didn't it?",
      "I can breathe again.",
      "I hardly dared look.",
    ],
    warn: [
      "I've got a bad feeling about this.",
      "Please be careful.",
      "Was that wise?",
      "That makes me nervous.",
    ],
    demand: [
      "Promise me you'll think first.",
      "Tell me you've got this.",
      "Please don't leave it to chance.",
      "Are you sure you're ready?",
    ],
    comfort: [
      "It'll be all right. I think.",
      "Try not to worry too much.",
      "We'll find a way, won't we?",
      "It's not the end. Is it?",
    ],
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
  gender?: "m" | "f";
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
  playerLastName: string;
}

/** Relatives, who share the player's family name. */
const FAMILY_ROLES: readonly Role[] = ["parent", "parent2", "sibling"];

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
    parent2: [38, 55],
    sibling: [10, 24],
    buddy: [17, 19],
  };
  const [minAge, maxAge] = ages[role];
  const twistOptions = TWISTS[role];
  const twist = twistOptions
    ? createRng(hashSeed(context.saveSeed, "twist", key)).weighted(
        twistOptions.map((option) => ({ item: option.id, weight: option.weight })),
      )
    : undefined;
  const drawn = MEN_ROLES.includes(role) || rng.chance(0.5);
  // The two parents are always one mum and one dad.
  const motherFirst = createRng(hashSeed(context.saveSeed, "parents")).chance(0.5);
  const man = role === "parent" ? !motherFirst : role === "parent2" ? motherFirst : drawn;
  const given = nameFor(nationality, rng, man);
  const name = FAMILY_ROLES.includes(role)
    ? `${given.split(" ")[0]} ${context.playerLastName}`
    : given;
  return {
    key,
    role,
    name,
    gender: man ? "m" : "f",
    age: rng.int(minAge, maxAge),
    nationality,
    traitMain,
    traitSecond,
    clubId: isClubRole ? context.clubId : undefined,
    status: "active",
    twist,
  };
}
