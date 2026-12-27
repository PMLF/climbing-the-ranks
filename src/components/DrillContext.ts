import { createContext, useContext } from "react";
import { PRACTICE_CAST, type Cast } from "./pitch/looks";

/** Set when what is practised is the week's drill, which is played once. */
export const DrillContext = createContext<{
  /** On the player's back. */
  number: number;
  /** Closes it and gets on with the week. */
  onDone: (good: boolean) => void;
  /** Set while trying things out: plays it afresh. */
  onRetry?: () => void;
} | null>(null);

/** Everybody at practice, the player with their own number when there is a career. */
export function usePracticeCast(number = PRACTICE_CAST.number): Cast {
  return { ...PRACTICE_CAST, number: useContext(DrillContext)?.number ?? number };
}
