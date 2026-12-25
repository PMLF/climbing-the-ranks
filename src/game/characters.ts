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
  ],
  captain: [
    "Has been at the club since he was nine and has turned down bigger offers.",
    "Arrived on a free transfer when nobody else wanted him.",
    "A father of two who treats the young players like his own, mostly.",
  ],
  rival: [
    "Was released by a big academy and has something to prove.",
    "Came through the youth team and was promised the shirt.",
    "Sends most of his wages home and cannot afford to lose his place.",
  ],
  friend: [
    "Joined a year before you and still remembers how it felt.",
    "The dressing room's unofficial DJ, quieter than he lets on.",
    "Studies in the evenings in case football does not work out.",
  ],
  journalist: [
    "Has covered this club for years and knows where everything is buried.",
    "New to the paper and hungry for a story that gets noticed.",
    "Once played youth football here and never made it.",
  ],
  agent: [
    "Started out selling insurance and found players easier to sell.",
    "A former player who says he was cheated by his own agent.",
    "Represents a handful of players and wants a star.",
  ],
  parent: [
    "Drove you to every training session for ten years.",
    "Works double shifts and listens to your matches on the radio.",
    "Wanted you to finish school, and still brings it up.",
  ],
  parent2: [
    "Pretends not to care about football and knows every result.",
    "Taught you to tie your boots and still checks them.",
    "Worked two jobs so you could stay at the academy.",
  ],
  sibling: [
    "Claims to be the real talent in the family.",
    "Has your old shirt on the wall and denies it.",
    "Borrowed everything you own the day you left.",
  ],
  partner: [
    "Studies to be a nurse and works weekends. Football bores her, mostly.",
    "Teaches at a primary school and has never watched a full match.",
    "Runs a small bakery with her aunt and is up before you go to bed.",
    "A physiotherapist who swore she would never date a footballer.",
  ],
  buddy: [
    "Played beside you since you were six and stopped at sixteen.",
    "Works at a garage now and follows your every match.",
    "Moved to the city to study and still sends voice notes at midnight.",
  ],
  selector: [
    "Won very little as a player and has spent thirty years making up for it.",
    "Watches four matches a weekend, two of them standing at the back.",
    "Managed three clubs before this job, and says he sleeps better now.",
  ],
  skipper: [
    "Has more caps than anyone else in the squad and never mentions it.",
    "Was left out of his first tournament and has not missed one since.",
    "Rings every new player the night before they join up.",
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
    default:
      return "";
  }
}

export function backstoryOf(person: Person): string {
  return createRng(hashSeed(person.key, person.name, "story")).pick(BACKSTORIES[person.role]);
}

export type Bond = "close" | "tension" | "respect";

const CLUB_ROLES: readonly Role[] = ["coach", "captain", "rival", "friend", "journalist"];

/** How two people at the same club get on. The same in every save, like the world itself. */
export function bondBetween(a: Person, b: Person): Bond | null {
  if (a.status === "retired" || b.status === "retired") return null;
  if (!a.clubId || a.clubId !== b.clubId || a.key === b.key) return null;
  if (!CLUB_ROLES.includes(a.role) || !CLUB_ROLES.includes(b.role)) return null;
  const [first, second] = [a.key, b.key].sort();
  const rng = createRng(hashSeed(WORLD_SEED, "bond", first ?? "", second ?? ""));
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
