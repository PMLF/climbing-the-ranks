import { useCallback, useSyncExternalStore } from "react";
import { canDraw } from "./canDraw";

/**
 * Whether shots, headers, attacks, tackles and saves in matches are played in 3D or rolled for. It belongs to this browser and
 * not to the career, because it depends on the device.
 */
const KEY = "climbing-the-ranks:moments";
const ROLLED = "rolled";

let rolled: boolean | null = null;
let able: boolean | null = null;
const listeners = new Set<() => void>();

function read(): boolean {
  able ??= canDraw();
  if (rolled === null) {
    try {
      rolled = window.localStorage.getItem(KEY) === ROLLED;
    } catch {
      rolled = false;
    }
  }
  return able && !rolled;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

/** `able` is false where the browser cannot draw in 3D; the dice are then always used. */
export function useMomentChoice(): {
  in3d: boolean;
  able: boolean;
  choose: (in3d: boolean) => void;
} {
  const in3d = useSyncExternalStore(subscribe, read, () => false);
  const choose = useCallback((next: boolean) => {
    rolled = !next;
    try {
      window.localStorage.setItem(KEY, next ? "3d" : ROLLED);
    } catch {
      // It still holds for this visit.
    }
    for (const listener of listeners) listener();
  }, []);
  return { in3d, able: able ?? false, choose };
}
