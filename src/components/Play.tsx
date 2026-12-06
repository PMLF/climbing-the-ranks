"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { SEASON_WEEKS } from "@/game/calendar";
import { nextWeek, submitChoice, submitMoment, submitTraining, weekPreview } from "@/game/game";
import { energyLabel } from "@/game/player";
import { getClub } from "@/game/world";
import { Badge } from "./ClubVisuals";
import { GamePanels } from "./GamePanelsBar";
import { ProfileProvider } from "./Profiles";
import { MatchStep, ResultStep, SceneStep, TrainingStep } from "./WeekSteps";
import { useSave } from "./useSave";
import styles from "./ui.module.css";

export function Play() {
  const { save, update, storageFailed } = useSave();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const phase = save?.phase;
  const week = save?.week;
  const cursor = save?.match?.cursor;

  // Move focus to the new step's heading so keyboard and screen reader users follow along.
  useEffect(() => {
    if (phase !== "match") headingRef.current?.focus();
  }, [phase, week]);

  // In a match, focus moves to the next decision so it is easy to find.
  const momentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (phase === "match") momentRef.current?.scrollIntoView({ block: "nearest" });
  }, [phase, cursor]);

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

  const club = getClub(save.clubId);
  const preview = weekPreview(save);

  return (
    <ProfileProvider save={save}>
      <main id="main" className={styles.page}>
        <header className={styles.header} style={{ ["--club" as string]: club.colors.primary }}>
          <div className={styles.headerTop}>
            <Badge club={club} size={48} />
            <div>
              <p className={styles.headerName}>{club.name}</p>
              <p className={`${styles.muted} ${styles.small}`}>
                Season {preview.season} · Week {Math.min(save.week, SEASON_WEEKS)} of {SEASON_WEEKS}{" "}
                · {preview.date}{" "}
                {preview.transferWindow ? (
                  <span className={styles.badge}>Transfer window open</span>
                ) : null}
              </p>
            </div>
          </div>
          <progress
            className={styles.progress}
            value={Math.min(save.week, SEASON_WEEKS)}
            max={SEASON_WEEKS}
            aria-label="Season progress"
          />
          <p className={`${styles.muted} ${styles.small}`}>
            {save.player.name} · Energy {save.player.energy} ({energyLabel(save.player.energy)}) ·
            Morale {save.player.morale}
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
          <TrainingStep
            save={save}
            headingRef={headingRef}
            onSubmit={(plan) => update(submitTraining(save, plan))}
          />
        ) : null}
        {save.phase === "scene" ? (
          <SceneStep
            save={save}
            headingRef={headingRef}
            onChoose={(id) => update(submitChoice(save, id))}
          />
        ) : null}
        {save.phase === "match" ? (
          <div ref={momentRef}>
            <MatchStep
              save={save}
              headingRef={headingRef}
              onChoose={(id) => update(submitMoment(save, id))}
            />
          </div>
        ) : null}
        {save.phase === "result" ? (
          <ResultStep save={save} headingRef={headingRef} onNext={() => update(nextWeek(save))} />
        ) : null}
        {save.phase === "done" ? (
          <section className={styles.card} aria-labelledby="step-title">
            <h1 id="step-title" tabIndex={-1} ref={headingRef} className={styles.cardTitle}>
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
    </ProfileProvider>
  );
}
