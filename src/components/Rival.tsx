import type { ReactNode } from "react";
import { POSITION_GROUP } from "@/game/moments";
import { rivalry } from "@/game/sharing";
import type { Save } from "@/game/state";
import { clubStanding } from "@/game/views";
import { clubIn, getClub, leagueName, tierWords } from "@/game/world";
import { Badge } from "./ClubVisuals";
import { RivalPicture } from "./cards/RivalPicture";
import { ShareButton } from "./ShareButton";
import { ordinal } from "./ordinal";
import { Avatar, ClubLink, PersonName } from "./Profiles";
import game from "./game.module.css";
import styles from "./ui.module.css";

/** One thing both are measured by. The better side stands out. */
export function Row({
  label,
  you,
  his,
  better,
}: {
  label: string;
  you: ReactNode;
  his: ReactNode;
  better?: number;
}) {
  return (
    <tr>
      <td data-ahead={better !== undefined && better > 0}>{you}</td>
      <th scope="row">{label}</th>
      <td data-ahead={better !== undefined && better < 0}>{his}</td>
    </tr>
  );
}

function Club({ id }: { id: string }) {
  return (
    <span className={game.rivalSide}>
      <Badge club={getClub(id)} size={28} />
      <ClubLink clubId={id} badge={false} />
    </span>
  );
}

/** Won, drawn and lost against him, as a bar with the numbers in it. */
function Duels({ won, drawn, lost }: { won: number; drawn: number; lost: number }) {
  const all = won + drawn + lost;
  if (all === 0) return null;
  const parts = [
    { kind: "won", count: won },
    { kind: "drawn", count: drawn },
    { kind: "lost", count: lost },
  ];
  return (
    <p className={game.duels}>
      <span className={styles.visuallyHidden}>When you met: </span>
      {parts.map(({ kind, count }) => (
        <span key={kind} data-result={kind}>
          <strong>{count}</strong> {kind}
        </span>
      ))}
    </p>
  );
}

/** The player next to his career rival: this season, or the whole of both careers. */
export function RivalCard({ save, career = false }: { save: Save; career?: boolean }) {
  const both = rivalry(save, career);
  if (!both) return null;
  const { whole, person, you, his, hisClub, overall, higherUp } = both;
  const place = (clubId: string) => {
    const club = clubIn(save.clubStates, clubId);
    const standing = clubStanding(save, clubId);
    const position =
      standing && standing.played > 0 ? `${standing.position}${ordinal(standing.position)}, ` : "";
    return (
      <span title={leagueName(club)}>
        {position}
        {tierWords(club.division)}
      </span>
    );
  };
  const scorer = !["GK", "DEF"].includes(POSITION_GROUP[save.player.position]);
  return (
    <section className={game.rivalCard} aria-labelledby="career-rival">
      <h2 id="career-rival" className={styles.visuallyHidden}>
        You and your career rival
      </h2>
      <div className={game.rivalShare}>
        <ShareButton label="Share you and your rival" name="rival">
          <RivalPicture save={save} career={career} />
        </ShareButton>
      </div>
      <div className={game.rivalHead}>
        <span className={game.rivalSide}>
          <Avatar name={save.player.name} large />
          <strong>You</strong>
        </span>
        <span className={game.rivalSide}>
          <Avatar name={person.name} large />
          <PersonName personKey={person.key} described={false} />
        </span>
      </div>
      <table className={game.rivalTable}>
        <caption className={styles.visuallyHidden}>
          {whole ? "Your careers so far" : "This season"}
        </caption>
        <thead className={styles.visuallyHidden}>
          <tr>
            <th scope="col">You</th>
            <th scope="col">What</th>
            <th scope="col">{person.name}</th>
          </tr>
        </thead>
        <tbody>
          {whole ? null : (
            <>
              <Row label="Club" you={<Club id={save.clubId} />} his={<Club id={hisClub} />} />
              <Row label="League" you={place(save.clubId)} his={place(hisClub)} />
              <Row
                label="Overall"
                you={overall.you}
                his={overall.his}
                better={overall.you - overall.his}
              />
            </>
          )}
          <Row
            label="Games"
            you={you.appearances}
            his={his.appearances}
            better={you.appearances - his.appearances}
          />
          {scorer ? (
            <Row label="Goals" you={you.goals} his={his.goals} better={you.goals - his.goals} />
          ) : null}
          {higherUp.you + higherUp.his > 0 ? (
            <Row
              label="Seasons higher up"
              you={higherUp.you}
              his={higherUp.his}
              better={higherUp.you - higherUp.his}
            />
          ) : null}
        </tbody>
      </table>
      <Duels {...both.duels} />
    </section>
  );
}
