"use client";

import { missingFor, SET_PIECE_NAMES, SET_PIECES, STANDING_NAMES } from "@/game/takers";
import { canHire, contractOf, euros, HELP, HELP_IDS, yearsLeft } from "@/game/contracts";
import { AREAS, banNote } from "@/game/discipline";
import { setHelp } from "@/game/game";
import { ARMBAND_NAMES, armbandOf, missingForArmband } from "@/game/captaincy";
import { prizeOf, type Prize } from "@/game/honours";
import { MONTH_AWARD } from "@/game/monthly";
import { seasonLabel } from "@/game/calendar";
import { nationalView } from "@/game/national/view";
import type { Zone } from "@/game/season";
import {
  competitionRuns,
  headlines,
  leagueTable,
  playedThrough,
  type StandingRow,
} from "@/game/views";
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
import { getClub, tierWords } from "@/game/world";
import { Badge, Kit } from "./ClubVisuals";
import { PrizeIcon } from "./Prize";
import { shirtOf } from "@/game/shirts";
import { Bar, Meter, toneFor } from "./Meter";
import { ordinal } from "./ordinal";
import { ClubLink, PersonName, PersonRow } from "./Profiles";
import { WayToTheTop } from "./World";
import { RivalCard } from "./Rival";
import styles from "./ui.module.css";

function levelClass(value: number): string {
  if (value >= 14) return styles.tier_success ?? "";
  if (value <= 7) return styles.muted ?? "";
  return "";
}

/** What the next step up still asks for. */
function Needs({ what }: { what: string[] }) {
  if (what.length === 0) return null;
  return <span className={`${styles.needs} ${styles.small}`}>Needs {what.join(", ")}</span>;
}

