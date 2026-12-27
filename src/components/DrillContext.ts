import { createContext } from "react";

/** Set when what is practised is the week's drill, which is played once. */
export const DrillContext = createContext<{
  /** Closes it and gets on with the week. */
  onDone: (good: boolean) => void;
  /** Set while trying things out: plays it afresh. */
  onRetry?: () => void;
} | null>(null);
