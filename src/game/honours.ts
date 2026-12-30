import { isCaptain } from "./captaincy";
import { pushFeed } from "./feed";
import { MONTH_AWARD } from "./monthly";
import { WORLD_PLAYER } from "./ranking";
import { seasonFor } from "./seasonData";
import type { FeedItem, MatchReport, Save } from "./state";
import { cupIds } from "./views";

/** What is won, and how it is shown: in the story as a card, and the biggest in 3D as well. */
export type Honour = Extract<FeedItem, { type: "honour" }>;
export type Prize = Honour["prize"];

export const GOLDEN_BOOT = "Golden Boot";

/** What stands for an honour of the career, going by its name: careers only keep that. */
export function prizeOf({ name, kind }: Save["trophies"][number]): Prize {
  if (kind === "team") return "trophy";
  if (name === WORLD_PLAYER) return "ball";
  return name.startsWith(GOLDEN_BOOT) ? "boot" : "star";
}

/** The biggest first. */
const ORDER: Prize[] = ["ball", "trophy", "boot", "star"];

/** What the player has won, with a prize won month after month told once. */
export function cabinet(trophies: Save["trophies"]): { key: string; prize: Prize; text: string }[] {
  const monthly = trophies.filter(({ name }) => name.startsWith(MONTH_AWARD));
  const times = monthly.length > 1 ? `, ${monthly.length} times` : "";
  const rest = trophies
    .filter((trophy) => !monthly.includes(trophy))
    .map((trophy) => ({
      key: `${trophy.season}-${trophy.name}`,
      prize: prizeOf(trophy),
      text: trophy.name,
    }))
    .sort((a, b) => ORDER.indexOf(a.prize) - ORDER.indexOf(b.prize));
  return monthly.length > 0
    ? [...rest, { key: MONTH_AWARD, prize: "star", text: `${MONTH_AWARD}${times}` }]
    : rest;
}

/** The ones worth stopping for. The others are only a card. */
export const isCelebrated = ({ prize }: Honour): boolean => prize !== "star";

/** Puts it in the story. `teamId` is whose shirt it is won in, the club's if nothing is said. */
export function honour(
  draft: Save,
  prize: Prize,
  title: string,
  note?: string,
  teamId = draft.clubId,
): void {
  const leads = teamId === draft.clubId && isCaptain(draft);
  pushFeed(draft, { type: "honour", prize, title, teamId, leads, ...(note && { note }) });
}

/**
 * After a match of the club: the cup, if that was the final and it was won. It belongs to whoever
 * was in the squad that day or has played for the club this season.
 */
export function liftCup(draft: Save, fixtureId: string, { involvement }: MatchReport): void {
  const there = ["started", "substitute", "unused"].includes(involvement);
  if (!there && draft.stats.appearances === 0) return;
  const season = seasonFor(draft, draft.week);
  const id = season.fixtures.find((fixture) => fixture.id === fixtureId)?.competition;
  if (!id || season.winners[id] !== draft.clubId) return;
  if (!isHonour(season.names[id] ?? id) || !cupIds(draft, draft.clubId, season).includes(id))
    return;
  honour(draft, "trophy", `${season.names[id] ?? id} winners`);
}

/** Staying up in a play-off is a relief, and going up is told at the end of the season. */
export const isHonour = (competition: string): boolean => !competition.endsWith(" play-off");
