import { useSyncExternalStore } from "react";

/**
 * Stands in for `next/navigation`. The page this is shown in has no addresses of its own, so
 * where you are is only kept in memory.
 */

let path = "/";
const listeners = new Set<() => void>();

export function go(to: string): void {
  path = to;
  window.scrollTo(0, 0);
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const usePath = (): string => useSyncExternalStore(subscribe, () => path);

const router = { push: go };
export const useRouter = () => router;
