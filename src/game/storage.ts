import { skipRemovedScene } from "./game";
import { SAVE_VERSION, parseSave, type Save } from "./state";

/**
 * Saves live in the browser's local storage. Every read and write is wrapped, because
 * storage can be unavailable (private windows, blocked site data) and the game must
 * still start.
 */
const KEY = "climbing-the-ranks:save";
/** Imported files larger than this are refused. */
export const MAX_IMPORT_BYTES = 3_000_000;

/** Kept in memory too, so a game still works for the visit if storage is blocked. */
let memory: string | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** For `useSyncExternalStore`: calls back whenever the save changes, here or in another tab. */
export function subscribeToSave(callback: () => void): () => void {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

/** The saved text, or null if there is none. */
export function readRawSave(): string | null {
  try {
    return window.localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function parseRawSave(raw: string | null): Save | null {
  if (!raw) return null;
  try {
    const save = parseSave(JSON.parse(raw));
    return save ? skipRemovedScene(save) : null;
  } catch {
    return null;
  }
}

/** Whether a career comes from before the game had the clubs it has now. */
function isOutdated(data: unknown): boolean {
  if (typeof data !== "object" || data === null || !("version" in data)) return false;
  return typeof data.version === "number" && data.version < SAVE_VERSION;
}

/** The same, for the career this browser holds. */
export function hasOutdatedSave(raw: string | null): boolean {
  if (!raw) return false;
  try {
    return isOutdated(JSON.parse(raw));
  } catch {
    return false;
  }
}

export const OUTDATED =
  "That career is from an older version of the game, with other clubs and leagues, so it cannot go on.";

export function loadSave(): Save | null {
  return parseRawSave(readRawSave());
}

/** Returns false if the save could not be stored for later visits. */
export function storeSave(save: Save): boolean {
  memory = JSON.stringify(save);
  let stored = true;
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    stored = false;
  }
  notify();
  return stored;
}

export function clearSave(): void {
  memory = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
  notify();
}

export function exportSave(save: Save): string {
  return JSON.stringify(save, null, 2);
}

/** Checks the text of an imported file. Returns the save, or a reason it was refused. */
export function importSave(text: string): { save: Save } | { error: string } {
  if (text.length > MAX_IMPORT_BYTES) return { error: "That file is too large to be a save." };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "That file is not a valid save." };
  }
  const save = parseSave(data);
  if (!save && isOutdated(data)) return { error: OUTDATED };
  if (!save) return { error: "That file is not a save from this game, or it is damaged." };
  return { save: skipRemovedScene(save) };
}
