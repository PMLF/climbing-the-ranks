"use client";

import { useEffect, useState } from "react";
import { matchView, type MatchView } from "@/game/matchplay";
import type { MatchState, Save } from "@/game/state";
import { getClub } from "@/game/world";
import { Badge } from "./ClubVisuals";
import { PersonLink } from "./Profiles";
import game from "./game.module.css";
import styles from "./ui.module.css";

/** One minute of the match takes this long on screen. */
export const MINUTE_MS = 500;

type Line = MatchState["log"][number];

export interface Live {
  view: MatchView;
  minute: number;
  /** What has happened up to the current minute. */
  lines: Line[];
  score: { home: number; away: number };
  paused: boolean;
  running: boolean;
  atDecision: boolean;
  atFullTime: boolean;
  togglePause: () => void;
  skip: () => void;
}

/** The minute the screen starts from: the last decision made, or kick-off. */
function resumeMinute(match: MatchState): number {
  return match.log.reduce(
    (latest, line) => (line.detail ? Math.max(latest, line.minute) : latest),
    0,
  );
}

/**
 * Runs the match clock. The game has already worked out what happens up to the next
 * decision; this reveals it minute by minute.
 */
export function useLiveMatch(save: Save | null | undefined): Live | null {
  const view = save?.phase === "match" ? matchView(save) : null;
  const match = view?.state;
  const fixture = match?.fixtureId ?? "";
  const [clock, setClock] = useState({ fixture: "", minute: 0 });
  const [paused, setPaused] = useState(false);

  const minute = match ? (clock.fixture === fixture ? clock.minute : resumeMinute(match)) : 0;
  const entry = view?.moment && match ? match.timeline[match.cursor] : undefined;
  const target = entry ? entry.minute : 90;
  const kickedOff = match?.kickedOff ?? false;
  const running = kickedOff && !paused && minute < target;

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
  return {
    view,
    minute,
    lines,
    score,
    paused,
    running,
    atDecision: kickedOff && Boolean(view.moment) && minute >= target,
    atFullTime: kickedOff && !view.moment && minute >= 90,
    togglePause: () => setPaused((value) => !value),
    skip: () => setClock({ fixture, minute: target }),
  };
}

/** The scoreboard that stays above the story while the match is on. */
export function MatchBar({ live }: { live: Live }) {
  const { state } = live.view;
  const home = getClub(state.homeId);
  const away = getClub(state.awayId);
  const goals = live.lines.filter((line) => line.tone === "goal" || line.tone === "concede");
  const last = goals[goals.length - 1];
  return (
    <div className={game.matchBar}>
      <div className={game.matchBarInner}>
        <span className={game.team}>
          <Badge club={home} size={36} />
          {home.name}
        </span>
        <span className={game.liveScore}>
          <span aria-label={`Score ${live.score.home} to ${live.score.away}`}>
            {live.score.home}–{live.score.away}
          </span>
          <span className={`${game.clock} ${live.running ? game.running : ""}`}>
            {live.atFullTime ? "Full time" : `${live.minute}′`}
            {live.paused ? " (paused)" : ""}
          </span>
        </span>
        <span className={`${game.team} ${game.teamAway}`}>
          <Badge club={away} size={36} />
          {away.name}
        </span>
      </div>
      {last ? (
        // A new key restarts the three-second blink for every goal.
        <div
          key={goals.length}
          className={`${game.goalBanner} ${last.tone === "concede" ? game.against : ""}`}
        >
          GOAL{last.tone === "concede" ? " against" : "!"} {last.minute}′
        </div>
      ) : null}
    </div>
  );
}

const TONE_CLASS = {
  goal: "tone_goal_line",
  concede: "tone_concede_line",
  good: "tone_good_line",
  bad: "tone_bad_line",
  neutral: "",
} as const;

const TONE_WORD = {
  goal: "Goal",
  concede: "Goal against",
  good: "Good",
  bad: "Poor",
  neutral: "",
} as const;

/** The commentary lines, added to the story as the minutes pass. */
export function LiveLines({ live }: { live: Live }) {
  return (
    <>
      {live.lines.map((line, index) => (
        <li
          key={`live-${index}`}
          className={`${game.wide} ${styles.line} ${TONE_CLASS[line.tone] ? styles[TONE_CLASS[line.tone]] : ""}`}
        >
          <span className={styles.minute}>{line.minute}′</span>
          <span>
            {TONE_WORD[line.tone] ? <strong>{TONE_WORD[line.tone]}: </strong> : null}
            {line.speaker ? (
              <>
                <PersonLink personKey={line.speaker} />{" "}
              </>
            ) : null}
            {line.text}
            {line.detail ? (
              <span className={`${styles.muted} ${styles.small}`}> ({line.detail})</span>
            ) : null}
          </span>
        </li>
      ))}
    </>
  );
}
