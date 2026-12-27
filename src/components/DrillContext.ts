import { createContext } from "react";

/** Set when what is practised is the week's drill, which ends after a few goes. */
export const DrillContext = createContext<{
  goes: number;
  onDone: (good: number) => void;
} | null>(null);
