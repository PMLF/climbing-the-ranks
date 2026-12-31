"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { challengeLink, readChallenge, scoreOf, type Challenge } from "@/game/challenge";
import { POSITION_NAMES } from "@/game/player";
import type { Save } from "@/game/state";
import { getClub } from "@/game/world";
import { SITE_URL } from "@/lib/site";
import { Badge } from "./ClubVisuals";
import { Icon } from "./Icons";
import { Row } from "./Rival";
import { shareLink } from "./share";
import game from "./game.module.css";
import styles from "./ui.module.css";

function onHash(changed: () => void): () => void {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
}

/** The challenge in the address, if this page was opened from one. */
export function useChallenge(): Challenge | null {
  const hash = useSyncExternalStore(
    onHash,
    () => window.location.hash,
    () => "",
  );
  return useMemo(() => readChallenge(hash), [hash]);
}

const counted = (count: number, one: string) => `${count} ${count === 1 ? one : `${one}s`}`;

/** Before it starts: where, as what, and what there is to beat. */
export function ChallengeIntro({ challenge }: { challenge: Challenge }) {
  const { score, clubId, position } = challenge;
  const club = getClub(clubId);
  return (
    <section className={styles.card} aria-labelledby="challenge">
      <h2 id="challenge" className={styles.clubCell}>
        <Icon name="challenge" /> A friend challenges you
      </h2>
      <p className={styles.clubCell}>
        <Badge club={club} size={40} />
        <span>
          Same club, same luck: {club.name}, as a {POSITION_NAMES[position].toLowerCase()}.
        </span>
      </p>
      <p>
        <strong>To beat:</strong> {counted(score.honours, "honour")}, {counted(score.goals, "goal")}{" "}
        and {score.overall} overall in {counted(score.seasons, "season")}.
      </p>
    </section>
  );
}

/** How a career compares with the one it was challenged by. */
export function ChallengeCard({ save }: { save: Save }) {
  const { challenge } = save;
  if (!challenge) return null;
  const you = scoreOf(save);
  const rows = [
    { label: "Honours", you: you.honours, his: challenge.honours },
    { label: "Goals", you: you.goals, his: challenge.goals },
    { label: "Overall", you: you.overall, his: challenge.overall },
  ];
  return (
    <section className={styles.card} aria-labelledby="challenge">
      <h2 id="challenge">Your friend’s challenge</h2>
      <table className={game.rivalTable}>
        <thead>
          <tr>
            <th scope="col">You</th>
            <th scope="col">
              <span className={styles.visuallyHidden}>What</span>
            </th>
            <th scope="col">Your friend</th>
          </tr>
        </thead>
        <tbody>
          <Row label="Seasons" you={you.seasons} his={challenge.seasons} />
          {rows.map((row) => (
            <Row key={row.label} {...row} better={row.you - row.his} />
          ))}
        </tbody>
      </table>
    </section>
  );
}

const TOLD = {
  shared: "",
  copied: "Link copied. Send it to a friend.",
  failed: "The link could not be copied.",
} as const;

/** Sends a friend the same start, and what there is to beat. */
export function ChallengeButton({ save }: { save: Save }) {
  const [told, setTold] = useState<keyof typeof TOLD>("shared");
  async function send() {
    const url = `${SITE_URL}/new${challengeLink(save)}`;
    setTold(await shareLink(url, "Same club, same luck. Can you get further than me?"));
  }
  return (
    <>
      <button
        type="button"
        className={`${styles.buttonSecondary} ${styles.withIcon}`}
        onClick={() => void send()}
      >
        <Icon name="challenge" /> Challenge a friend
      </button>
      <span role="status" className={styles.muted}>
        {TOLD[told]}
      </span>
    </>
  );
}
