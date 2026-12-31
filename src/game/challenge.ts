import { z } from "zod";
import { overallRating, POSITIONS, type Position } from "./player";
import { careerTotals } from "./sharing";
import type { Save } from "./state";
import { CLUBS } from "./world";

/**
 * A link that starts another career at the same club with the same luck, with what there is to
 * beat. It has numbers and names of the game only: whatever a stranger puts in a link must not be
 * able to say anything on the page.
 */

export interface Score {
  seasons: number;
  honours: number;
  goals: number;
  overall: number;
}

export interface Challenge {
  seed: number;
  clubId: string;
  position: Position;
  score: Score;
}

const KEY = "challenge=";
const whole = (most: number) =>
  z
    .string()
    .regex(/^\d{1,10}$/)
    .transform(Number)
    .pipe(z.number().max(most));
const linkSchema = z.tuple([
  whole(4_294_967_295),
  z.string().refine((id) => CLUBS.some((club) => club.id === id)),
  z.enum(POSITIONS),
  whole(60),
  whole(1000),
  whole(5000),
  whole(100),
]);

/** How far a career has gone, in seasons that are over. */
export const scoreOf = (save: Save): Score => ({
  seasons: save.history.length,
  honours: save.trophies.length,
  goals: careerTotals(save).goals,
  overall: overallRating(save.player),
});

/** What goes after the # of the address, which browsers keep to themselves. */
export function challengeLink(save: Save): string {
  const { seasons, honours, goals, overall } = scoreOf(save);
  return `#${KEY}${[save.seed, save.clubs[0]!.clubId, save.player.position, seasons, honours, goals, overall].join(".")}`;
}

/** What a link asks for, or null when it is not one of ours. */
export function readChallenge(hash: string): Challenge | null {
  if (!hash.startsWith(`#${KEY}`)) return null;
  const read = linkSchema.safeParse(hash.slice(KEY.length + 1).split("."));
  if (!read.success) return null;
  const [seed, clubId, position, seasons, honours, goals, overall] = read.data;
  return { seed, clubId, position, score: { seasons, honours, goals, overall } };
}
