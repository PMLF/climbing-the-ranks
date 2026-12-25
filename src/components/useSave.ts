"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import type { Save } from "@/game/state";
import {
  hasDamagedSave,
  hasOutdatedSave,
  parseRawSave,
  readRawSave,
  storeSave,
  subscribeToSave,
  type Stored,
} from "@/game/storage";

const LOADING = "\u0000loading";

/**
 * The current save. It is `undefined` until the browser has been asked, then the save
 * or null. Changes are stored as they are made.
 */
export function useSave(): {
  save: Save | null | undefined;
  update: (next: Save) => void;
  /** What became of the last change. */
  stored: Stored;
  /** There is a career, but from a version of the game it cannot go on in. */
  outdated: boolean;
  /** There is something saved that cannot be read. This is its text, to be kept elsewhere. */
  damaged: string | null;
} {
  const raw = useSyncExternalStore(subscribeToSave, readRawSave, () => LOADING);
  const [stored, setStored] = useState<Stored>("stored");
  const save = useMemo(() => (raw === LOADING ? undefined : parseRawSave(raw)), [raw]);
  const update = useCallback((next: Save) => setStored(storeSave(next)), []);
  const outdated = save === null && hasOutdatedSave(raw);
  const damaged = save === null && hasDamagedSave(raw) ? raw : null;
  return { save, update, stored, outdated, damaged };
}
