"use client";

import { seasonLabel } from "@/game/calendar";
import { competitionRuns, headlines, leagueTable } from "@/game/game";
import { ROLE_LABELS, type Role } from "@/game/people";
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
import type { Save } from "@/game/state";
import { getClub } from "@/game/world";
import { Badge } from "./ClubVisuals";
import { Meter, toneFor } from "./Meter";
import { Avatar, ClubLink, PersonChip, feelingWord } from "./Profiles";
import styles from "./ui.module.css";

/** Who the player is, how they feel, what they can do and what they have done. */
export function PlayerCard({ save }: { save: Save }) {
  const { player, stats } = save;
  const average = stats.rated > 0 ? (stats.ratingTotal / stats.rated).toFixed(2) : "–";
  const background = BACKGROUNDS.find((entry) => entry.id === player.backgroundId)?.label;
  const strength = STRENGTHS.find((entry) => entry.id === player.strengthId)?.label;
  const flaw = FLAWS.find((entry) => entry.id === player.flawId)?.label;
  return (
    <section aria-label="Your player">
      <div className={styles.profileHead} style={{ marginTop: 0 }}>
        <Avatar name={player.name} large />
        <div>
          <h2 className={styles.cardTitle} style={{ margin: 0 }}>
            {player.name}
          </h2>
          <p className={`${styles.muted} ${styles.small}`} style={{ margin: 0 }}>
            {POSITION_NAMES[player.position]} · {player.age} · {player.nationality}
          </p>
          <span className={`${styles.rating} ${styles.rating_mid}`}>
            Overall {overallRating(player)}
          </span>
        </div>
      </div>
      <p className={`${styles.muted} ${styles.small}`}>
        {background} · {strength} · Flaw: {flaw}
      </p>

      <h3 className={styles.sectionTitle}>How you are</h3>
      <div className={styles.stack}>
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

      <h3 className={styles.sectionTitle}>Season {seasonLabel(save.startYear)}</h3>
      <dl className={styles.facts}>
        <dt>Appearances</dt>
        <dd>
          {stats.appearances} ({stats.starts} starts)
        </dd>
        <dt>Goals</dt>
        <dd>{stats.goals}</dd>
        <dt>Assists</dt>
        <dd>{stats.assists}</dd>
        <dt>Average rating</dt>
        <dd>{average}</dd>
      </dl>

      <h3 className={styles.sectionTitle}>Career and trophies</h3>
      <ul className={styles.list}>
        {save.clubs.map((spell) => (
          <li key={`${spell.clubId}-${spell.fromWeek}`}>
            <span className={styles.clubCell}>
              <Badge club={getClub(spell.clubId)} size={20} /> {getClub(spell.clubId).name}
            </span>
          </li>
        ))}
        {save.trophies.map((trophy) => (
          <li key={`${trophy.season}-${trophy.name}`}>
            {trophy.kind === "team" ? "🏆" : "⭐"} {trophy.name}
          </li>
        ))}
      </ul>
      {save.trophies.length === 0 ? (
        <p className={`${styles.muted} ${styles.small}`}>No trophies yet.</p>
      ) : null}
    </section>
  );
}

/** Everyone the player has met, closest circle first. */
export function PeopleList({ save }: { save: Save }) {
  const people = Object.values(save.people);
  const here = people.filter((person) => !person.clubId || person.clubId === save.clubId);
  const past = people.filter((person) => !here.includes(person));
  return (
    <section aria-label="People you know">
      <h3 className={styles.sectionTitle}>Your people</h3>
      <div className={styles.stack}>
        {here.map((person) => (
          <PersonChip key={person.key} save={save} personKey={person.key} />
        ))}
      </div>
      {here.length === 0 ? <p className={styles.muted}>You have not met anyone yet.</p> : null}
      {past.length > 0 ? (
        <>
          <h3 className={styles.sectionTitle}>From your past</h3>
          <ul className={styles.list}>
            {past.map((person) => (
              <li key={person.key}>
                {person.name}, {ROLE_LABELS[person.role as Role].toLowerCase()}
                {person.clubId ? ` at ${getClub(person.clubId).name}` : ""} ·{" "}
                {feelingWord(save.relationships[person.key] ?? 0)}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

/** The club's world: league table, cup runs, and news. */
export function ClubBoard({ save }: { save: Save }) {
  const table = leagueTable(save);
  const runs = competitionRuns(save);
  const week = save.phase === "result" ? save.week : save.week - 1;
  const lines = save.preseason === null ? headlines(save, week) : [];
  const recent = [...save.journal].reverse().slice(0, 6);
  return (
    <section aria-label="Club and competitions">
      <h3 className={styles.sectionTitle} style={{ marginTop: 0 }}>
        {table.name}
      </h3>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className={styles.visuallyHidden}>{table.name} table</caption>
          <thead>
            <tr>
              <th scope="col">Club</th>
              <th scope="col">P</th>
              <th scope="col">GD</th>
              <th scope="col">Pts</th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr
                key={row.clubId}
                className={`${row.isYou ? styles.you : ""} ${
                  save.qualifiers.main.includes(row.clubId)
                    ? styles.zone_cont
                    : save.qualifiers.shield.includes(row.clubId)
                      ? styles.zone_shield
                      : ""
                }`}
              >
                <th scope="row">
                  <span className={styles.clubCell}>
                    {index + 1}. <ClubLink clubId={row.clubId} />
                    {row.isYou ? <span className={styles.visuallyHidden}> (your club)</span> : null}
                  </span>
                </th>
                <td>{row.played}</td>
                <td>{row.goalsFor - row.goalsAgainst}</td>
                <td>
                  <strong>{row.points}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {table.rows.some((row) => save.qualifiers.main.includes(row.clubId)) ? (
        <p className={`${styles.muted} ${styles.small}`}>
          Green edge: Continental Cup club. Blue edge: Continental Shield club.
        </p>
      ) : null}

      {runs.map((run) => (
        <div key={run.name}>
          <h3 className={styles.sectionTitle}>{run.name}</h3>
          <p style={{ margin: 0 }}>
            <strong>{run.status}</strong>
          </p>
          {run.matches.length > 0 ? (
            <ul className={styles.list}>
              {run.matches.map((match) => (
                <li key={match.round}>
                  {match.round}: {match.text}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}

      <h3 className={styles.sectionTitle}>Around the world</h3>
      {lines.length === 0 ? (
        <p className={styles.muted}>The season has not started yet.</p>
      ) : (
        <ul className={styles.list}>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <h3 className={styles.sectionTitle}>Your diary</h3>
      <ul className={styles.list}>
        {recent.map((entry, index) => (
          <li key={`${entry.week}-${index}`}>{entry.text}</li>
        ))}
      </ul>
    </section>
  );
}
