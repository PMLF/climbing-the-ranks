import type { Rng } from "./rng";
import type { ShootOut, Standing } from "./state";

/**
 * A penalty shoot-out, kick by kick. Five each, then one each until somebody is ahead. It
 * stops as soon as it cannot be turned round, as in the real rules.
 */

type Side = "home" | "away";
const EACH = 5;
const TEAM = 11;
/** Nobody has ever needed this many. From here on, one of the two misses. */
const LAST_PAIR = 18;
const SCORES = 0.75;

const other = (side: Side): Side => (side === "home" ? "away" : "home");

/** Who takes the kick with this number, counting from 0. */
export const sideOf = ({ first }: ShootOut, kick: number): Side =>
  kick % 2 === 0 ? first : other(first);

export function tally(shootOut: ShootOut): Record<Side, number> {
  const goals = { home: 0, away: 0 };
  shootOut.kicks.forEach((scored, kick) => {
    if (scored) goals[sideOf(shootOut, kick)] += 1;
  });
  return goals;
}

/** Whoever has won, or null while it can still go either way. */
export function winnerOf(shootOut: ShootOut): Side | null {
  const { first, kicks } = shootOut;
  const goals = tally(shootOut);
  const taken = {
    [first]: Math.ceil(kicks.length / 2),
    [other(first)]: Math.floor(kicks.length / 2),
  };
  const rounds = Math.max(EACH, taken[first]!);
  for (const side of ["home", "away"] as const) {
    const left = rounds - taken[other(side)]!;
    if (goals[side] > goals[other(side)] + left) return side;
  }
  return null;
}

/** What the next kick can decide: "won" if scoring wins it, "lost" if missing loses it. */
export function stakes(shootOut: ShootOut): "won" | "lost" | null {
  const after = (scored: boolean) => winnerOf({ ...shootOut, kicks: [...shootOut.kicks, scored] });
  if (after(true)) return "won";
  return after(false) ? "lost" : null;
}

/** How many kicks the side that is up next has already taken. */
export const takenBefore = ({ kicks }: ShootOut): number => Math.floor(kicks.length / 2);

/** Whether the player is part of the next kick: taking it, or in goal. */
export function isMine(shootOut: ShootOut, mine: Side): boolean {
  const { kicks, turn } = shootOut;
  const kicking = sideOf(shootOut, kicks.length) === mine;
  const before = takenBefore(shootOut);
  if (turn !== null) return kicking && before % TEAM === turn;
  // In goal: the third, the fifth and so on. All of them would be the same play over and over.
  return !kicking && before >= 2 && before % 2 === 0;
}

/** A kick by somebody else. `edge` is how much better the home side is, from about -0.1 to 0.1. */
export function nextKick(shootOut: ShootOut, edge: number, rng: Rng): boolean {
  const { kicks } = shootOut;
  if (kicks.length >= LAST_PAIR * 2 && kicks.length % 2 === 1) return !kicks.at(-1);
  const better = sideOf(shootOut, kicks.length) === "home" ? edge : -edge;
  return rng.chance(SCORES + better);
}

/**
 * Which kick the player takes, counting from 0. The best take one of the first five; somebody
 * who is not on the list only has to when it goes on for longer than that.
 */
export function turnFor(standing: Standing, rng: Rng): number {
  if (standing === "first") return rng.pick([0, 3, 4]);
  return standing === "second" ? rng.pick([1, 2, 3]) : rng.int(EACH, TEAM - 2);
}
