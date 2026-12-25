"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import type { Save } from "@/game/state";
import {
  hasOutdatedSave,
  parseRawSave,
  readRawSave,
  storeSave,
  subscribeToSave,
} from "@/game/storage";

const LOADING = "\u0000loading";

/**
 * The current save. It is `undefined` until the browser has been asked, then the save
 * or null. Changes are stored as they are made.
 */
export function useSave(): {
  save: Save | null | undefined;
  update: (next: Save) => void;
  storageFailed: boolean;
  /** There is a career, but from a version of the game it cannot go on in. */
  outdated: boolean;
} {
  const raw = useSyncExternalStore(subscribeToSave, readRawSave, () => LOADING);
  const [storageFailed, setStorageFailed] = useState(false);
  const save = useMemo(() => (raw === LOADING ? undefined : parseRawSave(raw)), [raw]);
  const update = useCallback((next: Save) => setStorageFailed(!storeSave(next)), []);
  const outdated = save === null && hasOutdatedSave(raw);
  return { save, update, storageFailed, outdated };
}
