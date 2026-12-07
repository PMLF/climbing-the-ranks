"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SEASON_WEEKS } from "@/game/calendar";
import {
  clubStanding,
  currentScene,
  nextWeek,
  submitChoice,
  submitFullTime,
  submitKickOff,
  submitMoment,
  submitTraining,
  weekPreview,
} from "@/game/game";
import { momentModifier } from "@/game/matchplay";
import { personKey, say } from "@/game/people";
import { createRng, hashSeed } from "@/game/rng";
import {
  ATTRIBUTE_NAMES,
  INTENSITIES,
  TRAINING_FOCUS,
  trainingForecast,
  xpNeeded,
  type IntensityId,
  type TrainingFocusId,
} from "@/game/player";
import type { Save } from "@/game/state";
import { rollModifier } from "@/game/story";
import { RiskChip, signed } from "./Dice";
import type { Live } from "./LiveMatch";
import { Scoreboard } from "./MatchCards";
import { PersonLink, Segments } from "./Profiles";
import game from "./game.module.css";
import styles from "./ui.module.css";

type Update = (next: Save) => void;

/** The heading of whatever is being asked now. It takes focus when the question changes. */
function Ask({ children, focusKey }: { children: string; focusKey: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [focusKey]);
  return (
    <h2 ref={ref} tabIndex={-1} className={game.composerTitle}>
      {children}
    </h2>
  );
}

function SceneReplies({ save, update }: { save: Save; update: Update }) {
  const scene = currentScene(save);
  if (!scene || !save.scene) return null;
  const cast = save.scene.cast;
  return (
    <>
      <Ask focusKey={scene.event.id}>What do you do?</Ask>
      {scene.event.options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={`${styles.option} ${styles[`risk_${option.risk}`]}`}
          onClick={() => update(submitChoice(save, option.id))}
        >
          <RiskChip risk={option.risk} />
          <span className={styles.optionLabel}>{option.label}</span>
          <span className={styles.optionHint}>
            Uses {ATTRIBUTE_NAMES[option.attribute]}, your bonus{" "}
            {signed(rollModifier(save, option, cast))}
          </span>
        </button>
      ))}
    </>
  );
}

function TrainingPlanner({ save, update }: { save: Save; update: Update }) {
  const [focus, setFocus] = useState<TrainingFocusId>("technique");
  const [intensity, setIntensity] = useState<IntensityId>("balanced");
  const forecast = trainingForecast(save.player, { focus, intensity });
  const entry = TRAINING_FOCUS.find((item) => item.id === focus);
  const energyAfter = Math.max(0, Math.min(100, save.player.energy + forecast.energyChange));
  const preview = weekPreview(save);
  return (
    <>
      <Ask focusKey={`training-${save.week}`}>Plan your training</Ask>
      <p className={`${styles.muted} ${styles.small}`} style={{ margin: 0 }}>
        {preview.match
          ? `Next: ${preview.match.home} v ${preview.match.away} (${preview.match.competition})`
          : "No match this week."}
        {save.injuredUntil >= save.week ? ` · Injured until week ${save.injuredUntil}` : ""}
      </p>
      <fieldset className={game.chips}>
        <legend>What to work on</legend>
        {TRAINING_FOCUS.map((item) => {
          const attribute = item.attribute;
          return (
            <label key={item.id} className={game.pick}>
              <input
                type="radio"
                name="focus"
                checked={focus === item.id}
                onChange={() => setFocus(item.id)}
              />
              <span className={game.pickName}>{item.label}</span>
              {attribute ? (
                <>
                  <span className={game.pickNote}>
                    {ATTRIBUTE_NAMES[attribute]} {save.player.attributes[attribute]}
                  </span>
                  <span className={game.miniBar} aria-hidden="true">
                    <span
                      style={{
                        width: `${Math.min(100, (save.player.xp[attribute] / xpNeeded(save.player.attributes[attribute])) * 100)}%`,
                      }}
                    />
                  </span>
                </>
              ) : (
                <span className={game.pickNote}>Recover energy</span>
              )}
            </label>
          );
        })}
      </fieldset>
      {focus !== "rest" ? (
        <fieldset className={game.chips} data-three>
          <legend>How hard</legend>
          {INTENSITIES.map((item) => (
            <label key={item.id} className={game.pick} title={item.description}>
              <input
                type="radio"
                name="intensity"
                checked={intensity === item.id}
                onChange={() => setIntensity(item.id)}
              />
              <span className={game.pickName}>{item.label}</span>
            </label>
          ))}
        </fieldset>
      ) : null}
      <p className={styles.forecast} aria-live="polite" style={{ margin: 0 }}>
        {focus === "rest"
          ? `Rest: energy ${save.player.energy} → ${energyAfter}, morale up a little.`
          : `${
              forecast.weeksToNext && entry?.attribute
                ? `About ${forecast.weeksToNext} ${forecast.weeksToNext === 1 ? "week" : "weeks"} to the next ${ATTRIBUTE_NAMES[entry.attribute]} point. `
                : ""
            }Energy ${save.player.energy} → ${energyAfter}. Injury risk ${forecast.injuryPercent}%.`}
      </p>
      <div className={game.act}>
        <button
          type="button"
          className={styles.button}
          onClick={() => update(submitTraining(save, { focus, intensity }))}
        >
          Start the week
        </button>
      </div>
    </>
  );
}

