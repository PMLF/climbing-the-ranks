import { useRef } from "react";
import { createRng, type Rng } from "@/game/rng";

const fresh = () => crypto.getRandomValues(new Uint32Array(1))[0]!;

/**
 * Luck for practice. One go can take more than one aim, and what came of the first has to be the
 * same when the second is worked out, so it only changes with `next`.
 */
export function useSeed(): { rng: () => Rng; next: () => void } {
  const seed = useRef<number | null>(null);
  return {
    rng: () => createRng((seed.current ??= fresh())),
    next: () => {
      seed.current = fresh();
    },
  };
}
