"use client";

import { submitKickOff } from "@/game/game";
import { clubStanding, reunions } from "@/game/views";
import { isInternational, lastMinute } from "@/game/matchplay";
import { kitsFor, type Kit as Outfit } from "@/game/clubs/kits";
import { getTeam, nationOf } from "@/game/national/nations";
import { groupPlace } from "@/game/national/view";
import { facedPeer } from "@/game/peer";
import { verdictFor } from "@/game/report";
import { played } from "@/game/sharing";
import { sideOf, tally } from "@/game/shootout";
import type { MatchReport, MatchState, Save, ShootOut } from "@/game/state";
import { countryName, getClub } from "@/game/world";
import { Badge, Kit } from "./ClubVisuals";
import type { Live } from "./LiveMatch";
import { Avatar, ClubLink, PersonName } from "./Profiles";
import { Icon, MatchIcon } from "./Icons";
import { EnergyBar } from "./ApproachControls";
import { MatchPicture } from "./cards/MatchPicture";
import { ShareButton } from "./ShareButton";
import { ordinal } from "./ordinal";
import { SoundButton } from "./SoundButton";
import game from "./game.module.css";
import styles from "./ui.module.css";

type Line = MatchState["log"][number];

function Board({
  homeId,
  awayId,
  centre,
  kits = false,
  notes,
}: {
  homeId: string;
  awayId: string;
  centre: React.ReactNode;
  kits?: boolean;
  notes?: Record<string, string>;
}) {
  const worn = kitsFor(getTeam(homeId), getTeam(awayId));
  const team = (id: string, kit: Outfit) => (
    <div className={game.team}>
      {kits ? (
        <Kit club={getTeam(id)} worn={kit} size={52} />
      ) : (
        <Badge club={getTeam(id)} size={44} />
      )}
      <ClubLink clubId={id} badge={false} />
      {notes?.[id] ? <span className={`${styles.muted} ${styles.small}`}>{notes[id]}</span> : null}
    </div>
  );
  return (
    <div className={game.board}>
      {team(homeId, worn.home)}
      <div>{centre}</div>
      {team(awayId, worn.away)}
    </div>
  );
}

const ROLE_WORDS = {
  started: "Starting eleven",
  substitute: "On the bench",
  unused: "Not expected to play",
  "left-out": "Not in the squad",
  injured: "Injured",
  suspended: "Suspended",
} as const;

/** The player's part in a match, as a coloured label. */
function Role({
  involvement,
  over = false,
}: {
  involvement: MatchState["involvement"];
  over?: boolean;
}) {
  return (
    <p className={game.role} data-part={involvement}>
      {involvement === "injured" ? <Icon name="injury" size={16} /> : null}
      {over && involvement === "unused" ? "Not used" : ROLE_WORDS[involvement]}
    </p>
  );
}

/** Before kick-off: who is playing, where they stand, your part in it, and a way to start. */
function Preview({
  save,
  state,
  update,
}: {
  save: Save;
  state: MatchState;
  update: (next: Save) => void;
}) {
  const abroad = isInternational(state);
  const faced = facedPeer(save, {
    id: state.fixtureId,
    home: state.homeId,
    away: state.awayId,
  });
  const position = (clubId: string) => {
    if (abroad) return groupPlace(save, clubId);
    const standing = clubStanding(save, clubId);
    if (!standing) {
      // From another league: only a club from abroad needs a word.
      const { country } = getClub(clubId);
      return country === getClub(save.clubId).country ? "" : countryName(country);
    }
    return standing.played > 0
      ? `${standing.position}${ordinal(standing.position)}`
      : "First match";
  };
  return (
    <>
      <div className={game.matchTop}>
        <div className={game.matchMeta}>
          <span>
            {state.competition} · {state.round}
          </span>
        </div>
        <Board
          homeId={state.homeId}
          awayId={state.awayId}
          kits
          centre={<span className={game.score}>v</span>}
          notes={{ [state.homeId]: position(state.homeId), [state.awayId]: position(state.awayId) }}
        />
      </div>
      <div className={game.matchBody}>
        <Role involvement={state.involvement} />
        {abroad
          ? null
          : reunions(save, state.playerSide === "home" ? state.awayId : state.homeId).map(
              (line) => <p key={line}>{line}</p>,
            )}
        {faced ? (
          <p className={game.faces}>
            <Avatar name={faced.name} />
            <span>
              <PersonName personKey={faced.key} described={false} /> plays for them
            </span>
          </p>
        ) : null}
        {state.involvement === "started" || state.involvement === "substitute" ? (
          <EnergyBar save={save} state={state} minute={0} update={update} />
        ) : null}
        {/* A new club wants to know the number first. */}
        <button
          type="button"
          disabled={save.shirtOpen}
          className={`${styles.button} ${game.kickOff}`}
          onClick={() => update(submitKickOff(save))}
        >
          Kick off
        </button>
      </div>
    </>
  );
}

