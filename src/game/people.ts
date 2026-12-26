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
  "partner",
  "selector",
  "skipper",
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
  partner: "Partner",
  buddy: "Friend from home",
  selector: "National team manager",
  skipper: "National team captain",
};

/** People the player only meets when called up by their country. */
export const NATIONAL_ROLES: readonly Role[] = ["selector", "skipper"];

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
      "That is one step. There are more.",
      "Do that when it counts, and nobody stops you.",
      "Write that down. We will need it again.",
      "Good. Now do not stand and look at it.",
      "I said that you had it in you. I said it to important people.",
      "That is how the big ones do it.",
    ],
    warn: [
      "Careful. Others want this too.",
      "Don't let it slip now.",
      "Somebody else will take that if you don't.",
      "You can't afford many of those.",
      "You are better than that, which is what annoys me.",
      "That sets you back a week. You do not have many weeks.",
      "The ones above you did not do that today.",
      "I would not put that on a poster.",
      "If you want small things, that is how to get them.",
      "Do that at a bigger club and you are gone.",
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
      "I told everyone you would.",
      "That is the one I know.",
      "I will not say that I was proud. I was, though.",
      "Good. Now come and eat something.",
      "You can count on me to go on about that for weeks.",
      "I was on your side before you started. It is nice to be right.",
    ],
    warn: [
      "Think about the people backing you.",
      "Don't let anyone down on this.",
      "I'd have handled that differently.",
      "Remember who's in your corner.",
      "I am still here. But that was not good.",
      "You did not have to do that on your own.",
      "I will defend you outside. In here I am telling you: no.",
      "That is not like you.",
      "Say sorry to somebody. You know who.",
      "We do not do that to each other.",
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
      "I have woken the neighbours!",
      "Again! Do it again!",
      "I could kiss you. I will not. But I could.",
      "You absolute madman.",
      "I have to sit down.",
      "Who taught you that? Never mind. More!",
    ],
    warn: [
      "Don't push it with me.",
      "I'm not saying it again.",
      "What was that?",
      "You're testing my patience.",
      "I need to go for a walk.",
      "I am counting to ten. I am at three.",
      "No. No, no, no.",
      "Say something! No, do not say anything.",
      "I have thrown a shoe. I want you to know that.",
      "Are you doing this to me on purpose?",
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
      "There. No fuss.",
      "That was the right size.",
      "I would not change much.",
      "You took your time. It helped.",
      "Good. Sleep on it, and do it again.",
      "I had no doubts. A few, perhaps.",
    ],
    warn: [
      "Give that some thought.",
      "Slow down a little.",
      "That's worth learning from.",
      "Not your best choice.",
      "We can talk about that tomorrow.",
      "It is not the end of the world. It is not the start of one either.",
      "You were in a hurry. I do not know why.",
      "Next time, one breath first.",
      "Hm.",
      "I would have waited.",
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
      "I had money on the other thing.",
      "Do not get used to it.",
      "Somebody is going to be annoyed about that. Good.",
      "Well. Even a broken clock.",
      "I will deny that I said this: well done.",
      "I have seen worse. I have mostly seen worse.",
    ],
    warn: [
      "I've seen this go wrong before.",
      "Watch who you listen to.",
      "That'll come back to bite you.",
      "I wouldn't be proud of that.",
      "I could have told you. I did, in fact.",
      "And there it is.",
      "Lovely. Just what we needed.",
      "I give it a week before somebody brings that up.",
      "You will laugh about that one day. I am laughing now.",
      "I had hoped to be wrong for once.",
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
      "I have told everybody. I hope that is all right.",
      "Enjoy it. Properly, for a whole evening.",
      "You looked happy. That is the part I liked.",
      "This one is on me.",
      "I am going to ring somebody and tell them.",
      "You should see your face.",
    ],
    warn: [
      "Look after yourself, yes?",
      "I'd go carefully there.",
      "I'm a bit worried about that one.",
      "Maybe think of the others too.",
      "Come round later. We will not talk about it.",
      "Do not be too hard on yourself. A little is enough.",
      "I am sure that you meant well.",
      "Somebody got the worst of that, and I do not think it was you.",
      "Shall I say something to them for you?",
      "Eat something. Then think about it.",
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
      "I would have done it the same way, only a bit nicer.",
      "They will ask me about you now.",
      "I said that first, you know. Before the others.",
      "That suited you. It would suit me as well.",
      "I shall mention that at dinner.",
      "Good. Stand a little to the left when they take the photo.",
    ],
    warn: [
      "That reflects on me too.",
      "Don't make me look silly.",
      "I'd never have done that.",
      "Think how that looks.",
      "Please do not tell anybody that you know me. Not today.",
      "I was looking the other way, luckily.",
      "People saw that. People I know.",
      "It was not elegant.",
      "I have a name to think of as well.",
      "I would not have worn that face either.",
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
      "I had my hands over my eyes. Somebody told me.",
      "It is going well. That worries me a little.",
      "I counted. You only frightened me twice.",
      "Good. Good. Can we stop there for today?",
      "I have not sat down since noon. Now I can.",
      "I had a whole speech ready, in case. I do not need it.",
    ],
    warn: [
      "I've got a bad feeling about this.",
      "Please be careful.",
      "Was that wise?",
      "That makes me nervous.",
      "I knew it. I did not want to know it.",
      "I am not saying anything. I am only breathing.",
      "What if they remember it?",
      "I slept badly, and now I know why.",
      "Is it as bad as it looks? Do not answer.",
      "I have written down what could happen now. It is two pages.",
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
  /** The player's club when they first met, for people who belong to clubs. */
  metAt?: string;
  bond?: "dating" | "together" | "engaged" | "married" | "ex";
  /** Hidden twist drawn for this save. It only comes out through events. */
  twist?: string;
}

