"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { SEASON_WEEKS } from "@/game/calendar";
import { RISK_LABELS } from "@/game/dice";
import { currentScene, nextWeek, submitChoice, submitTraining, weekPreview } from "@/game/game";
import { TRAINING_FOCUS, type TrainingFocusId } from "@/game/player";
import { getClub } from "@/game/world";
import { useState } from "react";
import { GamePanels } from "./GamePanelsBar";
import { useSave } from "./useSave";
import styles from "./ui.module.css";

const TIER_LABELS = {
  disaster: "Disaster",
  setback: "Setback",
  success: "Success",
  triumph: "Triumph",
} as const;

export function Play() {
  const { save, update, storageFailed } = useSave();
  const [focus, setFocus] = useState<TrainingFocusId>("technique");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const phase = save?.phase;
  const week = save?.week;

  // Move focus to the new step's heading so keyboard and screen reader users follow along.
  useEffect(() => {
    headingRef.current?.focus();
  }, [phase, week]);

  if (save === undefined)
    return (
      <main id="main" className={styles.page}>
        <p>Loading your career…</p>
      </main>
    );
  if (save === null) {
    return (
      <main id="main" className={styles.page}>
        <h1 className={styles.title}>No career found</h1>
        <p className={styles.lead}>Start a new career to begin.</p>
        <Link className={styles.button} href="/new">
          New career
        </Link>
      </main>
    );
  }

  const preview = weekPreview(save);
  const scene = currentScene(save);
  const result = save.lastResult;

  return (
    <main id="main" className={styles.page}>
      <header className={styles.bar}>
        <p className={styles.barTitle}>
          {getClub(save.clubId).name} · {preview.season}
        </p>
        <p className={styles.muted}>
          Week {Math.min(save.week, SEASON_WEEKS)} of {SEASON_WEEKS} · {preview.date}{" "}
          {preview.transferWindow ? (
            <span className={styles.badge}>Transfer window open</span>
          ) : null}
        </p>
        <div className={styles.row}>
          <GamePanels save={save} />
        </div>
      </header>

      {storageFailed ? (
        <p className={styles.error} role="alert">
          Your browser could not save this game. Progress will be lost if you close the page.
        </p>
      ) : null}

      {save.phase === "training" ? (
        <section className={styles.card} aria-labelledby="step-title">
          <h1 id="step-title" tabIndex={-1} ref={headingRef} className={styles.barTitle}>
            This week
          </h1>
          {preview.match ? (
            <p>
              <strong>{preview.match.competition}</strong> ({preview.match.round}):{" "}
              {preview.match.home} v {preview.match.away}
            </p>
          ) : (
            <p className={styles.muted}>No match this week.</p>
          )}
          <fieldset className={styles.fieldset}>
            <legend>Training focus</legend>
            {TRAINING_FOCUS.map((entry) => (
              <label key={entry.id} className={styles.choice}>
                <input
                  type="radio"
                  name="focus"
                  value={entry.id}
                  checked={focus === entry.id}
                  onChange={() => setFocus(entry.id)}
                />
                <span>{entry.label}</span>
              </label>
            ))}
          </fieldset>
          <p>
            <button
              type="button"
              className={styles.button}
              onClick={() => update(submitTraining(save, focus))}
            >
              Start the week
            </button>
          </p>
        </section>
      ) : null}

      {save.phase === "scene" && scene ? (
        <section className={styles.card} aria-labelledby="step-title">
          <h1 id="step-title" tabIndex={-1} ref={headingRef} className={styles.barTitle}>
            {scene.event.title}
          </h1>
          <p>{scene.text}</p>
          <div className={styles.stack}>
            {scene.event.options.map((option) => (
              <button
                key={option.id}
                type="button"
                className={styles.option}
                onClick={() => update(submitChoice(save, option.id))}
              >
                <span className={styles.risk}>{RISK_LABELS[option.risk]}</span>
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {save.phase === "result" && result ? (
        <section className={styles.card} aria-labelledby="step-title" aria-live="polite">
          <h1 id="step-title" tabIndex={-1} ref={headingRef} className={styles.barTitle}>
            {result.sceneTitle ?? "The week"}
          </h1>
          {result.choiceLabel ? (
            <p className={styles.muted}>You chose: {result.choiceLabel}</p>
          ) : null}
          {result.roll ? (
            <p className={styles.roll}>
              d20: {result.roll.die} {result.roll.modifier >= 0 ? "+" : "−"}{" "}
              {Math.abs(result.roll.modifier)} = {result.roll.total} against{" "}
              {result.roll.difficulty} → <strong>{TIER_LABELS[result.roll.tier]}</strong>
            </p>
          ) : null}
          <p>{result.outcomeText}</p>
          {result.changes.length > 0 ? (
            <ul className={styles.list}>
              {result.changes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          ) : null}
          <p className={styles.muted}>Training: {result.trainingNote}</p>
          {result.matches.map((match) => (
            <div key={`${match.competition}-${match.round}`} className={styles.card}>
              <h2 className={styles.barTitle}>
                {match.competition}: {match.round}
              </h2>
              <p>
                {match.home} <strong>{match.score}</strong> {match.away}
              </p>
              <p className={styles.muted}>
                {match.involvement === "injured"
                  ? "You were injured and missed the match."
                  : match.involvement === "unused"
                    ? "You were an unused substitute."
                    : `${match.involvement === "started" ? "You started" : "You came on"} (${match.minutes} min), rating ${match.rating}${match.goals ? `, ${match.goals} goal${match.goals > 1 ? "s" : ""}` : ""}${match.assists ? `, ${match.assists} assist${match.assists > 1 ? "s" : ""}` : ""}.`}
              </p>
            </div>
          ))}
          <p>
            <button type="button" className={styles.button} onClick={() => update(nextWeek(save))}>
              {save.week >= SEASON_WEEKS ? "End the season" : "Next week"}
            </button>
          </p>
        </section>
      ) : null}

      {save.phase === "done" ? (
        <section className={styles.card} aria-labelledby="step-title">
          <h1 id="step-title" tabIndex={-1} ref={headingRef} className={styles.barTitle}>
            The season is over
          </h1>
          <p>
            <Link className={styles.button} href="/season">
              See your season
            </Link>
          </p>
        </section>
      ) : null}
    </main>
  );
}
