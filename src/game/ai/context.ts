import { SEASON_WEEKS, seasonLabel, weekDate } from "../calendar";
import { ARMBAND_NAMES, armbandOf, whoIs } from "../captaincy";
import { ROLE_LABELS, TRAIT_FLAWS, TRAIT_STRENGTHS, type Role } from "../people";
import { POSITION_NAMES } from "../player";
import { getTeam } from "../national/nations";
import { createRng, hashSeed } from "../rng";
import { SHORTLIST, WORLD_PLAYER } from "../ranking";
import type { Save } from "../state";
import { ensurePeople, relationshipOf } from "../story";
import { clubIn, countryName, tierWords } from "../world";
import { SEEDS, type Seed } from "./seeds";
import type { StoryContext } from "./schema";

/** The people who can always turn up. A partner joins once there is, or could be, one. */
type StoryRole = StoryContext["people"][number]["role"];
const ALWAYS: readonly StoryRole[] = [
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
];

const PRONOUNS: Partial<Record<Role, string>> = {
  coach: "he",
  captain: "he",
  rival: "he",
  friend: "he",
  agent: "he",
  partner: "she",
};

/** Weeks since the career began, so that storylines can run across seasons. */
export function careerWeek(save: Save): number {
  return save.season * SEASON_WEEKS + save.week;
}

function standing(score: number): string {
  if (score >= 40) return "very close to you";
  if (score >= 15) return "likes you";
  if (score > -15) return "no strong view of you yet";
  if (score > -40) return "cool towards you";
  return "openly against you";
}

function people(save: Save): StoryContext["people"] {
  // Worked out on a copy: nobody gets a profile until they actually appear.
  const copy = structuredClone(save);
  const roles: StoryRole[] = [...ALWAYS];
  if (save.player.age >= 18) roles.push("partner");
  const cast = ensurePeople(copy, roles);
  return roles.flatMap((role) => {
    const person = copy.people[cast[role] ?? ""];
    if (!person) return [];
    const known = Boolean(save.people[person.key]);
    const about = [
      `${person.name}, ${ROLE_LABELS[role].toLowerCase()}`,
      `${person.age}`,
      `${TRAIT_STRENGTHS[person.traitMain].toLowerCase()} but ${TRAIT_FLAWS[person.traitSecond].toLowerCase()}`,
      `pronoun ${PRONOUNS[role] ?? "they"}`,
      known ? standing(relationshipOf(save, person.key)) : "you have not met",
      person.bond ? `${person.bond} (${whoIs(save, person)})` : "",
    ];
    return [{ role, about: about.filter(Boolean).join("; ").slice(0, 300) }];
  });
}

function condition(save: Save): string[] {
  const { player } = save;
  const list: string[] = [];
  if (save.injuredUntil >= save.week) list.push("injured at the moment");
  if (player.morale >= 75) list.push("in high spirits");
  if (player.morale <= 35) list.push("low and unsure of yourself");
  if (player.form >= 2) list.push("playing very well lately");
  if (player.form <= -2) list.push("playing badly lately");
  if (player.energy < 40) list.push("tired");
  if (player.reputation >= 60) list.push("well known");
  if (player.reputation < 20) list.push("hardly anyone outside the club knows you");
  if (save.national.caps > 0) {
    list.push(`plays for ${player.nationality}, ${save.national.caps} caps`);
  }
  if (save.loan) list.push(`on loan from ${getTeam(save.loan).name} until the summer`);
  const armband = armbandOf(save);
  if (armband !== "none") list.push(`${ARMBAND_NAMES[armband].toLowerCase()} of the team`);
  const { last } = save.world;
  if (last?.open) list.push(`on the shortlist for ${WORLD_PLAYER}, the winner not yet known`);
  else if (last?.place === 1) list.push(`the reigning ${WORLD_PLAYER}`);
  else if (last && last.place <= SHORTLIST) list.push(`number ${last.place} in the world`);
  list.push(`${save.stats.appearances} appearances and ${save.stats.goals} goals this season`);
  return list;
}

function recentMatches(save: Save): string[] {
  return save.feed
    .flatMap((item) => (item.type === "match" ? [item.report] : []))
    .slice(-3)
    .map((match) => {
      const home = getTeam(match.homeId).name;
      const away = getTeam(match.awayId).name;
      const part =
        match.involvement === "injured"
          ? "you were injured"
          : match.involvement === "suspended"
            ? "you were suspended"
            : match.involvement === "unused"
              ? "you stayed on the bench"
              : match.involvement === "left-out"
                ? "you were not in the squad"
                : `you played ${match.minutes} minutes, ${match.goals} goals`;
      return `${match.competition}: ${home} ${match.score} ${away}; ${part}`.slice(0, 300);
    });
}

export function threadText(thread: NonNullable<Save["story"]>["threads"][number]): string {
  return [`${thread.title}: ${thread.summary}`, ...thread.notes].join(" | ").slice(0, 900);
}

/** Everything the model is told about the career. */
export function buildContext(save: Save): StoryContext {
  const club = clubIn(save.clubStates, save.clubId);
  return {
    player: {
      name: save.player.name,
      age: save.player.age,
      position: POSITION_NAMES[save.player.position],
      nationality: save.player.nationality,
    },
    club: `${club.name}, ${countryName(club.country)}, ${tierWords(club.division)}, level ${club.rating} of 100`,
    when: `${seasonLabel(save.startYear)} season, week ${save.week} of ${SEASON_WEEKS} (${weekDate(save.startYear, save.week)})`,
    condition: condition(save),
    recentMatches: recentMatches(save),
    people: people(save),
    facts: save.story?.facts ?? [],
    threads: (save.story?.threads ?? []).map(threadText),
    recentTitles: save.story?.titles ?? [],
  };
}

/** The unresolved storyline that should come back this week, if any. */
export function dueThread(save: Save) {
  const now = careerWeek(save);
  return (save.story?.threads ?? [])
    .filter((thread) => thread.due <= now)
    .sort((a, b) => a.due - b.due)[0];
}

function fits(save: Save, seed: Seed): boolean {
  const { age } = save.player;
  if (seed.minAge !== undefined && age < seed.minAge) return false;
  if (seed.maxAge !== undefined && age > seed.maxAge) return false;
  const taken = save.tags.includes("has-partner") || save.tags.includes("dating-someone");
  if (seed.partner && !taken) return false;
  if (seed.id === "meeting-someone" && taken) return false;
  return true;
}

/** A few ideas the model has not been given yet, the same ones if asked again. */
export function pickSeeds(save: Save, count = 3): Seed[] {
  const rng = createRng(hashSeed(save.seed, "seeds", save.season, save.week));
  const fitting = SEEDS.filter((seed) => fits(save, seed));
  const fresh = fitting.filter((seed) => !save.story?.usedSeeds.includes(seed.id));
  const pool = [...(fresh.length >= count ? fresh : fitting)];
  const picked: Seed[] = [];
  while (picked.length < count && pool.length > 0) {
    picked.push(...pool.splice(rng.int(0, pool.length - 1), 1));
  }
  return picked;
}

export const seedText = (seed: Seed) =>
  `[${seed.id}] ${seed.premise} Possible directions: ${seed.paths}`;
