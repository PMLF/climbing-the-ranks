import { cabinet, prizeOf, type Prize } from "./honours";
import { overallRating } from "./player";
import { peerClub, peerNumbers, peerOf, seasonsAbove } from "./peer";
import type { Verdict } from "./report";
import type { MatchReport, Save } from "./state";
import { playedThrough } from "./views";

/** What a picture to share says. Nothing here is told that the game has not told already. */

const TIMES: Record<number, string> = { 2: "Two goals", 3: "Hat-trick", 4: "Four goals" };
const SPECIAL_RATING = 9;

/** The one thing worth saying about a match, from the best down. */
export function matchHeadline(match: MatchReport, verdict: Verdict | null): string {
  const final = match.round === "Final";
  const won = verdict === "Won";
  if (match.goals >= 2) {
    const goals = TIMES[match.goals] ?? `${match.goals} goals`;
    return final ? `${goals} in the final` : goals;
  }
  if (final && won) return "Winners";
  if (match.goals === 1)
    return won && /^(1–0|0–1)\b/.test(match.score) ? "The only goal" : "On the scoresheet";
  if (match.assists >= 2) return `${match.assists} assists`;
  if (match.assists === 1) return "An assist";
  if ((match.rating ?? 0) >= SPECIAL_RATING) return "Outstanding";
  return verdict ?? "Full time";
}

/** Whether the player was on the pitch, so that there is something of his to show. */
export const played = ({ minutes }: MatchReport): boolean => minutes > 0;

export interface Totals {
  appearances: number;
  goals: number;
  assists: number;
}

/** Every season that is over, added up. */
export const careerTotals = ({ history }: Pick<Save, "history">): Totals =>
  history.reduce(
    (sum, year) => ({
      appearances: sum.appearances + year.appearances,
      goals: sum.goals + year.goals,
      assists: sum.assists + year.assists,
    }),
    { appearances: 0, goals: 0, assists: 0 },
  );

/** The clubs of a career, in order, with everything played for each of them together. */
export function careerClubs({
  history,
}: Pick<Save, "history">): { clubId: string; appearances: number; goals: number }[] {
  const clubs = new Map<string, { clubId: string; appearances: number; goals: number }>();
  for (const { clubId, appearances, goals } of history) {
    const known = clubs.get(clubId) ?? { clubId, appearances: 0, goals: 0 };
    clubs.set(clubId, {
      clubId,
      appearances: known.appearances + appearances,
      goals: known.goals + goals,
    });
  }
  return [...clubs.values()];
}

/** How many of each prize, the biggest first. */
export function prizeCounts(trophies: Save["trophies"]): { prize: Prize; count: number }[] {
  const order = [...new Set(cabinet(trophies).map(({ prize }) => prize))];
  return order.map((prize) => ({
    prize,
    count: trophies.filter((trophy) => prizeOf(trophy) === prize).length,
  }));
}

/** The player next to his career rival: this season, or the whole of both careers. */
export function rivalry(save: Save, career = false) {
  const known = peerOf(save);
  if (!known) return null;
  const { peer, person } = known;
  const stopped = person.status === "retired";
  // Once he has stopped there is no season of his to look at.
  const whole = career || stopped;
  const total = (years: { appearances: number; goals: number }[]) => ({
    appearances: years.reduce((sum, year) => sum + year.appearances, 0),
    goals: years.reduce((sum, year) => sum + year.goals, 0),
  });
  const over = save.phase === "done" || save.phase === "retired";
  const now = over ? [] : [save.stats];
  const hisSeason = () => peerNumbers(save, playedThrough(save));
  const { above, of } = seasonsAbove(save);
  return {
    whole,
    person,
    duels: peer.duels,
    hisClub: peerClub(peer),
    overall: { you: overallRating(save.player), his: peer.level },
    you: whole ? total([...save.history, ...now]) : save.stats,
    his: whole ? total([...peer.years, ...(over || stopped ? [] : [hisSeason()])]) : hisSeason(),
    /** Seasons in which one of them ended above the other. */
    higherUp: { you: above, his: of - above },
  };
}
