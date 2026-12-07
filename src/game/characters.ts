import { type Person, type Role, type Trait } from "./people";
import { createRng, hashSeed } from "./rng";
import { WORLD_SEED } from "./world";

/**
 * What gives people depth: where they come from, what they want, and how the people at
 * a club get on with each other. All of it is worked out from who they are, so the same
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
  buddy: [
    "Played beside you since you were six and stopped at sixteen.",
    "Works at a garage now and follows your every match.",
    "Moved to the city to study and still sends voice notes at midnight.",
  ],
};

const WANTS: Record<Trait, string> = {
  ambitious: "To get to a bigger stage, and fast.",
  loyal: "People who stay when things get hard.",
  volatile: "To feel that everyone around cares as much.",
  calm: "A quiet life and a job done properly.",
  cynical: "Not to be fooled again.",
  generous: "To see the people close by do well.",
  vain: "To be noticed.",
  anxious: "To know that nothing is about to go wrong.",
};

export function backstoryOf(person: Person): string {
  return createRng(hashSeed(person.key, person.name, "story")).pick(BACKSTORIES[person.role]);
}

export function wantsOf(person: Person): string {
  return WANTS[person.traitMain];
}

export type Bond = "close" | "tension" | "respect";

const CLUB_ROLES: readonly Role[] = ["coach", "captain", "rival", "friend", "journalist"];

/** How two people at the same club get on. The same in every save, like the world itself. */
export function bondBetween(a: Person, b: Person): Bond | null {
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