/** All that a person can say of one kind. The same person always speaks in the same voice. */
export const voiceOf = (person: Person, intent: Intent): readonly string[] =>
  VOICE[person.traitMain][intent];

export const say = (person: Person, intent: Intent, rng: Rng): string =>
  rng.pick(voiceOf(person, intent));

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
  men: string[];
  women: string[];
  last: string[];
}

/** Names are written as one line each; "_" stands for a space inside a name. */
const names = (line: string): string[] => line.split(" ").map((name) => name.replace("_", " "));

const NAME_POOLS: Record<string, NamePool> = {
  portuguese: {
    men: names(
      "João Rui Tiago Miguel Diogo Nuno André Pedro Bruno Ricardo Gonçalo Francisco Tomás Duarte Rafael Hugo Filipe Vasco Gustavo Martim Afonso Henrique Daniel Fábio Marco Paulo Sérgio Luís Carlos António Manuel Alexandre David Simão Leonardo Salvador",
    ),
    women: names(
      "Marta Inês Sofia Catarina Beatriz Mariana Leonor Matilde Carolina Joana Ana Rita Filipa Cláudia Raquel Patrícia Daniela Helena Teresa Margarida Francisca Laura Vera Susana Diana Lara",
    ),
    last: names(
      "Silva Costa Ferreira Almeida Rocha Pinto Carvalho Teixeira Nogueira Matos Cardoso Tavares Moreira Barros Santos Oliveira Rodrigues Martins Pereira Gomes Lopes Marques Alves Ribeiro Fernandes Gonçalves Mendes Nunes Soares Vieira Monteiro Correia Fonseca Machado Freitas Antunes Cunha Pires Ramos Reis Simões Coelho Azevedo Figueiredo Brito Faria Sampaio Amaral Lobo Castro Morais Neves",
    ),
  },
  english: {
    men: names(
      "Jack Harry Tom Callum Ryan Liam Connor Ben Luke Daniel Oliver George Noah Jacob Charlie Alfie Archie Joshua Ethan Mason Reece Kieran Aaron Nathan Lewis Owen Dylan Jamie Scott Adam Sam Josh Rhys Elliot Louis Freddie",
    ),
    women: names(
      "Emma Hannah Sarah Kate Olivia Amelia Isla Ava Grace Lily Chloe Megan Lucy Ellie Holly Jessica Sophie Phoebe Freya Daisy Abbie Rosie Beth Imogen Niamh Erin",
    ),
    last: names(
      "Walker Hughes Bennett Clarke Turner Foster Hayes Morgan Dawson Fletcher Barnes Holmes Reid Knight Smith Jones Taylor Brown Wilson Evans Thomas Roberts Wright Robinson Thompson White Hall Green Harris Lewis Cooper Ward Morris King Baker Harrison Watson Price Parker Davies Shaw Chapman Marsh Lowe Booth Sutton Doyle Kerr Nolan Pearce Frost Gale",
    ),
  },
  spanish: {
    men: names(
      "Carlos Javier Álvaro Sergio Pablo Iván Hugo Adrián Diego Raúl Alejandro Daniel David Mario Rubén Jorge Alberto Marcos Víctor Óscar Antonio Manuel Francisco Miguel Rafael Gonzalo Nicolás Samuel Martín Izan Unai Aitor Gorka Joel Marc Pol",
    ),
    women: names(
      "Lucía Carmen Elena Marta Paula Sara Laura Alba Claudia Irene Nerea Julia Andrea Cristina Noelia Silvia Beatriz Ana Rocío Inés Nuria Ainhoa Leire Sofía Daniela Alicia",
    ),
    last: names(
      "García Fernández Ruiz Navarro Molina Ortega Delgado Castro Vidal Ramos Herrera Iglesias Santos Medina González Rodríguez López Martínez Sánchez Pérez Gómez Martín Jiménez Hernández Díaz Moreno Muñoz Álvarez Romero Alonso Gutiérrez Torres Domínguez Vázquez Gil Serrano Blanco Suárez Rubio Marín Sanz Núñez Prieto Calvo Cruz Gallego Peña Flores Cabrera Campos Vega",
    ),
  },
  italian: {
    men: names(
      "Marco Luca Matteo Andrea Davide Simone Federico Alessio Paolo Stefano Lorenzo Francesco Alessandro Gabriele Riccardo Tommaso Edoardo Nicola Giovanni Antonio Giuseppe Salvatore Daniele Emanuele Filippo Pietro Michele Fabio Cristian Mattia Samuele Leonardo Manuel Roberto Claudio Enrico",
    ),
    women: names(
      "Giulia Chiara Elena Sara Francesca Martina Alessia Valentina Federica Silvia Sofia Aurora Giorgia Anna Beatrice Ludovica Camilla Noemi Ilaria Elisa Arianna Marta Greta Viola Serena Paola",
    ),
    last: names(
      "Rossi Conti Greco Bruno Gallo Ferri Moretti Barbieri Lombardi Fontana Serra Riva Costa Villa Russo Ferrari Esposito Bianchi Romano Colombo Ricci Marino De_Luca Mancini Rizzo Giordano Santoro Mariani Rinaldi Caruso Ferrara Galli Martini Leone Longo Gentile Martinelli Vitale Coppola De_Santis D'Angelo Marchetti Parisi Farina Cattaneo Monti Sala Guerra Palmieri Bernardi Orlando",
    ),
  },
  french: {
    men: names(
      "Julien Antoine Lucas Maxime Hugo Théo Nicolas Romain Baptiste Étienne Enzo Louis Gabriel Raphaël Arthur Jules Adam Nathan Mathis Clément Alexandre Quentin Florian Kevin Dylan Yanis Noah Léo Paul Victor Pierre Thomas Adrien Bastien Corentin Loïc",
    ),
    women: names(
      "Camille Léa Manon Claire Chloé Emma Inès Jade Louise Alice Sarah Julie Marine Pauline Lucie Océane Mathilde Anaïs Justine Margaux Élise Clara Zoé Lina Nina Aurélie",
    ),
    last: names(
      "Martin Bernard Dubois Moreau Laurent Lefebvre Roux Fournier Girard Bonnet Mercier Faure Blanc Lambert Petit Durand Leroy Simon Michel Garcia David Bertrand Vincent Morel Andre Lefevre Francois Legrand Garnier Chevalier Fontaine Rousseau Robin Masson Sanchez Muller Henry Boyer Denis Dumont Marie Duval Gautier Roche Roy Noel Meyer Lucas Gerard Renard",
    ),
  },
  german: {
    men: names(
      "Jonas Lukas Felix Leon Niklas Moritz Tobias Jan Florian Matthias Paul Elias Finn Noah Ben Maximilian Alexander David Julian Fabian Tim Marcel Dennis Kevin Philipp Simon Sebastian Dominik Patrick Nico Luca Erik Hannes Jakob Anton Emil",
    ),
    women: names(
      "Anna Lena Julia Laura Marie Sophie Lea Hannah Emilia Mia Lina Clara Johanna Katharina Sarah Lisa Vanessa Michelle Nina Paula Charlotte Frieda Ida Greta Antonia Melina",
    ),
    last: names(
      "Müller Schmidt Becker Hoffmann Koch Richter Wolf Neumann Braun Krüger Lehmann Vogel Keller Huber Schneider Fischer Weber Meyer Wagner Schulz Bauer Schäfer Klein Schröder Zimmermann Hartmann Lange Werner Krause Meier Schmitz Schwarz Maier Walter Peters König Mayer Fuchs Kaiser Scholz Möller Weiß Jung Hahn Winkler Berger Baumann Franke Albrecht Ludwig",
    ),
  },
  world: {
    men: names(
      "Kwame Amadou Yusuf Kenji Min-jun Mateo Santiago Omar Tariq Sipho Daniel Ahmed Ivan Luka Chidi Emeka Kofi Moussa Ibrahima Hassan Karim Haruto Ren Ji-ho Seung Nikola Marko Dario Piotr Kacper Erik Mikkel Arda Emre Nikos Thabo",
    ),
    women: names(
      "Amara Aisha Yuki Seo-yeon Valentina Camila Layla Nour Zanele Chiamaka Abena Fatou Mariam Leila Sakura Hana Ji-woo Milica Ana Petra Zofia Maja Freja Ingrid Elif Eleni",
    ),
    last: names(
      "Mensah Diallo Okafor Tanaka Park Silva Rojas Haddad Nasser Dlamini Petrovic Novak Kovac Santos Adeyemi Boateng Traoré Ndiaye Benali El_Amrani Hassan Sato Suzuki Watanabe Kim Lee Choi Jovanovic Horvat Marić Kowalski Nowak Jensen Nielsen Hansen Andersson Berg Yilmaz Demir Kaya Papadopoulos Georgiou Van_Dijk De_Vries Bakker Mokoena Naidoo Farah Okeke Asante",
    ),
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

/** Grew up speaking the language, though their names come from elsewhere. */
const ALSO_ENGLISH: readonly string[] = ["Ghana", "Nigeria", "South Africa"];

export function sharesLanguage(first: string, second: string): boolean {
  const of = (name: string) => (ALSO_ENGLISH.includes(name) ? "english" : (POOL_FOR[name] ?? name));
  return of(first) === of(second);
}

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

export function nameFor(nationality: string, rng: Rng, man: boolean): string {
  const pool = NAME_POOLS[POOL_FOR[nationality] ?? "world"] as NamePool;
  return `${rng.pick(man ? pool.men : pool.women)} ${rng.pick(pool.last)}`;
}

/** Roles that are always men in this version (the setting is men's football). */
const MEN_ROLES: readonly Role[] = [
  "coach",
  "captain",
  "rival",
  "friend",
  "agent",
  ...NATIONAL_ROLES,
];

/** Everyone's country: club people share the club's country, others the player's. */
export interface PersonContext {
  worldSeed: number;
  saveSeed: number;
  clubId: string;
  clubCountryName: string;
  playerNationality: string;
  playerLastName: string;
  playerAge?: number;
  /** How many partners there have been, so a new one is a new person. */
  partnerCount?: number;
  /** Whose identity to make, when a club's job has changed hands. */
  key?: string;
}

/** Relatives, who share the player's family name. */
const FAMILY_ROLES: readonly Role[] = ["parent", "parent2", "sibling"];

/** The person-key for a role at a club, or for the save's own circle. */
export function personKey(role: Role, clubId: string, partnerCount = 0): string {
  if (role === "partner") return `save:partner:${partnerCount}`;
  return CLUB_ROLES.includes(role) ? `club:${clubId}:${role}` : `save:${role}`;
}

/**
 * Creates someone the first time the player meets them. Club people are made from the
 * fixed world seed, so a club's coach is the same in every save; the agent and family
 * come from the save's own seed. Hidden twists always come from the save seed.
 */
export function createPerson(role: Role, context: PersonContext): Person {
  const isClubRole = CLUB_ROLES.includes(role);
  const key = context.key ?? personKey(role, context.clubId, context.partnerCount);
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
    // Old enough to turn up at the door alone, and to help out at home.
    sibling: [16, 24],
    // Never younger than 18.
    partner: [
      Math.max(18, (context.playerAge ?? 18) - 2),
      Math.max(19, (context.playerAge ?? 18) + 2),
    ],
    buddy: [17, 19],
    selector: [44, 66],
    skipper: [29, 35],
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
  // Partners are women in this version.
  const man =
    role === "partner"
      ? false
      : role === "parent"
        ? !motherFirst
        : role === "parent2"
          ? motherFirst
          : drawn;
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
