import type { Loose } from "@/game/pitch/rebound";
import type { Result } from "./TimedGame";

/** What to say about it, once a ball that came back has been dealt with. */
export function describeAll(first: Result, loose: Loose | null): Result {
  if (!loose) return first;
  const { rebound, second } = loose;
  if (rebound.who === "marker") return { ...first, words: "Cleared" };
  if (second?.flight?.result !== "goal") return { ...first, words: "Rebound missed" };
  return { words: rebound.who === "player" ? "Goal, second time!" : "He puts it in!", good: true };
}
