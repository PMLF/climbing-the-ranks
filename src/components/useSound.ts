"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { isInternational } from "@/game/matchplay";
import type { Save } from "@/game/state";
import { ratingIn } from "@/game/world";
import type { Live } from "./LiveMatch";
import {
  cheerTold,
  hear,
  setCrowd,
  setSound,
  soundIsOn,
  subscribeToSound,
  wakeSound,
} from "./sound";

export function useSoundSetting(): { on: boolean; toggle: () => void } {
  const on = useSyncExternalStore(subscribeToSound, soundIsOn, () => true);
  return { on, toggle: () => setSound(!on) };
}

/** How full the ground is: a district pitch has a few people, and the best clubs a crowd. */
export const crowdFor = (rating: number): number =>
  Math.round(Math.max(0.15, Math.min(1, (rating - 25) / 50)) * 100) / 100;

/**
 * Goes with the match on the screen: the crowd, its goals, and the referee at both ends. While it
 * is `held` by something being played, what comes of that is not told yet.
 */
export function useMatchSound(
  save: Save | null | undefined,
  live: Live | null,
  held: boolean,
): void {
  // Any press will do, and there always is one before anything can be heard.
  useEffect(() => {
    const wake = () => wakeSound();
    document.addEventListener("click", wake);
    document.addEventListener("keydown", wake);
    return () => {
      document.removeEventListener("click", wake);
      document.removeEventListener("keydown", wake);
      setCrowd(0);
    };
  }, []);

  const state = live?.view.state;
  const playing = Boolean(state?.kickedOff && live && !live.atFullTime);
  const size =
    save && state && playing && !live!.paused
      ? isInternational(state)
        ? 1
        : crowdFor(ratingIn(save.clubStates, state.homeId))
      : 0;
  useEffect(() => setCrowd(size), [size]);

  const fixture = state?.fixtureId ?? "";
  const { home = 0, away = 0 } = live?.score ?? {};
  const before = useRef({ fixture, playing, home, away });
  useEffect(() => {
    if (held) return;
    const last = before.current;
    before.current = { fixture, playing, home, away };
    if (last.fixture !== fixture) return;
    // Those who came to see the other side are fewer.
    if (home > last.home) cheerTold(1);
    else if (away > last.away) cheerTold(0.35);
    if (playing !== last.playing) hear("whistle");
  }, [held, fixture, playing, home, away]);
}
