import { type Person, type Role } from "./people";
import { createRng, hashSeed } from "./rng";
import { getClub, WORLD_SEED } from "./world";

/**
 * What gives people depth: where they come from and how the people at a club get on
 * with each other. All of it is worked out from who they are, so the same
 * person always has the same story and nothing extra needs saving.
 */

const BACKSTORIES: Record<Role, string[]> = {
  coach: [
    "A good player whose knee ended things at 27. Never quite got over it.",
    "Worked up from youth teams over fifteen years, one small club at a time.",
    "Was sacked twice and rebuilt his reputation here.",
    "Took his badges in the evenings while he drove a delivery van.",
    "Won promotion at his last club and was gone by Christmas.",
    "Was an assistant for eleven years before anybody rang about the main job.",
    "Keeps a notebook on every player he has ever picked, and never shows it.",
    "Teaches PE two mornings a week and says it is harder than this.",
  ],
  captain: [
    "Has been at the club since he was nine and has turned down bigger offers.",
    "Arrived on a free transfer when nobody else wanted him.",
    "A father of two who treats the young players like his own, mostly.",
    "Broke his leg twice and came back for the same shirt both times.",
    "Lost the armband once, over an argument, and won it back without a word.",
    "Says little, arrives first, and knows the names of all the ground staff.",
    "Is halfway through his coaching badges and practises on everyone.",
    "Had one season in a bigger league and never says why it was only one.",
  ],
  rival: [
    "Was released by a big academy and has something to prove.",
    "Came through the youth team and was promised the shirt.",
    "Sends most of his wages home and cannot afford to lose his place.",
    "Turned down a longer contract elsewhere because he was told he would start here.",
    "Has an older brother who made it, and hears about it every week.",
    "Trains on his own on days off and hopes nobody notices.",
    "Was the best player in every team he had, until he was seventeen.",
    "Lost a year to an ankle and is in a hurry to get it back.",
  ],
  friend: [
    "Joined a year before you and still remembers how it felt.",
    "The dressing room's unofficial DJ, quieter than he lets on.",
    "Studies in the evenings in case football does not work out.",
    "Knows every shortcut in town and is late all the same.",
    "Shares a flat with two other players and does all the cooking.",
    "Was a goalkeeper until he was fourteen, and still offers advice on it.",
    "Writes his grandmother's initials on his boots before each match.",
    "Can do an impression of everybody at the club, the manager included.",
  ],
  journalist: [
    "Has covered this club for years and knows where everything is buried.",
    "New to the paper and hungry for a story that gets noticed.",
    "Once played youth football here and never made it.",
    "Came to football from the crime pages and asks questions the same way.",
    "Writes the match report before anybody has left the ground.",
    "Has a podcast with four hundred listeners, all of whom write in.",
    "Never writes down a phone number, and never forgets one either.",
    "Was told to cover football for a month. That was nine years ago.",
  ],
  agent: [
    "Started out selling insurance and found players easier to sell.",
    "A former player who says he was cheated by his own agent.",
    "Represents a handful of players and wants a star.",
    "Studied law, and reads the small print aloud for the fun of it.",
    "Began by looking after a cousin's contract and never stopped.",
    "Drives between grounds all weekend and lives on petrol station coffee.",
    "Used to scout for a big club, and still watches a match like one.",
  ],
  parent: [
    "Drove you to every training session for ten years.",
    "Works double shifts and listens to your matches on the radio.",
    "Wanted you to finish school, and still brings it up.",
    "Keeps a box with every match programme you have ever been in.",
    "Has an opinion about every referee and shares it from the stand.",
    "Learned the offside rule from a book, to have something to talk to you about.",
  ],
  parent2: [
    "Pretends not to care about football and knows every result.",
    "Taught you to tie your boots and still checks them.",
    "Worked two jobs so you could stay at the academy.",
    "Washed the kit of a whole youth team for six seasons.",
    "Never says good luck before a match. It went wrong once.",
    "Sat in the car during your first trial, too nervous to watch.",
  ],
  sibling: [
    "Claims to be the real talent in the family.",
    "Has your old shirt on the wall and denies it.",
    "Borrowed everything you own the day you left.",
    "Tells everybody at work who you are, and tells you nobody asked.",
    "Used to be put in goal so that you could practise.",
    "Still keeps score of the matches in the garden, and is ahead.",
  ],
  partner: [
    "Studies to be a nurse and works weekends. Football bores her, mostly.",
    "Teaches at a primary school and has never watched a full match.",
    "Runs a small bakery with her aunt and is up before you go to bed.",
    "A physiotherapist who swore she would never date a footballer.",
    "Plays the cello in an orchestra and is away as often as you are.",
    "Is training to be a vet, and is not impressed by much.",
    "Works at the town library and reads three books at a time.",
    "Designs shoes for a small company and has thoughts about your boots.",
  ],
  buddy: [
    "Played beside you since you were six and stopped at sixteen.",
    "Works at a garage now and follows your every match.",
    "Moved to the city to study and still sends voice notes at midnight.",
    "Was the better player of the two of you, as anybody at home will say.",
    "Drives a bus on the route past your old school.",
    "Once walked home eight kilometres with you after a lost final.",
  ],
  selector: [
    "Won very little as a player and has spent thirty years making up for it.",
    "Watches four matches a weekend, two of them standing at the back.",
    "Managed three clubs before this job, and says he sleeps better now.",
    "Never played above the second division, and says it taught him to watch.",
    "Speaks four languages and says little in any of them.",
    "Rings club managers so often that some of them stop answering.",
  ],
  skipper: [
    "Has more caps than anyone else in the squad and never mentions it.",
    "Was left out of his first tournament and has not missed one since.",
    "Rings every new player the night before they join up.",
    "Learned the anthem in the car on the way to his first call-up.",
    "Keeps a list of every team-mate he has had for his country.",
    "Gave his first cap to his old school, where it still hangs.",
  ],
  peer: [
    "Kept the letter from the first club that turned him down.",
    "Learned to play against a garage door that his neighbour still complains about.",
    "Was the smallest boy in every team until the summer he turned sixteen.",
    "Has had the same pair of lucky socks since his first contract, and washes them himself.",
    "Has a father who has not missed a match of his in ten years.",
    "Knows the results of everybody he ever played with, and says that he does not.",
  ],
};

