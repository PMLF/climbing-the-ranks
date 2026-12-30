import { isCelebrated, type Honour } from "@/game/honours";
import { getTeam } from "@/game/national/nations";
import { Badge } from "./ClubVisuals";
import { Icon } from "./Icons";
import { PrizeIcon } from "./Prize";
import game from "./game.module.css";
import styles from "./ui.module.css";

/** Something won, in the story. `onWatch` shows it again, where there is a picture of it. */
export function HonourCard({ honour, onWatch }: { honour: Honour; onWatch?: () => void }) {
  const team = getTeam(honour.teamId);
  return (
    <section className={game.honour} aria-label={honour.title}>
      <span className={game.honourPrize}>
        <PrizeIcon prize={honour.prize} size={64} />
      </span>
      <div className={game.honourText}>
        <strong className={game.honourTitle}>{honour.title}</strong>
        {honour.note ? <span>{honour.note}</span> : null}
        <span className={styles.clubCell}>
          <span aria-hidden="true">
            <Badge club={team} size={18} />
          </span>
          <span className={styles.muted}>{team.name}</span>
        </span>
      </div>
      {onWatch && isCelebrated(honour) ? (
        <button type="button" className={game.honourWatch} onClick={onWatch}>
          <Icon name="play" />
          <span className={styles.visuallyHidden}>Watch it again: {honour.title}</span>
        </button>
      ) : null}
    </section>
  );
}
