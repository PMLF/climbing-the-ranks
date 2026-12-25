import { RANKED, SHORTLIST, STEPS, WORLD_PLAYER } from "@/game/ranking";
import type { FeedItem, Save } from "@/game/state";
import { Badge } from "./ClubVisuals";
import { ClubLink } from "./Profiles";
import { getClub } from "@/game/world";
import { ordinal } from "./ordinal";
import game from "./game.module.css";
import styles from "./ui.module.css";

/** Where the last finished season left the player among the best in the world. */
export function worldPlace(save: Save): string {
  const { last } = save.world;
  if (!last) return "The ranking comes out at the end of the season.";
  if (last.open) {
    return `On the shortlist of ${SHORTLIST} for ${WORLD_PLAYER} ${last.season}. The winner is named in the autumn.`;
  }
  if (last.place > RANKED) return `Outside the best ${RANKED} in ${last.season}.`;
  return `${last.place}${ordinal(last.place)} in the world in ${last.season}.`;
}

/** The steps to the top: the ones taken, the next one and the ones after that. */
export function WayToTheTop({ save }: { save: Save }) {
  const { steps, best } = save.world;
  const next = STEPS.find((step) => !steps.includes(step.id));
  return (
    <>
      <h2 className={styles.sectionTitle}>The way to the top</h2>
      <p className={styles.small}>
        {worldPlace(save)}
        {best !== null && best <= RANKED ? ` Best so far: ${best}${ordinal(best)}.` : null}
      </p>
      <ol className={styles.list}>
        {STEPS.map((step) => {
          const done = steps.includes(step.id);
          return (
            <li key={step.id} className={done || step === next ? undefined : styles.muted}>
              <span className={done ? styles.tier_success : styles.muted}>
                <span aria-hidden="true">{done ? "✓" : step === next ? "→" : "·"}</span>
                <span className={styles.visuallyHidden}>
                  {done ? "Done: " : step === next ? "Next: " : "Later: "}
                </span>
              </span>{" "}
              {step.label}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** The result of the award, in the story. */
export function RankingCard({ item }: { item: Extract<FeedItem, { type: "ranking" }> }) {
  const listed = item.top.some((entry) => entry.isYou);
  return (
    <section className={game.ranking} aria-label={`${WORLD_PLAYER} ${item.season}`}>
      <strong>
        {WORLD_PLAYER} · {item.season}
      </strong>
      <ol className={styles.list}>
        {item.top.map((entry, index) => (
          <li key={entry.name + index} className={game.rankingRow} data-you={entry.isYou}>
            <span className={styles.muted}>{index + 1}</span>
            <span>{entry.isYou ? `${entry.name} (you)` : entry.name}</span>
            <span className={styles.clubCell}>
              <span aria-hidden="true">
                <Badge club={getClub(entry.clubId)} size={18} />
              </span>
              <ClubLink clubId={entry.clubId} badge={false} />
            </span>
          </li>
        ))}
        {listed ? null : (
          <li className={game.rankingRow} data-you="true">
            <span className={styles.muted}>{item.place}</span>
            <span>You</span>
          </li>
        )}
      </ol>
    </section>
  );
}