function Events({ lines }: { lines: Line[] }) {
  return (
    <ol className={game.events}>
      {lines.map((line, index) => (
        <li key={index} className={game.event}>
          <span className={game.minute}>{line.minute}′</span>
          <span className={game[`event_${line.tone}`]}>
            {line.icon ? <MatchIcon kind={line.icon} /> : null}
            {line.speaker ? (
              <>
                <PersonName personKey={line.speaker} />{" "}
              </>
            ) : null}
            {line.text}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Every kick of a shoot-out so far: a full circle for each one that went in. */
function ShootOutMarks({ state, shootOut }: { state: MatchState; shootOut: ShootOut }) {
  const goals = tally(shootOut);
  return (
    <div className={game.shootOut}>
      {(["home", "away"] as const).map((side) => {
        const { name } = getTeam(side === "home" ? state.homeId : state.awayId);
        const kicks = shootOut.kicks.filter((_, kick) => sideOf(shootOut, kick) === side);
        return (
          <div
            key={side}
            role="img"
            aria-label={`${name}: ${goals[side]} of ${kicks.length} penalties scored`}
            className={game.kicks}
          >
            <strong>{goals[side]}</strong>
            {kicks.map((scored, kick) => (
              <span key={kick} className={scored ? game.scored : game.missed} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** How far the match has gone, with a mark for every goal. The clock says the same in words. */
function Progress({ minute, end, goals }: { minute: number; end: number; goals: Line[] }) {
  return (
    <svg
      className={game.progress}
      viewBox={`0 0 ${end} 1`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect className={game.progressDone} width={minute} height="1" />
      <rect className={game.progressHalf} x={45} width="0.4" height="1" />
      {goals.map((goal, index) => (
        <rect
          key={index}
          className={goal.tone === "goal" ? game.progressOurs : game.progressTheirs}
          x={Math.max(0, goal.minute - 1)}
          width="1.4"
          height="1"
        />
      ))}
    </svg>
  );
}

/** A match of the week as one card: the preview, then the live match inside it. */
export function LiveMatchCard({
  save,
  live,
  update,
}: {
  save: Save;
  live: Live;
  update: (next: Save) => void;
}) {
  const { state } = live.view;
  if (!state.kickedOff) {
    return (
      <section className={game.match} aria-label="Match day">
        <Preview save={save} state={state} update={update} />
      </section>
    );
  }
  const goals = live.lines.filter((line) => line.tone === "goal" || line.tone === "concede");
  const last = goals[goals.length - 1];
  const penalties = live.minute >= lastMinute(state) ? state.shootOut : undefined;
  return (
    <section className={game.match} aria-label="Match">
      <div className={game.matchTop}>
        <div className={game.matchMeta}>
          <span>
            {state.competition} · {state.round}
          </span>
          {/* Both keep their space, so nothing moves when pausing or at full time. */}
          <span className={`${game.pauseGroup} ${live.atFullTime ? game.unseen : ""}`}>
            <span className={live.paused ? "" : game.unseen}>Paused</span>
            <SoundButton className={game.pause} />
            <button
              type="button"
              className={game.pause}
              aria-label={live.paused ? "Resume match" : "Pause match"}
              onClick={live.togglePause}
            >
              <Icon name={live.paused ? "play" : "pause"} size={16} />
            </button>
          </span>
        </div>
        <Board
          homeId={state.homeId}
          awayId={state.awayId}
          centre={
            <div className={game.middle}>
              <span
                // A new key makes the score jump when it changes.
                key={goals.length}
                className={`${game.score} ${goals.length > 0 ? game.scoreUp : ""}`}
                aria-label={`Score ${live.score.home} to ${live.score.away}`}
              >
                {live.score.home}–{live.score.away}
              </span>
              <span className={game.clock}>
                <span
                  className={`${game.dot} ${live.running ? game.running : ""}`}
                  aria-hidden="true"
                />
                <span data-testid="clock">
                  {live.atFullTime ? "Full time" : penalties ? "Penalties" : `${live.minute}′`}
                </span>
              </span>
            </div>
          }
        />
        {penalties ? <ShootOutMarks state={state} shootOut={penalties} /> : null}
        {/* The space is kept, so the card does not move when a goal banner comes and goes. */}
        <div className={game.goalSlot}>
          <Progress minute={live.minute} end={lastMinute(state)} goals={goals} />
          {last ? (
            // A new key restarts the three-second blink for every goal.
            <div
              key={goals.length}
              className={`${game.goal} ${last.tone === "concede" ? game.against : ""}`}
            >
              <Icon name="ball" size={20} /> GOAL{last.tone === "concede" ? " AGAINST" : ""}{" "}
              {last.minute}′
            </div>
          ) : null}
        </div>
      </div>
      <div className={game.matchBody}>
        <Events lines={live.lines} />
      </div>
    </section>
  );
}

const ratingLevel = (rating: number) => (rating >= 7 ? "good" : rating < 6 ? "bad" : "even");

/** A finished match, as it stays in the story. */
export function MatchSummary({ save, match }: { save: Save; match: MatchReport }) {
  const verdict = verdictFor(match, [
    save.clubId,
    ...save.clubs.map(({ clubId }) => clubId),
    nationOf(save.player.nationality).id,
  ]);
  const [score = match.score] = /^\d+–\d+/.exec(match.score) ?? [];
  const decided = match.score.slice(score.length).replace(/[()]/g, "").trim();
  const absent =
    match.involvement === "started" || match.involvement === "substitute"
      ? null
      : match.involvement;
  return (
    <section
      className={game.match}
      aria-label={`Full time: ${match.home} ${match.score} ${match.away}`}
    >
      <div className={game.matchBody} style={{ paddingTop: "var(--space-4)" }}>
        <div className={game.matchMeta}>
          <span>
            {match.competition} · {match.round}
          </span>
          <span className={game.pauseGroup}>
            {verdict ? (
              <strong className={`${game.verdict} ${game[`verdict_${verdict}`]}`}>{verdict}</strong>
            ) : null}
            {played(match) ? (
              <ShareButton label={`Share ${match.home} ${match.score} ${match.away}`} name="match">
                <MatchPicture save={save} match={match} verdict={verdict} />
              </ShareButton>
            ) : null}
          </span>
        </div>
        <Board
          homeId={match.homeId}
          awayId={match.awayId}
          centre={
            <div className={game.middle}>
              <span className={game.score}>{score}</span>
              {decided ? (
                <span className={`${styles.muted} ${styles.small}`}>{decided}</span>
              ) : null}
            </div>
          }
        />
        {absent ? (
          <Role involvement={absent} over />
        ) : (
          <p className={styles.row}>
            {match.rating !== null ? (
              <span className={game.rating} data-level={ratingLevel(match.rating)}>
                <span className={styles.visuallyHidden}>Rating </span>
                {match.rating.toFixed(1)}
              </span>
            ) : null}
            {match.goals ? (
              <strong className={styles.clubCell}>
                <Icon name="ball" /> {match.goals}
                <span className={styles.visuallyHidden}>
                  {match.goals > 1 ? " goals" : " goal"}
                </span>
              </strong>
            ) : null}
            {match.assists ? (
              <strong>
                {match.assists} {match.assists > 1 ? "assists" : "assist"}
              </strong>
            ) : null}
            <span className={`${styles.clubCell} ${styles.muted}`}>
              {match.involvement === "started" ? null : <MatchIcon kind="sub-on" />}
              <Icon name="clock" size={16} /> {match.minutes}′
            </span>
          </p>
        )}
        {match.events.length > 0 ? (
          <details>
            <summary>How it went</summary>
            <Events lines={match.events} />
          </details>
        ) : null}
      </div>
    </section>
  );
}
