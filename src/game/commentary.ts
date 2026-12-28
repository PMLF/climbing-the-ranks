import type { Rng } from "./rng";

/** What a goal does to a match, for the team that scores it. */
type Turn = "first" | "level" | "ahead" | "further" | "closer";

/** `before` is the score just before it, seen from the team that scores. */
function turnOf(before: { own: number; other: number }): Turn {
  const lead = before.own - before.other;
  if (lead === 0) return before.own === 0 ? "first" : "ahead";
  if (lead > 0) return "further";
  return lead === -1 ? "level" : "closer";
}

/** Some things are only said from a certain minute. */
type Line = string | { text: string; from: number };

/** {team} is the one that scores. The player had no part in these. */
const GOALS: Record<Turn, readonly Line[]> = {
  first: [
    "{team} score first.",
    "Goal, {team}. A low shot through a lot of legs.",
    "{team} take the lead with a header.",
    "A mistake at the back, and {team} are in front.",
    "{team} score, and the match has begun.",
    "It goes in off the post, and {team} lead.",
    "A corner, a scramble, and {team} have the first one.",
    "One long pass, one touch, and {team} are ahead.",
  ],
  level: [
    "{team} are level.",
    "{team} equalise from a corner.",
    "Goal, {team}. It is all to play for again.",
    "A shot from a long way out, and {team} have drawn level.",
    "Nobody clears it, and {team} equalise.",
    "{team} had been asking for it, and now they are level.",
    "A free kick finds a head, and {team} are back in it.",
    "The keeper gets a hand to it, not two. {team} are level.",
  ],
  ahead: [
    "{team} have their noses in front.",
    "{team} go in front.",
    "Goal, {team}. Somebody has to defend in this match.",
    "A cross, a deflection, and {team} lead.",
    "{team} find a way through, and they are ahead.",
    "It is not pretty, and {team} do not mind. They lead.",
    "{team} break from their own box and score.",
  ],
  further: [
    "{team} score again.",
    "Another one for {team}.",
    "{team} go further ahead with a tap-in.",
    { text: "Goal, {team}. Some people are looking for their coats.", from: 70 },
    "{team} make it look easy.",
    "A quick throw-in, everybody asleep, and {team} have another.",
    "{team} add one from the edge of the box.",
  ],
  closer: [
    "{team} get one back.",
    "Goal, {team}. They run back to the halfway line with the ball.",
    "{team} pull one back, and nobody celebrates it.",
    "A header at the far post gives {team} a little hope.",
    "{team} score. It hurts a bit less now.",
    "{team} get one back from nothing much.",
  ],
};

/** Goals by the player's career rival. Short, so that his name is never cut off on a phone. */
export const PEER_GOALS: readonly string[] = [
  "{name} scores.",
  "Goal, {name}.",
  "{name}, of course.",
  "{name} does not miss.",
  "{name}, into the corner.",
  "{name}, and it is in.",
];

const YELLOWS: readonly Line[] = [
  "Yellow card, {team}.",
  "Yellow card, {team}, for a late one.",
  "Yellow card, {team}. He held on to a shirt for too long.",
  "Yellow card, {team}. He says that he got the ball. He did not.",
  "Yellow card, {team}, for telling the referee what he thinks.",
  "Yellow card, {team}. It stopped a good break.",
  "Yellow card, {team}, for kicking the ball away.",
  { text: "Yellow card, {team}. It was his fourth foul, and the referee can count.", from: 35 },
  "Yellow card, {team}. Two of them had to be pulled apart, and one of them paid.",
];

const REDS: readonly Line[] = [
  "Red card, {team}. They are down to ten.",
  "Red card, {team}. He was the last man.",
  "Red card, {team}. He walks off without looking at anybody.",
  "Red card, {team}, for a tackle that was all studs.",
  "Red card, {team}. The referee had it out before he had stopped running.",
];

/** The match so far, as far as the commentary cares. */
export interface Told {
  minute: number;
  /** The names of both teams. */
  teams: readonly [string, string];
  /** What has been said in this match, by whoever said it. */
  said: readonly string[];
}

/** One of the lines, and not one that this match has already heard about either team. */
function named(lines: readonly Line[], team: string, rng: Rng, { minute, teams, said }: Told) {
  const fitting = lines
    .map((line) => (typeof line === "string" ? { text: line, from: 0 } : line))
    .filter(({ from }) => minute >= from)
    .map(({ text }) => text);
  const about = (text: string, name: string) => text.replace("{team}", name);
  const fresh = fitting.filter((text) => !teams.some((name) => said.includes(about(text, name))));
  return about(rng.pick(fresh.length > 0 ? fresh : fitting), team);
}

export const tellGoal = (
  team: string,
  before: { own: number; other: number },
  rng: Rng,
  told: Told,
): string => named(GOALS[turnOf(before)], team, rng, told);

export const tellCard = (team: string, card: "yellow" | "red", rng: Rng, told: Told): string =>
  named(card === "red" ? REDS : YELLOWS, team, rng, told);
