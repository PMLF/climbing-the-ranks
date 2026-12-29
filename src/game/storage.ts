import { skipRemovedScene } from "./game";
import { getTeam } from "./national/nations";
import { SAVE_VERSION, parseSave, type Save } from "./state";

/**
 * Saves live in the browser's local storage. Every read and write is wrapped, because
 * storage can be unavailable (private windows, blocked site data) and the game must
 * still start.
 */
const KEY = "climbing-the-ranks:save";
/** Imported files larger than this are refused. */
export const MAX_IMPORT_BYTES = 3_000_000;

/** Kept in memory too, so a game still works for the visit if storage is blocked or full. */
let memory: string | null = null;
/** Set when the last save only made it into memory, which is then ahead of what is stored. */
let onlyInMemory = false;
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
  if (onlyInMemory) return memory;
  try {
    return window.localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

/** Every team that a part of a career speaks of, by its id. */
function* teamsIn(part: unknown): Generator<string> {
  if (typeof part !== "object" || part === null) return;
  const { type, id, home, away, homeId, awayId, clubId } = part as Record<string, unknown>;
  // A report has the ids next to the names, and a fixture has nothing but the ids.
  const ids = homeId === undefined ? [home, away, clubId] : [homeId, awayId, clubId];
  if (type === "club") ids.push(id);
  for (const one of ids) if (typeof one === "string") yield one;
  for (const inside of Object.values(part)) yield* teamsIn(inside);
}

/** Whether this version of the game has every club that a career speaks of. */
function hasItsClubs(save: Save): boolean {
  try {
    for (const id of new Set([...Object.keys(save.clubStates), ...teamsIn(save)])) getTeam(id);
    return true;
  } catch {
    return false;
  }
}

/** The last text that was read, and what it held: reading a long career takes a moment. */
let lastRead: { raw: string; save: Save | null } | null = null;

export function parseRawSave(raw: string | null): Save | null {
  if (!raw) return null;
  if (lastRead?.raw === raw) return lastRead.save;
  let save: Save | null;
  try {
    const parsed = parseSave(JSON.parse(raw));
    save = parsed && hasItsClubs(parsed) ? skipRemovedScene(parsed) : null;
  } catch {
    save = null;
  }
  lastRead = { raw, save };
  return save;
}

/** Whether a career comes from before the game had the clubs it has now. */
function isOutdated(data: unknown): boolean {
  if (typeof data !== "object" || data === null || !("version" in data)) return false;
  if (typeof data.version !== "number") return false;
  if (data.version < SAVE_VERSION) return true;
  const save = parseSave(data);
  return save !== null && !hasItsClubs(save);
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

/** Whether there is something saved that this version of the game cannot make sense of. */
export function hasDamagedSave(raw: string | null): boolean {
  return Boolean(raw) && parseRawSave(raw) === null && !hasOutdatedSave(raw);
}

export const OUTDATED =
  "That career is from an older version of the game, with other clubs and leagues, so it cannot go on.";

export function loadSave(): Save | null {
  return parseRawSave(readRawSave());
}

/**
 * - `stored`: kept for later visits.
 * - `visit`: the browser would not keep it, so it only lasts for this visit.
 * - `refused`: it could not be read back, so the career stays as it was before.
 */
export type Stored = "stored" | "visit" | "refused";

export function storeSave(save: Save): Stored {
  const raw = JSON.stringify(save);
  // A save that cannot be opened again must never take the place of one that can.
  if (!parseRawSave(raw)) return "refused";
  memory = raw;
  try {
    window.localStorage.setItem(KEY, raw);
    onlyInMemory = false;
  } catch {
    onlyInMemory = true;
  }
  notify();
  return onlyInMemory ? "visit" : "stored";
}

export function clearSave(): void {
  memory = null;
  onlyInMemory = false;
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
  if (isOutdated(data)) return { error: OUTDATED };
  const save = parseSave(data);
  if (!save) return { error: "That file is not a save from this game, or it is damaged." };
  return { save: skipRemovedScene(save) };
}
