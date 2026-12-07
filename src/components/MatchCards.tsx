import type { MatchReport, Save } from "@/game/state";
import { getClub } from "@/game/world";
import { Kit } from "./ClubVisuals";
import { ClubLink } from "./Profiles";
import styles from "./ui.module.css";

/** Two kits, two names and a score (or "v" before kick-off). */
export function Scoreboard({
  homeId,
  awayId,
  playerClubId,
  score,
  notes,
}: {
  homeId: string;
  awayId: string;
  playerClubId: string;
  score: string;
  notes?: Record<string, string>;
}) {
  const side = (id: string) => (
    <div className={`${styles.side} ${id === playerClubId ? styles.sideYou : ""}`}>
      <Kit club={getClub(id)} size={56} />
      <ClubLink clubId={id} />
      {notes?.[id] ? <span className={`${styles.muted} ${styles.small}`}>{notes[id]}</span> : null}
    </div>
  );
  return (
    <div className={styles.scoreboard}>
      {side(homeId)}
      <div className={styles.score}>{score}</div>
      {side(awayId)}
    </div>
  );
}

function ratingClass(rating: number): string {
  if (rating >= 7.5) return styles.rating_high ?? "";
  if (rating >= 6.2) return styles.rating_mid ?? "";
  return styles.rating_low ?? "";
}

/** The finished match, as it appears in the story. */
export function MatchSummary({ save, match }: { save: Save; match: MatchReport }) {
  const absent =
    match.involvement === "injured"
      ? "You were injured and missed the match."
      : match.involvement === "unused"
        ? "You were an unused substitute."
        : null;
  return (
    <div className={styles.card}>
      <p className={styles.eyebrow}>
        Full time · {match.competition} · {match.round}
      </p>
      <Scoreboard
        homeId={match.homeId}
        awayId={match.awayId}
        playerClubId={save.clubId}
        score={match.score}
      />
      {absent ? (
        <p className={styles.muted}>{absent}</p>
      ) : (
        <p className={styles.row}>
          {match.rating !== null ? (
            <span className={`${styles.rating} ${ratingClass(match.rating)}`}>
              Rating {match.rating.toFixed(1)}
            </span>
          ) : null}
          <span>
            {match.involvement === "started" ? "Started" : "Came on"} · {match.minutes} min
            {match.goals ? ` · ${match.goals} ${match.goals > 1 ? "goals" : "goal"}` : ""}
            {match.assists ? ` · ${match.assists} ${match.assists > 1 ? "assists" : "assist"}` : ""}
          </span>
        </p>
      )}
      {match.highlights.length > 0 ? (
        <details>
          <summary>Match story</summary>
          <ul className={styles.list}>
            {match.highlights.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
