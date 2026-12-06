import { seasonLabel } from "@/game/calendar";
import { headlines, leagueTable, peopleList } from "@/game/game";
import {
  ATTRIBUTES,
  ATTRIBUTE_NAMES,
  BACKGROUNDS,
  FLAWS,
  POSITION_NAMES,
  STRENGTHS,
  overallRating,
} from "@/game/player";
import { ROLE_LABELS, type Role } from "@/game/people";
import type { Save } from "@/game/state";
import { getClub } from "@/game/world";
import { Panel } from "./Panel";
import styles from "./ui.module.css";

function feeling(value: number): string {
  if (value >= 40) return "Close";
  if (value >= 15) return "Friendly";
  if (value > -15) return "Neutral";
  if (value > -40) return "Cool";
  return "Hostile";
}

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
      <p>
        <strong>{player.name}</strong>, {player.age}, {player.nationality}.{" "}
        {POSITION_NAMES[player.position]} · overall {overallRating(player)}
      </p>
      <p className={styles.muted}>
        {background} · Strength: {strength} · Flaw: {flaw}
      </p>
      <h3>Attributes</h3>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className={styles.visuallyHidden}>Attributes</caption>
          <thead>
            <tr>
              <th scope="col">Attribute</th>
              <th scope="col">Value (out of 20)</th>
            </tr>
          </thead>
          <tbody>
            {ATTRIBUTES.map((attribute) => (
              <tr key={attribute}>
                <th scope="row">{ATTRIBUTE_NAMES[attribute]}</th>
                <td>{player.attributes[attribute]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Morale {player.morale}/100 · Reputation {player.reputation}/100 · Form{" "}
        {player.form > 0 ? "+" : ""}
        {player.form}
      </p>
      <h3>Season {seasonLabel(save.startYear)}</h3>
      <p>
        {stats.appearances} appearances ({stats.starts} starts) · {stats.goals} goals ·{" "}
        {stats.assists} assists · average rating {average}
      </p>
      <h3>Career</h3>
      <ul className={styles.list}>
        {save.clubs.map((spell) => (
          <li key={`${spell.clubId}-${spell.fromWeek}`}>
            {getClub(spell.clubId).name} (from week {spell.fromWeek})
          </li>
        ))}
      </ul>
      <h3>Trophies</h3>
      {team.length === 0 ? (
        <p className={styles.muted}>No team trophies yet.</p>
      ) : (
        <ul className={styles.list}>
          {team.map((t) => (
            <li key={`${t.season}-${t.name}`}>
              {t.season}: {t.name}
            </li>
          ))}
        </ul>
      )}
      <h3>Individual awards</h3>
      {individual.length === 0 ? (
        <p className={styles.muted}>No individual awards yet.</p>
      ) : (
        <ul className={styles.list}>
          {individual.map((t) => (
            <li key={`${t.season}-${t.name}`}>
              {t.season}: {t.name}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function PeoplePanel({ save }: { save: Save }) {
  const people = peopleList(save);
  return (
    <Panel label="People" title="People you know">
      {people.length === 0 ? (
        <p className={styles.muted}>
          You have not met anyone yet. People appear as your story unfolds.
        </p>
      ) : (
        <ul className={styles.list}>
          {people.map((person) => (
            <li key={person.key}>
              <strong>{person.name}</strong>: {ROLE_LABELS[person.role as Role]}
              {person.club ? `, ${person.club}` : ""} · {feeling(person.feeling)}
              {person.here ? "" : " (from your past)"}
            </li>
          ))}
        </ul>
      )}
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
            {table.rows.map((row, index) => (
              <tr key={row.clubId} className={row.isYou ? styles.you : undefined}>
                <th scope="row">
                  {index + 1}. {row.club}
                  {row.isYou ? " (you)" : ""}
                </th>
                <td>{row.played}</td>
                <td>{row.won}</td>
                <td>{row.drawn}</td>
                <td>{row.lost}</td>
                <td>{row.goalsFor - row.goalsAgainst}</td>
                <td>{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export function NewsPanel({ save }: { save: Save }) {
  const week = save.phase === "result" ? save.week : save.week - 1;
  const lines = headlines(save, week);
  const recent = [...save.journal].reverse().slice(0, 8);
  return (
    <Panel label="News" title="News and diary">
      <h3>Around the world, week {Math.max(week, 0)}</h3>
      {lines.length === 0 ? (
        <p className={styles.muted}>Nothing to report yet.</p>
      ) : (
        <ul className={styles.list}>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <h3>Your diary</h3>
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
