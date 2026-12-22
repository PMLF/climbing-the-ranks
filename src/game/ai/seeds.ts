import type { Role } from "../people";

/**
 * Starting points for generated storylines. Each is something that happens to real
 * footballers, with a few directions it could take. The model is free to go further.
 */
export interface Seed {
  id: string;
  premise: string;
  /** Where it could lead, depending on what the player does. */
  paths: string;
  minAge?: number;
  maxAge?: number;
  /** Only with a partner. */
  partner?: boolean;
  /** The people it cannot happen without. */
  roles: Role[];
}

const seed = (
  id: string,
  roles: Role[],
  premise: string,
  paths: string,
  extra: Partial<Seed> = {},
): Seed => ({ id, roles, premise, paths, ...extra });

export const SEEDS: readonly Seed[] = [
  seed(
    "first-team-chance",
    ["coach", "rival"],
    "A senior player in your position is a doubt and the coach asks, privately, whether you are ready to start.",
    "Asking for it; admitting doubts; the rival hearing about it; keeping or losing the place.",
  ),
  seed(
    "out-of-position",
    ["coach"],
    "The coach wants to try you somewhere you have never played, because there is a gap.",
    "Embracing it; resisting; becoming good at it; losing your old place.",
  ),
  seed(
    "frozen-out",
    ["coach", "agent"],
    "You have dropped out of the squad and nobody has told you why.",
    "Asking directly; going through the agent; training harder; a loan move; a falling-out.",
  ),
  seed(
    "loan-offer",
    ["agent", "coach"],
    "A smaller club wants you on loan where you would play every week.",
    "Going; staying to fight; the coach taking it either way; what it costs at home.",
    { maxAge: 23 },
  ),
  seed(
    "bigger-club-interest",
    ["agent", "captain"],
    "Word spreads that a bigger club has been watching you.",
    "Denying it; pushing for it; the dressing room's reaction; a new contract; the interest going cold.",
  ),
  seed(
    "contract-standoff",
    ["agent", "coach"],
    "Contract talks stall over money and playing time.",
    "Signing low; holding out; being left out until you sign; leaving on a free.",
  ),
  seed(
    "new-signing",
    ["rival", "coach"],
    "The club signs an expensive player in your position.",
    "Rivalry; learning from each other; asking to leave; a shared secret.",
  ),
  seed(
    "senior-mentor",
    ["captain"],
    "The captain starts keeping you back after training and telling you things nobody else does.",
    "Trusting the advice; disagreeing; the captain asking for loyalty later.",
  ),
  seed(
    "captain-and-coach",
    ["captain", "coach"],
    "The captain and the coach disagree about how the team should play, and both look to you.",
    "Picking a side; staying out; being blamed; one of them leaving.",
  ),
  seed(
    "night-out-photo",
    ["friend", "coach", "journalist"],
    "A night out before a day off ends with a photograph in the wrong place.",
    "Owning up; denying it; covering for the friend; a club fine; a reporter digging.",
  ),
  seed(
    "friend-gambling",
    ["friend"],
    "A team-mate keeps borrowing money and checking scores from leagues nobody watches.",
    "Lending; confronting; telling the club; an integrity investigation.",
  ),
  seed(
    "friend-wants-out",
    ["friend", "coach"],
    "Your closest team-mate is not playing and is talking about leaving.",
    "Encouraging them to stay; speaking to the coach; letting them go; meeting again as opponents.",
  ),
  seed(
    "painkillers",
    ["coach", "parent"],
    "You are not quite fit, there is an important match, and an injection would get you through it.",
    "Playing; refusing; making it worse; the staff's trust.",
  ),
  seed(
    "long-injury",
    ["coach", "parent", "buddy"],
    "A muscle injury that should take two weeks keeps coming back.",
    "Patience; rushing; a second medical opinion; dark weeks at home; losing the shirt.",
  ),
  seed(
    "referee-outburst",
    ["coach", "journalist"],
    "Something you said about a referee has been picked up and a ban is possible.",
    "Apologising; standing by it; the hearing; the supporters taking your side.",
  ),
  seed(
    "supporters-turn",
    ["captain", "journalist"],
    "A run of poor form and a section of the crowd has chosen you as the reason.",
    "Hiding; facing them; a goal that changes things; asking to be left out.",
  ),
  seed(
    "supporter-kid",
    ["parent"],
    "A family writes to the club: their ill child watches every match to see you.",
    "A visit; a shirt; staying in touch; what happens months later.",
  ),
  seed(
    "sponsor",
    ["agent"],
    "A local company offers a sponsorship that asks for more of your time than it first seemed.",
    "Signing; negotiating; a clash with training; the company in the news.",
  ),
  seed(
    "agent-trust",
    ["agent", "parent"],
    "Something in the paperwork suggests your agent is taking more than agreed.",
    "Checking; confronting; changing agent; the agent's revenge.",
  ),
  seed(
    "second-agent",
    ["agent", "friend"],
    "A well-connected agent approaches you through a team-mate.",
    "Loyalty; switching; promises that may not be real; a broken friendship.",
  ),
  seed(
    "home-money",
    ["parent", "sibling"],
    "Money is tight at home and nobody wants to ask you outright.",
    "Paying quietly; setting limits; a family row; a sibling resenting it.",
  ),
  seed(
    "homesick",
    ["parent", "buddy"],
    "The city still does not feel like home, and it is affecting how you train.",
    "Visits; new friends at the club; telling the coach; asking to move closer.",
  ),
  seed(
    "old-friend-tickets",
    ["buddy"],
    "A friend from home arrives expecting tickets, a bed and the old you.",
    "Making room; drawing lines; trouble they bring; a friendship that changes.",
  ),
  seed(
    "sibling-football",
    ["sibling", "parent"],
    "A younger sibling has been offered a trial and wants you to open doors.",
    "Helping; being honest about their level; family pressure; their success or failure.",
  ),
  seed(
    "studies",
    ["parent", "coach"],
    "Your family want you to keep studying in case football does not work out.",
    "Enrolling; refusing; juggling exams and matches; an injury that makes it matter.",
  ),
  seed(
    "journalist-profile",
    ["journalist", "agent"],
    "A journalist wants to write a long piece about where you came from.",
    "Opening up; guarding your family; a quote taken badly; a trusted contact.",
  ),
  seed(
    "leaked-team",
    ["coach", "journalist", "friend"],
    "The team sheet keeps appearing in the press before matches and the coach suspects the dressing room.",
    "Being suspected; knowing who it is; telling or not; the fallout.",
  ),
  seed(
    "dressing-room-split",
    ["captain", "friend"],
    "Unpaid bonuses split the squad over whether to take action.",
    "Siding with seniors; keeping your head down; speaking for the young players; the club's response.",
  ),
  seed(
    "new-coach-doubts",
    ["coach", "captain"],
    "The coach has a type of player, and you are not sure you are it.",
    "Changing your game; asking for honesty; winning them round; moving on.",
  ),
  seed(
    "national-youth",
    ["coach", "journalist"],
    "A call to your country's youth squad clashes with an important week at the club.",
    "Going; asking to be excused; returning tired or confident; who took your place.",
    { maxAge: 21 },
  ),
  seed(
    "armband",
    ["coach", "captain"],
    "The coach is thinking about who leads next, and your name has come up.",
    "Accepting; deferring to the captain; how old team-mates take it.",
    { minAge: 23 },
  ),
  seed(
    "youngster",
    ["coach"],
    "A teenager from the academy is struggling and copies everything you do.",
    "Taking them under your wing; being too busy; what they do with your example.",
    { minAge: 26 },
  ),
  seed(
    "after-football",
    ["parent", "agent"],
    "Your body takes longer to recover and someone raises what comes next.",
    "Coaching badges; a business; denial; one more contract.",
    { minAge: 31 },
  ),
  seed(
    "meeting-someone",
    ["partner", "friend"],
    "You meet someone who does not care about football.",
    "Another meeting; letting it go; what your schedule does to it.",
    { minAge: 18 },
  ),
  seed(
    "partner-career",
    ["partner"],
    "Your partner is offered a job far from here.",
    "Long distance; asking them to stay; thinking about a transfer; breaking up.",
    { minAge: 20, partner: true },
  ),
  seed(
    "partner-time",
    ["partner", "coach"],
    "Away trips, recovery and early nights leave little for your partner, and they say so.",
    "Changing habits; promising what you cannot keep; growing closer or apart.",
    { minAge: 18, partner: true },
  ),
];