/** The player's place among those who take penalties and free kicks, and what is missing. */
function SetPieces({ save }: { save: Save }) {
  return (
    <>
      <h2 className={styles.sectionTitle}>Set pieces</h2>
      <dl className={styles.facts}>
        {SET_PIECES.map((piece) => (
          <div key={piece} style={{ display: "contents" }}>
            <dt>{SET_PIECE_NAMES[piece]}</dt>
            <dd>
              {STANDING_NAMES[save.takers[piece]]}
              <Needs what={missingFor(save, piece)} />
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

type Update = (next: Save) => void;

/** What the player earns and until when, and the people he can pay with it. */
function ContractFacts({ save, update }: { save: Save; update?: Update }) {
  const { wage, until } = contractOf(save);
  const left = yearsLeft(save);
  return (
    <>
      <h2 className={styles.sectionTitle}>Contract</h2>
      <dl className={styles.facts}>
        <dt>Wage</dt>
        <dd>{euros(wage)} a week</dd>
        <dt>Until</dt>
        <dd>
          {until}
          {left <= 0 ? " · ends this summer" : ""}
        </dd>
        {save.loan ? (
          <>
            <dt>On loan from</dt>
            <dd>{getClub(save.loan).name}</dd>
          </>
        ) : null}
        <dt>Savings</dt>
        <dd>{euros(save.savings)}</dd>
      </dl>
      {update ? (
        <ul className={styles.list}>
          {HELP_IDS.map((id) => {
            const { name, cost, does } = HELP[id];
            const hired = save.help.includes(id);
            const possible = hired || canHire(save, id);
            const action = hired ? "Let go" : possible ? "Hire" : `Needs ${euros(cost * 4)} saved`;
            return (
              <li key={id}>
                <strong>{name}</strong>
                <div className={`${styles.muted} ${styles.small}`}>
                  {euros(cost)} a week. {does}.
                </div>
                <button
                  type="button"
                  className={styles.buttonSecondary}
                  aria-label={`${action}: ${name}`}
                  disabled={!possible}
                  onClick={() => update(setHelp(save, id, !hired))}
                >
                  {action}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </>
  );
}

/** Whether the player leads the team, and what is still missing. */
function ArmbandFacts({ save }: { save: Save }) {
  const armband = armbandOf(save);
  const missing = missingForArmband(save);
  return (
    <>
      <h2 className={styles.sectionTitle}>Armband</h2>
      <p>
        {ARMBAND_NAMES[armband]}
        <Needs what={missing} />
      </p>
    </>
  );
}

/** The honours, with a prize won month after month told once. */
function honours(trophies: Save["trophies"]): { key: string; prize: Prize; text: string }[] {
  const monthly = trophies.filter(({ name }) => name.startsWith(MONTH_AWARD));
  const rest = trophies.filter((trophy) => !monthly.includes(trophy));
  return [
    ...rest.map((trophy) => ({
      key: `${trophy.season}-${trophy.name}`,
      prize: prizeOf(trophy),
      text: trophy.name,
    })),
    ...(monthly.length > 0
      ? [
          {
            key: MONTH_AWARD,
            prize: "star" as const,
            text: `${MONTH_AWARD}${monthly.length > 1 ? `, ${monthly.length} times` : ""}`,
          },
        ]
      : []),
  ];
}

/** The season in four numbers. */
export function SeasonTiles({ stats }: { stats: Save["stats"] }) {
  const tiles = [
    ["Matches", stats.appearances],
    ["Goals", stats.goals],
    ["Assists", stats.assists],
    ["Rating", stats.rated > 0 ? (stats.ratingTotal / stats.rated).toFixed(2) : "–"],
  ] as const;
  return (
    <dl className={styles.tiles}>
      {tiles.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Who the player is, how they feel, what they can do and what they have done. */
export function PlayerCard({ save, update }: { save: Save; update?: Update }) {
  const { player, stats } = save;
  const background = BACKGROUNDS.find((entry) => entry.id === player.backgroundId)?.label;
  const strength = STRENGTHS.find((entry) => entry.id === player.strengthId)?.label;
  const bans = AREAS.flatMap((area) => banNote(save, area) ?? []);
  const flaw = FLAWS.find((entry) => entry.id === player.flawId)?.label;
  return (
    <section aria-label="Your player">
      <div className={styles.profileHead} style={{ marginTop: 0 }}>
        <Kit club={getClub(save.clubId)} number={shirtOf(save)} size={52} />
        <div className={styles.personText}>
          <strong className={styles.ownName}>{player.name}</strong>
          <span className={`${styles.muted} ${styles.small}`}>
            {POSITION_NAMES[player.position]} · {player.age} · {player.nationality}
          </span>
        </div>
        <span className={styles.overall}>
          <strong>{overallRating(player)}</strong> Overall
        </span>
      </div>

      <h2 className={styles.visuallyHidden}>Season {seasonLabel(save.startYear)}</h2>
      <SeasonTiles stats={stats} />

      <h2 className={styles.sectionTitle}>Condition</h2>
      <Meter
        icon="energy"
        label="Energy"
        value={player.energy}
        max={100}
        tone={toneFor(player.energy)}
        text={energyLabel(player.energy)}
      />
      <Meter
        icon="happy"
        label="Morale"
        value={player.morale}
        max={100}
        tone={toneFor(player.morale)}
      />
      <Meter icon="star" label="Reputation" value={player.reputation} max={100} tone="gold" />
      <Meter
        icon="up"
        label="Form"
        value={player.form + 5}
        max={10}
        tone={player.form >= 1 ? "good" : player.form <= -1 ? "bad" : "info"}
        text={player.form > 0 ? `+${player.form}` : `${player.form}`}
      />

      <h2 className={styles.sectionTitle}>Attributes</h2>
      <dl className={`${styles.facts} ${styles.two}`}>
        {ATTRIBUTES.map((attribute) => (
          <div key={attribute} style={{ display: "contents" }}>
            <dt>{ATTRIBUTE_NAMES[attribute]}</dt>
            <dd>
              <span className={`${styles.level} ${levelClass(player.attributes[attribute])}`}>
                {player.attributes[attribute]}
              </span>
              <Bar value={player.attributes[attribute] * 5} />
            </dd>
          </div>
        ))}
      </dl>

      {bans.map((line) => (
        <p key={line}>{line}.</p>
      ))}

      <ContractFacts save={save} update={update} />

      <ArmbandFacts save={save} />

      {player.position === "GK" ? null : <SetPieces save={save} />}

      <WayToTheTop save={save} />

      {save.history.length > 0 ? (
        <>
          <h2 className={styles.sectionTitle}>Past seasons</h2>
          <ul className={styles.list}>
            {[...save.history].reverse().map((year) => (
              <li key={year.season}>
                <span className={styles.clubCell}>
                  <Badge club={getClub(year.clubId)} size={18} /> {year.season}
                  {year.loan ? " (loan)" : ""}
                </span>
                <div className={`${styles.muted} ${styles.small}`}>
                  {year.position}
                  {ordinal(year.position)} in the {tierWords(year.division)} · {year.appearances}{" "}
                  apps, {year.goals} goals, {year.assists} assists
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h2 className={styles.sectionTitle}>Career</h2>
      <ul className={styles.list}>
        {save.clubs.map((spell) => (
          <li key={`${spell.clubId}-${spell.fromWeek}`}>
            <span className={styles.clubCell}>
              <Badge club={getClub(spell.clubId)} size={20} /> {getClub(spell.clubId).name}
              {spell.loan ? " (loan)" : ""}
            </span>
          </li>
        ))}
        {honours(save.trophies).map(({ key, prize, text }) => (
          <li key={key}>
            <span className={styles.clubCell}>
              <PrizeIcon prize={prize} size={24} /> {text}
            </span>
          </li>
        ))}
      </ul>
      <p className={`${styles.muted} ${styles.small}`}>
        {background} · {strength} · Flaw: {flaw}
      </p>
    </section>
  );
}

/** Everyone the player has met. */
export function PeopleList({ save }: { save: Save }) {
  // The career rival has a place of his own, above everybody else.
  const people = Object.values(save.people).filter(({ role }) => role !== "peer");
  const here = people.filter(
    (person) => person.status !== "retired" && (!person.clubId || person.clubId === save.clubId),
  );
  const past = people.filter((person) => !here.includes(person));
  return (
    <section aria-label="People you know">
      <RivalCard save={save} />
      {here.length === 0 ? <p className={styles.muted}>You have not met anyone yet.</p> : null}
      {here.map((person) => (
        <PersonRow key={person.key} save={save} personKey={person.key} />
      ))}
      {past.length > 0 ? (
        <>
          <h2 className={styles.sectionTitle} style={{ marginTop: "var(--space-6)" }}>
            From your past
          </h2>
          <ul className={styles.list}>
            {past.map((person) => (
              <li key={person.key}>
                <PersonName personKey={person.key} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

const ZONE_WORDS: Record<Exclude<Zone, null>, string> = {
  champion: "League title",
  champions: "Champions Cup",
  europa: "Europa Cup",
  conference: "Conference Cup",
  promotion: "Promotion",
  playoff: "Promotion play-off",
  phase: "Promotion phase",
  playout: "Survival play-off",
  relegation: "Relegation",
};

function Standings({
  caption,
  rows,
  words,
}: {
  caption: string;
  rows: StandingRow[];
  words: Partial<Record<Exclude<Zone, null>, string>>;
}) {
  const zones = [...new Set(rows.map((row) => row.zone))].filter((zone) => zone !== null);
  return (
    <>
      <table className={styles.table}>
        <caption className={styles.visuallyHidden}>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Team</th>
            <th scope="col">P</th>
            <th scope="col">GD</th>
            <th scope="col">Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={row.clubId}
              className={`${row.isYou ? styles.you : ""} ${row.zone ? styles[`zone_${row.zone}`] : ""}`}
            >
              <th scope="row">
                <span className={styles.clubCell}>
                  <span className={styles.rowNumber}>{index + 1}</span>
                  <ClubLink clubId={row.clubId} />
                  {row.isYou ? <span className={styles.visuallyHidden}> (your team)</span> : null}
                  {row.zone ? (
                    <span className={styles.visuallyHidden}>, {words[row.zone]}</span>
                  ) : null}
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
      <ul className={styles.legend} aria-hidden="true">
        {zones.map((zone) => (
          <li key={zone} className={styles[`zone_${zone}`]}>
            <span className={styles.swatch} />
            {words[zone]}
          </li>
        ))}
      </ul>
    </>
  );
}

export function LeagueTable({ save }: { save: Save }) {
  const table = leagueTable(save);
  return (
    <section aria-label="League table">
      <h2 className={styles.sectionTitle}>{table.name}</h2>
      <Standings caption={table.name} rows={table.rows} words={ZONE_WORDS} />
    </section>
  );
}

/** In a European league phase the places mean different things. */
const PHASE_WORDS = {
  champions: "Straight to the last 16",
  playoff: "Play-off",
  relegation: "Out",
};

export function CupRuns({ save }: { save: Save }) {
  return (
    <section aria-label="Cups">
      {competitionRuns(save).map((run) => (
        <div key={run.id}>
          <h2 className={styles.sectionTitle}>{run.name}</h2>
          <span className={styles.chip}>{run.status}</span>
          {run.table ? (
            <Standings caption={`${run.name} league phase`} rows={run.table} words={PHASE_WORDS} />
          ) : null}
          <ul className={styles.list}>
            {run.matches.map((match) => (
              <li key={match.round}>
                <div className={`${styles.muted} ${styles.small}`}>{match.round}</div>
                {match.text}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

const HONOURS: Record<"playing" | "qualified" | "out", string> = {
  playing: "Still in it",
  qualified: "Qualified",
  out: "Did not qualify",
};

/** The player's country: whether they would be called up and why, and how the team is doing. */
export function NationalTeam({ save }: { save: Save }) {
  const view = nationalView(save);
  const { caps, goals, assists } = save.national;
  return (
    <section aria-label="National team">
      <h2 className={styles.sectionTitle}>
        <span className={styles.clubCell}>
          <Badge club={view.nation} size={20} /> {view.nation.name}
        </span>
      </h2>
      <span className={view.called ? styles.chipAccent : styles.chip}>
        {view.away ? "With the squad" : view.called ? "In the manager’s plans" : "Not in the squad"}
      </span>
      <dl className={styles.facts}>
        <dt>Caps</dt>
        <dd>{caps}</dd>
        <dt>Goals</dt>
        <dd>{goals}</dd>
        <dt>Assists</dt>
        <dd>{assists}</dd>
      </dl>

      <h2 className={styles.sectionTitle}>What the manager looks at</h2>
      <ul className={styles.list}>
        {view.criteria.map((criterion) => (
          <li key={criterion.id}>
            <span className={criterion.ok ? styles.tier_success : styles.tier_disaster}>
              <span aria-hidden="true">{criterion.ok ? "✓" : "✗"}</span>
              <span className={styles.visuallyHidden}>{criterion.ok ? "Yes: " : "Not yet: "}</span>
            </span>{" "}
            {criterion.label}
            <div className={`${styles.muted} ${styles.small}`}>{criterion.detail}</div>
          </li>
        ))}
      </ul>
      {view.next ? <p className={`${styles.muted} ${styles.small}`}>{view.next}</p> : null}

      <h2 className={styles.sectionTitle}>{view.group.name}</h2>
      {view.group.status ? <span className={styles.chip}>{HONOURS[view.group.status]}</span> : null}
      <Standings caption={view.group.name} rows={view.group.rows} words={{}} />
      {view.matches.length > 0 ? (
        <ul className={styles.list}>
          {view.matches.map((match) => (
            <li key={match.id}>
              <div className={`${styles.muted} ${styles.small}`}>{match.round}</div>
              {match.text}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function News({ save }: { save: Save }) {
  const week = playedThrough(save);
  const lines = save.preseason === null ? headlines(save, week) : [];
  const recent = [...save.journal].reverse().slice(0, 8);
  return (
    <section aria-label="News">
      <h2 className={styles.sectionTitle}>Around the world</h2>
      {lines.length === 0 ? (
        <p className={styles.muted}>Nothing yet.</p>
      ) : (
        <ul className={styles.list}>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {save.worldNews.length > 0 ? (
        <>
          <h2 className={styles.sectionTitle}>Managers</h2>
          <ul className={styles.list}>
            {save.worldNews.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      ) : null}
      {recent.length > 0 ? (
        <>
          <h2 className={styles.sectionTitle}>Your diary</h2>
          <ul className={styles.list}>
            {recent.map((entry, index) => (
              <li key={`${entry.week}-${index}`}>{entry.text}</li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
