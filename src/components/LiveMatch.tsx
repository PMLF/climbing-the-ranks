"use client";

import { useEffect, useState } from "react";
import { lastMinute, matchView, skipTarget, type MatchView } from "@/game/matchplay";
import type { MatchState, Save } from "@/game/state";

/** One minute of the match takes this long on screen. */
export const MINUTE_MS = 200;

export interface Live {
  view: MatchView;
  minute: number;
  /** What has happened up to the current minute. */
  lines: MatchState["log"];
  score: { home: number; away: number };
  paused: boolean;
  running: boolean;
  atDecision: boolean;
  atFullTime: boolean;
  togglePause: () => void;
  /** Jumps ahead, or null while the player is on the pitch. */
  skip: { to: number; run: () => void } | null;
}

/** The minute the screen starts from: the last thing decided, or kick-off. */
function resumeMinute(match: MatchState): number {
  return match.log.reduce(
    (latest, line) => (line.detail ? Math.max(latest, line.minute) : latest),
    Math.max(match.ways.at(-1)?.from ?? 0, ...match.drinks),
  );
}

/**
 * Runs the match clock. The game has already worked out what happens up to the next
 * decision; this reveals it minute by minute. `held` stops the clock while something else
 * covers the match.
 */
export function useLiveMatch(save: Save | null | undefined, held: boolean): Live | null {
  const view = save?.phase === "match" ? matchView(save) : null;
  const match = view?.state;
  const fixture = match?.fixtureId ?? "";
  const [clock, setClock] = useState({ fixture: "", minute: 0 });
  const [paused, setPaused] = useState(false);

  const minute = match ? (clock.fixture === fixture ? clock.minute : resumeMinute(match)) : 0;
  const entry = view?.moment && match ? match.timeline[match.cursor] : undefined;
  const end = match ? lastMinute(match) : 90;
  const target = entry ? entry.minute : end;
  const kickedOff = match?.kickedOff ?? false;
  const running = kickedOff && !paused && !held && minute < target;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setClock({ fixture, minute: minute + 1 }), MINUTE_MS);
    return () => window.clearTimeout(timer);
  }, [running, fixture, minute]);

  if (!view || !match) return null;
  const lines = match.log.filter((line) => line.minute <= minute);
  const own = lines.filter((line) => line.tone === "goal").length;
  const theirs = lines.filter((line) => line.tone === "concede").length;
  const score =
    match.playerSide === "home" ? { home: own, away: theirs } : { home: theirs, away: own };
  const allowed = kickedOff && minute < target ? skipTarget(match, minute) : null;
  const to = allowed === null ? null : Math.min(allowed, target);
  return {
    view,
    minute,
    lines,
    score,
    paused,
    running,
    atDecision: kickedOff && Boolean(view.moment) && minute >= target,
    atFullTime: kickedOff && !view.moment && minute >= end,
    togglePause: () => setPaused((value) => !value),
    skip: to === null ? null : { to, run: () => setClock({ fixture, minute: to }) },
  };
}
