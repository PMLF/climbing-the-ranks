"use client";

import Link from "next/link";
import { seasonSummary } from "@/game/game";
import { getClub } from "@/game/world";
import { Badge, Kit } from "./ClubVisuals";
import { useSave } from "./useSave";
import { PlayerCard } from "./Sidebar";
import styles from "./ui.module.css";

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

export function SeasonEnd() {
  const { save } = useSave();
  if (save === undefined)
    return (
      <main id="main" className={styles.page}>
        <p>Loading…</p>
      </main>
    );
  if (!save || save.phase !== "done") {
    return (
      <main id="main" className={styles.page}>
        <h1 className={styles.title}>Season not finished</h1>
        <p>
          <Link href="/play">Back to your career</Link>
        </p>
      </main>
    );
  }
  const summary = seasonSummary(save);
  const average =
    save.stats.rated > 0 ? (save.stats.ratingTotal / save.stats.rated).toFixed(2) : "–";
  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>Season {summary.season}</h1>
      <p className={`${styles.lead} ${styles.clubCell}`}>
        <Badge club={getClub(save.clubId)} size={40} />{" "}
        <Kit club={getClub(save.clubId)} size={40} /> {getClub(save.clubId).name}
      </p>
      <section className={styles.card} aria-labelledby="team">
        <h2 id="team">Your club</h2>
        <ul className={styles.list}>
          <li>
            {summary.divisionName}: {ordinal(summary.position)} of {summary.clubs}, {summary.points}{" "}
            points
          </li>
          <li>
            {summary.cup.name}: {summary.cup.result}
          </li>
          {summary.continental ? (
            <li>
              {summary.continental.name}: {summary.continental.result}
            </li>
          ) : (
            <li>Not in a continental competition this season</li>
          )}
        </ul>
      </section>
      <section className={styles.card} aria-labelledby="you">
        <h2 id="you">You</h2>
        <p>
          {save.stats.appearances} appearances ({save.stats.starts} starts), {save.stats.goals}{" "}
          goals, {save.stats.assists} assists, average rating {average}.
        </p>
        {save.trophies.length > 0 ? (
          <ul className={styles.list}>
            {save.trophies.map((t) => (
              <li key={`${t.season}-${t.name}`}>{t.name}</li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No trophies this season.</p>
        )}
        <details>
          <summary>Your player in full</summary>
          <PlayerCard save={save} />
        </details>
      </section>
      <p className={styles.muted}>
        The career continues in a later version. For now, start a new career to see a different
        story.
      </p>
      <p>
        <Link className={styles.button} href="/new">
          New career
        </Link>
      </p>
    </main>
  );
}
