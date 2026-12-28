"use client";

import { useMemo, useSyncExternalStore } from "react";
import { learnTip, parseTips, readTips, subscribeToTips, TIPS, type TipId } from "@/game/tips";

/** Nothing is shown until the browser has said what is known. */
const ALL = JSON.stringify(TIPS);

export function useTips(): { isNew: (id: TipId) => boolean; learnt: (id: TipId) => void } {
  const raw = useSyncExternalStore(subscribeToTips, readTips, () => ALL);
  const known = useMemo(() => parseTips(raw), [raw]);
  return { isNew: (id) => !known.includes(id), learnt: learnTip };
}
