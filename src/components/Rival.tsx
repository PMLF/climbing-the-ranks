import type { ReactNode } from "react";
import { POSITION_GROUP } from "@/game/moments";
import { peerClub, peerNumbers, peerOf, seasonsAbove } from "@/game/peer";
import { overallRating } from "@/game/player";
import type { Save } from "@/game/state";
import { clubStanding, playedThrough } from "@/game/views";
import { clubIn, divisionName, getClub, tierWords } from "@/game/world";
import { Badge } from "./ClubVisuals";
import { ordinal } from "./ordinal";
import { Avatar, ClubLink, PersonName } from "./Profiles";
import game from "./game.module.css";
import styles from "./ui.module.css";

/** One thing both are measured by. The better side stands out. */
function Row({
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
  const known = peerOf(save);
  if (!known) return null;
  const { peer, person } = known;
  const stopped = person.status === "retired";
  // Once he has stopped there is no season of his to look at.
  const whole = career || stopped;
  const total = (years: { appearances: number; goals: number }[]) => ({
    appearances: years.reduce((sum, year) => sum + year.appearances, 0),
    goals: years.reduce((sum, year) => sum + year.goals, 0),
  });
  const over = save.phase === "done" || save.phase === "retired";
  const now = over ? [] : [save.stats];
  const you = whole ? total([...save.history, ...now]) : save.stats;
  const hisNow = over || stopped ? [] : [peerNumbers(save, playedThrough(save))];
  const his = whole ? total([...peer.years, ...hisNow]) : peerNumbers(save, playedThrough(save));
  const hisClub = peerClub(peer);
  const place = (clubId: string) => {
    const club = clubIn(save.clubStates, clubId);
    const standing = clubStanding(save, clubId);
    const position =
      standing && standing.played > 0 ? `${standing.position}${ordinal(standing.position)}, ` : "";
    return (
      <span title={divisionName(club.country, club.division)}>
        {position}
        {tierWords(club.division)}
      </span>
    );
  };
  const yours = overallRating(save.player);
  const scorer = !["GK", "DEF"].includes(POSITION_GROUP[save.player.position]);
  const { above, of } = seasonsAbove(save);
  return (
    <section className={game.rivalCard} aria-labelledby="career-rival">
      <h2 id="career-rival" className={styles.visuallyHidden}>
        You and your career rival
      </h2>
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
              <Row label="Overall" you={yours} his={peer.level} better={yours - peer.level} />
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
          {of > 0 ? (
            <Row
              label="Seasons higher up"
              you={above}
              his={of - above}
              better={above - (of - above)}
            />
          ) : null}
        </tbody>
      </table>
      <Duels {...peer.duels} />
    </section>
  );
}
