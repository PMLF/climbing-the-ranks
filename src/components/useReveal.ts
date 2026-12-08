"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Save } from "@/game/state";

/** The pause before each new entry of the story appears. */
export const REVEAL_MS = 550;

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribe(callback: () => void): () => void {
  const query = window.matchMedia?.(REDUCED);
  query?.addEventListener("change", callback);
  return () => query?.removeEventListener("change", callback);
}

const wantsLessMotion = () => window.matchMedia?.(REDUCED).matches ?? false;

/**
 * Lets what follows a decision arrive one entry at a time. Nothing is held back when a
 * career is first opened, or for anyone who asks for reduced motion.
 */
export function useReveal(save: Save | null | undefined) {
  const total = save?.feedTotal ?? 0;
  const career = save?.seed;
  const reduced = useSyncExternalStore(subscribe, wantsLessMotion, () => false);
  const [state, setState] = useState({ career, shown: total });

  // A different (or newly loaded) career starts fully shown.
  if (state.career !== career) setState({ career, shown: total });

  const shown = state.career === career ? state.shown : total;
  const hidden = reduced ? 0 : Math.max(0, total - shown);

  useEffect(() => {
    if (hidden === 0) return;
    const timer = window.setTimeout(() => setState({ career, shown: shown + 1 }), REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [hidden, shown, career]);

  const revealAll = useCallback(() => setState({ career, shown: total }), [career, total]);
  return { hidden, revealing: hidden > 0, revealAll };
}