/** What someone who has shared a dressing room with the player is to them afterwards. */
const FORMER: Partial<Record<Role, string>> = {
  coach: "your former manager",
  captain: "your former captain",
  rival: "your former rival",
  friend: "your former team-mate",
};

const JOBS: Partial<Record<Role, string>> = {
  coach: "manager of",
  captain: "captain of",
  rival: "a player at",
  friend: "a player at",
};

/** Who someone is, to go after their name: "captain of AD Lourinhã", "your mum". */
export function describePerson(person: Person, ownClubId: string): string {
  const club = person.clubId ? getClub(person.clubId).name : "";
  const here = person.clubId === ownClubId;
  const female = person.gender === "f";
  const former = person.metAt ? FORMER[person.role] : undefined;
  const job = JOBS[person.role];
  if (job) {
    if (person.status === "retired") return former ? `retired, ${former}` : "retired";
    if (here) {
      if (person.role === "rival") return "your rival for the shirt";
      if (person.role === "friend") return "your team-mate";
      return `${job} ${club}`;
    }
    // Apart now: say what they were to you and where they are.
    if (former) return `${former}, ${person.clubId === person.metAt ? "at" : "now at"} ${club}`;
    return `${job} ${club}`;
  }
  switch (person.role) {
    case "journalist":
      if (person.status === "retired") return "retired journalist";
      return here ? "local journalist" : `a journalist covering ${club}`;
    case "agent":
      return "your agent";
    case "parent":
    case "parent2":
      return female ? "your mum" : "your dad";
    case "sibling":
      return female ? "your sister" : "your brother";
    case "buddy":
      return "your friend from home";
    case "partner":
      return {
        dating: "who you are seeing",
        together: "your girlfriend",
        engaged: "your fiancée",
        married: "your wife",
        ex: "your ex",
        none: "someone you met",
      }[person.bond ?? "none"];
    case "selector":
      return `${person.status === "retired" ? "former " : ""}manager of ${person.nationality}`;
    case "skipper":
      return `${person.status === "retired" ? "former " : ""}captain of ${person.nationality}`;
    case "peer":
      if (person.status === "retired") return "your career rival, now retired";
      return `your career rival, at ${club}`;
    default:
      return "";
  }
}

/** How many of the stories there were when every career had the same people. */
const FIRST_STORIES = (role: Role) => (role === "partner" ? 4 : 3);

export function backstoryOf(person: Person, peopleSeed: number): string {
  const all = BACKSTORIES[person.role];
  // Nobody's past changes in the middle of a career.
  const known = peopleSeed === WORLD_SEED ? all.slice(0, FIRST_STORIES(person.role)) : all;
  return createRng(hashSeed(person.key, person.name, "story")).pick(known);
}

export type Bond = "close" | "tension" | "respect";

const CLUB_ROLES: readonly Role[] = ["coach", "captain", "rival", "friend", "journalist"];

/** How two people at the same club get on, in this career. */
export function bondBetween(a: Person, b: Person, peopleSeed: number): Bond | null {
  if (a.status === "retired" || b.status === "retired") return null;
  if (!a.clubId || a.clubId !== b.clubId || a.key === b.key) return null;
  if (!CLUB_ROLES.includes(a.role) || !CLUB_ROLES.includes(b.role)) return null;
  const [first, second] = [a.key, b.key].sort();
  const rng = createRng(hashSeed(peopleSeed, "bond", first ?? "", second ?? ""));
  return rng.weighted<Bond | null>([
    { item: "close", weight: 25 },
    { item: "tension", weight: 25 },
    { item: "respect", weight: 20 },
    { item: null, weight: 30 },
  ]);
}

export function bondSentence(bond: Bond, otherName: string): string {
  if (bond === "close") return `Close to ${otherName}.`;
  if (bond === "tension") return `Does not see eye to eye with ${otherName}.`;
  return `Respects ${otherName}.`;
}
