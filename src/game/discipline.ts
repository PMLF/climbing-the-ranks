import { EUROPEAN_SUPER_CUP, isEuropean, type Fixture } from "./competitions";
import { isNation } from "./national/nations";
import type { MatchState, Save } from "./state";

/**
 * Cards that last longer than the match. As in real life, a ban is served where it was earned:
 * at home, in Europe or for the country.
 */
export const AREAS = ["domestic", "europe", "country"] as const;
export type Area = (typeof AREAS)[number];

/** Yellow cards that cost a match. Domestic ones only count in the league. */
const YELLOW_LIMIT: Record<Area, number> = { domestic: 5, europe: 4, country: 2 };
const BAN = { straight: 2, second: 1 };

const MATCH_WORDS: Record<Area, string> = {
  domestic: "league or cup match",
  europe: "European match",
  country: "international",
};

export function areaOf({ competition, home }: Pick<Fixture, "competition" | "home">): Area {
  if (isNation(home)) return "country";
  return isEuropean(competition) || competition === EUROPEAN_SUPER_CUP ? "europe" : "domestic";
}

export const isSuspended = (
  save: Pick<Save, "discipline">,
  fixture: Parameters<typeof areaOf>[0],
): boolean => save.discipline[areaOf(fixture)].ban > 0;

/** Where the player is suspended and for how long, or null. */
export function banNote(save: Pick<Save, "discipline">, area: Area): string | null {
  const { ban } = save.discipline[area];
  if (ban === 0) return null;
  const words = MATCH_WORDS[area];
  if (ban === 1) return `Suspended for the next ${words}`;
  return `Suspended for the next ${ban} ${words.replace("match", "matches").replace(/l$/, "ls")}`;
}

/** After the whistle: a ban is served or handed out, and yellow cards add up. */
export function afterCards(draft: Save, match: MatchState, inLeague: boolean): string | null {
  const area = match.area ?? "domestic";
  const record = draft.discipline[area];
  if (match.involvement === "suspended" || match.involvement === "injured") {
    record.ban = Math.max(0, record.ban - 1);
    return null;
  }
  if (match.sentOff) {
    record.ban += BAN[match.sentOff];
    return banNote(draft, area);
  }
  if (!match.booked || (area === "domestic" && !inLeague)) return null;
  record.yellows += 1;
  const left = YELLOW_LIMIT[area] - record.yellows;
  if (left > 1) return null;
  if (left === 1) return "One more yellow card and you miss a match";
  record.yellows = 0;
  record.ban += 1;
  return banNote(draft, area);
}

/** Yellow cards are forgotten in the summer. Bans are not. */
export function forgetYellows(draft: Save): void {
  for (const area of AREAS) draft.discipline[area].yellows = 0;
}