const ROLE_WORDS = {
  started: "You are in the starting eleven.",
  substitute: "You start on the bench.",
  unused: "You are on the bench and are not expected to play.",
  injured: "You are injured. You will watch.",
} as const;

/** The card before a match: who, where you stand, and a word from the manager. */
function MatchPreview({ save, update, live }: { save: Save; update: Update; live: Live }) {
  const { state } = live.view;
  const position = (clubId: string) => {
    const standing = clubStanding(save, clubId);
    return standing.played > 0 ? `${standing.position} of ${standing.clubs}` : "Season opener";
  };
  const key = personKey("coach", save.clubId);
  const coach = save.people[key];
  const line = coach
    ? say(
        coach,
        state.involvement === "started"
          ? "demand"
          : state.involvement === "injured"
            ? "comfort"
            : "warn",
        createRng(hashSeed(save.seed, "team-talk", state.fixtureId)),
      )
    : null;
  return (
    <div className={game.matchCard}>
      <Ask focusKey={state.fixtureId}>Match day</Ask>
      <p style={{ margin: 0 }}>
        <strong>{state.competition}</strong> · {state.round} · {weekPreview(save).date}
      </p>
      <Scoreboard
        homeId={state.homeId}
        awayId={state.awayId}
        playerClubId={save.clubId}
        score="v"
        notes={{ [state.homeId]: position(state.homeId), [state.awayId]: position(state.awayId) }}
      />
      <p style={{ margin: 0 }}>{ROLE_WORDS[state.involvement]}</p>
      {coach && line ? (
        <p style={{ margin: 0 }}>
          <PersonLink personKey={coach.key} />: “{line}”
        </p>
      ) : null}
      <button type="button" className={styles.button} onClick={() => update(submitKickOff(save))}>
        Kick off
      </button>
    </div>
  );
}

function MatchControls({ save, update, live }: { save: Save; update: Update; live: Live }) {
  const { moment, state } = live.view;
  if (!state.kickedOff) return <MatchPreview save={save} update={update} live={live} />;
  if (live.atDecision && moment) {
    const minute = state.timeline[state.cursor]?.minute ?? live.minute;
    return (
      <>
        <Ask
          focusKey={`${state.fixtureId}-${state.cursor}`}
        >{`${minute}′ · ${moment.moment.title}`}</Ask>
        <p style={{ margin: 0 }}>
          <Segments segments={moment.segments} />
        </p>
        {moment.moment.options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`${styles.option} ${styles[`risk_${option.risk}`]}`}
            onClick={() => update(submitMoment(save, option.id))}
          >
            <RiskChip risk={option.risk} />
            <span className={styles.optionLabel}>{option.label}</span>
            <span className={styles.optionHint}>
              Uses {ATTRIBUTE_NAMES[option.attribute]}, your bonus{" "}
              {signed(momentModifier(save, option))}
            </span>
          </button>
        ))}
      </>
    );
  }
  if (live.atFullTime) {
    return (
      <>
        <Ask focusKey={`${state.fixtureId}-full`}>The final whistle</Ask>
        <button
          type="button"
          className={styles.button}
          onClick={() => update(submitFullTime(save))}
        >
          Leave the pitch
        </button>
      </>
    );
  }
  return (
    <div className={styles.row}>
      <button type="button" className={styles.buttonSecondary} onClick={live.togglePause}>
        {live.paused ? "Resume" : "Pause"}
      </button>
      <button type="button" className={styles.buttonSecondary} onClick={live.skip}>
        Skip ahead
      </button>
    </div>
  );
}

/** The bottom of the chat: whatever the game is asking the player right now. */
export function Composer({
  save,
  update,
  live,
}: {
  save: Save;
  update: Update;
  live: Live | null;
}) {
  return (
    <div className={game.composer}>
      <div className={game.composerInner}>
        {save.phase === "scene" ? <SceneReplies save={save} update={update} /> : null}
        {save.phase === "training" ? <TrainingPlanner save={save} update={update} /> : null}
        {save.phase === "match" && live ? (
          <MatchControls save={save} update={update} live={live} />
        ) : null}
        {save.phase === "result" ? (
          <button type="button" className={styles.button} onClick={() => update(nextWeek(save))}>
            {save.week >= SEASON_WEEKS ? "End the season" : "Next week"}
          </button>
        ) : null}
        {save.phase === "done" ? (
          <Link className={styles.button} href="/season">
            See your season
          </Link>
        ) : null}
      </div>
    </div>
  );
}
