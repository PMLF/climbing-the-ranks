import { z } from "zod";

/**
 * What a new player is told, each thing once, when it first comes up. It belongs to the
 * browser and not to a career, so that a second career does not start with lessons.
 */
export const TIPS = ["choices", "training", "energy"] as const;
export type TipId = (typeof TIPS)[number];

const KEY = "climbing-the-ranks:tips";
const learntSchema = z.array(z.string().max(20)).max(50);

/** Used when the browser keeps nothing, so that nobody is told twice in one visit. */
let memory = "[]";
const listeners = new Set<() => void>();

export function subscribeToTips(callback: () => void): () => void {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

/** What has been learnt, as it is kept. */
export function readTips(): string {
  try {
    return window.localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function parseTips(raw: string): TipId[] {
  try {
    const learnt = learntSchema.parse(JSON.parse(raw));
    return TIPS.filter((id) => learnt.includes(id));
  } catch {
    return [];
  }
}

function keep(learnt: readonly TipId[]): void {
  memory = JSON.stringify(learnt);
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    // It is still known for as long as the page is open.
  }
  for (const listener of listeners) listener();
}

export function learnTip(id: TipId): void {
  const learnt = parseTips(readTips());
  if (!learnt.includes(id)) keep([...learnt, id]);
}

export const forgetTips = (): void => keep([]);
