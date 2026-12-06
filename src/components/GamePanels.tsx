import { seasonLabel } from "@/game/calendar";
import { headlines, leagueTable } from "@/game/game";
import {
  ATTRIBUTES,
  ATTRIBUTE_NAMES,
  BACKGROUNDS,
  FLAWS,
  POSITION_NAMES,
  STRENGTHS,
  energyLabel,
  overallRating,
} from "@/game/player";
import { ROLE_LABELS, type Role } from "@/game/people";
import type { Save } from "@/game/state";
import { getClub } from "@/game/world";
import { Badge } from "./ClubVisuals";
import { Meter, toneFor } from "./Meter";
import { Panel } from "./Panel";
import { Avatar, feelingWord } from "./Profiles";
import styles from "./ui.module.css";

export function MePanel({ save }: { save: Save }) {
  const { player, stats } = save;
  const average = stats.rated > 0 ? (stats.ratingTotal / stats.rated).toFixed(2) : "–";
  const background = BACKGROUNDS.find((entry) => entry.id === player.backgroundId)?.label;
  const strength = STRENGTHS.find((entry) => entry.id === player.strengthId)?.label;
  const flaw = FLAWS.find((entry) => entry.id === player.flawId)?.label;
  const team = save.trophies.filter((trophy) => trophy.kind === "team");
  const individual = save.trophies.filter((trophy) => trophy.kind === "individual");
  return (
    <Panel label="Me" title="Your player">
      <div className={styles.profileHead}>
        <Avatar name={player.name} large />
        <div>
          <h3>{player.name}</h3>
          <p className={styles.muted}>
            {POSITION_NAMES[player.position]} · age {player.age} · {player.nationality}
          </p>
        </div>
        <span className={`${styles.rating} ${styles.rating_mid}`}>
          Overall {overallRating(player)}
        </span>
      </div>
      <p className={`${styles.muted} ${styles.small}`}>
        {background} · Strength: {strength} · Flaw: {flaw}
      </p>

      <h3 className={styles.sectionTitle}>Attributes</h3>
      <div className={styles.meterGrid}>
        {ATTRIBUTES.map((attribute) => (
          <Meter
            key={attribute}
            label={ATTRIBUTE_NAMES[attribute]}
            value={player.attributes[attribute]}
            max={20}
            tone={toneFor((player.attributes[attribute] / 20) * 100)}
            text={`${player.attributes[attribute]}`}
          />
        ))}
      </div>

      <h3 className={styles.sectionTitle}>How you are</h3>
      <div className={styles.meterGrid}>
        <Meter
          label={`Energy (${energyLabel(player.energy)})`}
          value={player.energy}
          max={100}
          tone={toneFor(player.energy)}
        />
        <Meter label="Morale" value={player.morale} max={100} tone={toneFor(player.morale)} />
        <Meter label="Reputation" value={player.reputation} max={100} tone="gold" />
        <Meter
          label="Form"
          value={player.form + 5}
          max={10}
          tone={player.form >= 1 ? "good" : player.form <= -1 ? "bad" : "info"}
          text={player.form > 0 ? `+${player.form}` : `${player.form}`}
        />
      </div>

      <h3 className={styles.sectionTitle}>Season {seasonLabel(save.startYear)}</h3>
      <p>
        {stats.appearances} appearances ({stats.starts} starts) · {stats.goals} goals ·{" "}
        {stats.assists} assists · average rating {average}
      </p>

      <h3 className={styles.sectionTitle}>Career</h3>
      <ul className={styles.list}>
        {save.clubs.map((spell) => (
          <li key={`${spell.clubId}-${spell.fromWeek}`}>
            <span className={styles.clubCell}>
              <Badge club={getClub(spell.clubId)} size={22} /> {getClub(spell.clubId).name}
            </span>{" "}
            <span className={styles.muted}>(from week {spell.fromWeek})</span>
          </li>
        ))}
      </ul>

      <h3 className={styles.sectionTitle}>Team trophies</h3>
      {team.length === 0 ? (
        <p className={styles.muted}>No team trophies yet.</p>
      ) : (
        <ul className={styles.list}>
          {team.map((t) => (
            <li key={`${t.season}-${t.name}`}>
              🏆 {t.season}: {t.name}
            </li>
          ))}
        </ul>
      )}
      <h3 className={styles.sectionTitle}>Individual awards</h3>
      {individual.length === 0 ? (
        <p className={styles.muted}>No individual awards yet.</p>
      ) : (
        <ul className={styles.list}>
          {individual.map((t) => (
            <li key={`${t.season}-${t.name}`}>
              ⭐ {t.season}: {t.name}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function PeoplePanel({ save }: { save: Save }) {
  const people = Object.values(save.people);
  return (
    <Panel label="People" title="People you know">
      {people.length === 0 ? (
        <p className={styles.muted}>
          You have not met anyone yet. People appear as your story unfolds.
        </p>
      ) : (
        <ul className={styles.stack} style={{ padding: 0, listStyle: "none" }}>
          {people.map((person) => {
            const value = save.relationships[person.key] ?? 0;
            return (
              <li key={person.key} className={styles.row}>
                <Avatar name={person.name} />
                <span>
                  <strong>{person.name}</strong>
                  <br />
                  <span className={`${styles.muted} ${styles.small}`}>
                    {ROLE_LABELS[person.role as Role]}
                    {person.clubId ? `, ${getClub(person.clubId).name}` : ""} · {feelingWord(value)}
                    {person.clubId && person.clubId !== save.clubId ? " (from your past)" : ""}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className={`${styles.muted} ${styles.small}`}>
        Tap a name in the story to see who they are.
      </p>
    </Panel>
  );
}

export function LeaguePanel({ save }: { save: Save }) {
  const table = leagueTable(save);
  return (
    <Panel label="League" title={table.name}>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className={styles.visuallyHidden}>{table.name} table</caption>
          <thead>
            <tr>
              <th scope="col">Club</th>
              <th scope="col">P</th>
              <th scope="col">W</th>
              <th scope="col">D</th>
              <th scope="col">L</th>
              <th scope="col">GD</th>
              <th scope="col">Pts</th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => {
              const zone = save.qualifiers.main.includes(row.clubId)
                ? styles.zone_cont
                : save.qualifiers.shield.includes(row.clubId)
                  ? styles.zone_shield
                  : "";
              return (
                <tr key={row.clubId} className={`${row.isYou ? styles.you : ""} ${zone}`}>
                  <th scope="row">
                    <span className={styles.clubCell}>
                      {index + 1}. <Badge club={getClub(row.clubId)} size={20} /> {row.club}
                      {row.isYou ? " (you)" : ""}
                    </span>
                  </th>
                  <td>{row.played}</td>
                  <td>{row.won}</td>
                  <td>{row.drawn}</td>
                  <td>{row.lost}</td>
                  <td>{row.goalsFor - row.goalsAgainst}</td>
                  <td>
                    <strong>{row.points}</strong>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className={`${styles.muted} ${styles.small}`}>
        Green edge: Continental Cup club. Blue edge: Continental Shield club. Tap a club in the
        story for its profile.
      </p>
    </Panel>
  );
}

export function NewsPanel({ save }: { save: Save }) {
  const week = save.phase === "result" ? save.week : save.week - 1;
  const lines = headlines(save, week);
  const recent = [...save.journal].reverse().slice(0, 8);
  return (
    <Panel label="News" title="News and diary">
      <h3 className={styles.sectionTitle}>Around the world, week {Math.max(week, 0)}</h3>
      {lines.length === 0 ? (
        <p className={styles.muted}>Nothing to report yet.</p>
      ) : (
        <ul className={styles.list}>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <h3 className={styles.sectionTitle}>Your diary</h3>
      {recent.length === 0 ? (
        <p className={styles.muted}>Your story starts here.</p>
      ) : (
        <ul className={styles.list}>
          {recent.map((entry, index) => (
            <li key={`${entry.week}-${index}`}>
              Week {entry.week}: {entry.text}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
