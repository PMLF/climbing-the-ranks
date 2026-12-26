import { hashSeed } from "./rng";
import type { Save } from "./state";

/** Seasons before the same words may be said to the player again. */
const HEARD_REST = 8;
const lineKey = (text: string): string => hashSeed(text).toString(36);

export function wasHeard(save: Save, text: string): boolean {
  const season = save.heard[lineKey(text)];
  return season !== undefined && save.season - season < HEARD_REST;
}

export function nowHeard(draft: Save, text: string): void {
  draft.heard[lineKey(text)] = draft.season;
}
