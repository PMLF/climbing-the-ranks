"use client";

import { useState } from "react";
import { RISK_LABELS, type Risk, type Tier } from "@/game/dice";
import { currentScene, weekPreview } from "@/game/game";
import { matchView, momentModifier } from "@/game/matchplay";
import {
  ATTRIBUTE_NAMES,
  INTENSITIES,
  TRAINING_FOCUS,
  energyLabel,
  trainingForecast,
  xpNeeded,
  type IntensityId,
  type TrainingFocusId,
  type TrainingPlan,
} from "@/game/player";
import type { MatchReport, Save } from "@/game/state";
import { rollModifier } from "@/game/story";
import { getClub } from "@/game/world";
import { Badge, Kit } from "./ClubVisuals";
import { Meter, toneFor } from "./Meter";
import { ClubChip, ClubLink, PersonChip, Segments } from "./Profiles";
import styles from "./ui.module.css";

const TIER_LABELS: Record<Tier, string> = {
  disaster: "Disaster",
  setback: "Setback",
  success: "Success",
  triumph: "Triumph",
};

const TIER_ICONS: Record<Tier, string> = {
  disaster: "✕",
  setback: "▾",
  success: "✓",
  triumph: "★",
};

function signed(value: number): string {
  return value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
}

export function RiskChip({ risk }: { risk: Risk }) {
  const icon = risk === "safe" ? "●" : risk === "balanced" ? "◆" : "▲";
  return (
    <span className={`${styles.chip} ${styles[`risk_${risk}`]}`}>
      <span aria-hidden="true">{icon}</span> {RISK_LABELS[risk]}
    </span>
  );
}

/** The scoreboard shared by the match and its result. */
export function Scoreboard({
  homeId,
  awayId,
  playerClubId,
  score,
  caption,
}: {
  homeId: string;
  awayId: string;
  playerClubId: string;
  score: string;
  caption?: string;
}) {
  const side = (id: string) => (
    <div className={`${styles.side} ${id === playerClubId ? styles.sideYou : ""}`}>
      <Kit club={getClub(id)} size={64} />
      <ClubLink clubId={id} />
      {id === playerClubId ? <span className={styles.small}>You</span> : null}
    </div>
  );
  return (
    <div className={styles.scoreboard}>
      {side(homeId)}
      <div>
        <div className={styles.score} aria-label={`Score ${score}`}>
          {score}
        </div>
        {caption ? <div className={`${styles.muted} ${styles.small}`}>{caption}</div> : null}
      </div>
      {side(awayId)}
    </div>
  );
}

/** Step 1: the week's training plan. */
export function TrainingStep({
  save,
  onSubmit,
  headingRef,
}: {
  save: Save;
  onSubmit: (plan: TrainingPlan) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const [focus, setFocus] = useState<TrainingFocusId>("technique");
  const [intensity, setIntensity] = useState<IntensityId>("balanced");
  const preview = weekPreview(save);
  const forecast = trainingForecast(save.player, { focus, intensity });
  const focusEntry = TRAINING_FOCUS.find((entry) => entry.id === focus);
  const energyAfter = Math.max(0, Math.min(100, save.player.energy + forecast.energyChange));
  const injured = save.injuredUntil >= save.week;

  return (
    <section className={styles.card} aria-labelledby="step-title">
      <p className={styles.eyebrow}>Week {save.week}</p>
      <h1 id="step-title" tabIndex={-1} ref={headingRef} className={styles.cardTitle}>
        Plan your training
      </h1>
      {preview.match ? (
        <div className={styles.cast}>
          <ClubChip clubId={preview.match.homeId} note={preview.match.competition} />
          <span className={styles.muted} style={{ alignSelf: "center" }}>
            v
          </span>
          <ClubChip clubId={preview.match.awayId} note={preview.match.round} />
        </div>
      ) : (
        <p className={styles.muted}>No match this week.</p>
      )}
      {injured ? (
        <p className={styles.error}>
          You are injured until week {save.injuredUntil}. Rest helps you come back stronger.
        </p>
      ) : null}
      <Meter
        label={`Energy (${energyLabel(save.player.energy)})`}
        value={save.player.energy}
        max={100}
        tone={toneFor(save.player.energy)}
      />

      <fieldset className={styles.fieldset} style={{ marginTop: "var(--space-4)" }}>
        <legend>What to work on</legend>
        <div className={styles.focusGrid}>
          {TRAINING_FOCUS.map((entry) => {
            const attribute = entry.attribute;
            const value = attribute ? save.player.attributes[attribute] : null;
            return (
              <label key={entry.id} className={styles.focusCard}>
                <input
                  type="radio"
                  name="focus"
                  value={entry.id}
                  checked={focus === entry.id}
                  onChange={() => setFocus(entry.id)}
                />
                <span className={styles.focusName}>{entry.label}</span>
                {attribute && value !== null ? (
                  <Meter
                    label={`${ATTRIBUTE_NAMES[attribute]} ${value}`}
                    value={save.player.xp[attribute]}
                    max={xpNeeded(value)}
                    tone="info"
                    text="next point"
                  />
                ) : (
                  <span className={styles.muted}>Recover energy and morale</span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      {focus !== "rest" ? (
        <fieldset className={styles.fieldset} style={{ marginTop: "var(--space-3)" }}>
          <legend>How hard</legend>
          <div className={styles.focusGrid}>
            {INTENSITIES.map((entry) => (
              <label key={entry.id} className={styles.focusCard}>
                <input
                  type="radio"
                  name="intensity"
                  value={entry.id}
                  checked={intensity === entry.id}
                  onChange={() => setIntensity(entry.id)}
                />
                <span className={styles.focusName}>{entry.label}</span>
                <span className={styles.muted}>{entry.description}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <p className={styles.forecast} aria-live="polite">
        {focus === "rest"
          ? `Rest: energy ${save.player.energy} → ${energyAfter}, morale up a little.`
          : `${focusEntry?.label}: ${
              forecast.weeksToNext
                ? `about ${forecast.weeksToNext} ${forecast.weeksToNext === 1 ? "week" : "weeks"} to the next ${ATTRIBUTE_NAMES[focusEntry?.attribute ?? "pace"]} point. `
                : ""
            }Energy ${save.player.energy} → ${energyAfter}. Injury risk ${forecast.injuryPercent}%.`}
      </p>
      <p>
        <button
          type="button"
          className={styles.button}
          onClick={() => onSubmit({ focus, intensity })}
        >
          Start the week
        </button>
      </p>
    </section>
  );
}

/** Step 2: the week's scene. */
export function SceneStep({
  save,
  onChoose,
  headingRef,
}: {
  save: Save;
  onChoose: (optionId: string) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const scene = currentScene(save);
  if (!scene || !save.scene) return null;
  const cast = save.scene.cast;
  return (
    <section className={styles.card} aria-labelledby="step-title">
      <p className={styles.eyebrow}>This week&apos;s story</p>
      <h1 id="step-title" tabIndex={-1} ref={headingRef} className={styles.cardTitle}>
        {scene.event.title}
      </h1>
      <div className={styles.cast}>
        {Object.values(cast).map((key) => (
          <PersonChip key={key} save={save} personKey={key} />
        ))}
      </div>
      <p>
        <Segments segments={scene.segments} />
      </p>
      <div className={styles.stack}>
        {scene.event.options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`${styles.option} ${styles[`risk_${option.risk}`]}`}
            onClick={() => onChoose(option.id)}
          >
            <RiskChip risk={option.risk} />
            <span className={styles.optionLabel}>{option.label}</span>
            <span className={styles.optionHint}>
              Uses {ATTRIBUTE_NAMES[option.attribute]}, your bonus{" "}
              {signed(rollModifier(save, option, cast))}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

const TONE_CLASS = {
  goal: "tone_goal_line",
  concede: "tone_concede_line",
  good: "tone_good_line",
  bad: "tone_bad_line",
  neutral: "",
} as const;

const TONE_WORD = {
  goal: "Goal",
  concede: "Goal against",
  good: "Good",
  bad: "Poor",
  neutral: "",
} as const;

/** Step 3: the match, one decision at a time. */
export function MatchStep({
  save,
  onChoose,
  headingRef,
}: {
  save: Save;
  onChoose: (optionId: string) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const view = matchView(save);
  if (!view) return null;
  const { state, score, moment } = view;
  const entry = state.timeline[state.cursor];
  return (
    <section className={styles.card} aria-labelledby="step-title">
      <p className={styles.eyebrow}>
        {state.competition} · {state.round}
      </p>
      <h1 id="step-title" tabIndex={-1} ref={headingRef} className={styles.cardTitle}>
        {state.involvement === "started" ? "You are playing" : "You are on the pitch"}
      </h1>
      <Scoreboard
        homeId={state.homeId}
        awayId={state.awayId}
        playerClubId={save.clubId}
        score={`${score.home}–${score.away}`}
        caption={entry ? `${entry.minute}'` : undefined}
      />
      <ol className={styles.commentary} aria-live="polite" aria-label="Match commentary">
        {state.log.map((line, index) => (
          <li
            key={index}
            className={`${styles.line} ${TONE_CLASS[line.tone] ? styles[TONE_CLASS[line.tone]] : ""}`}
          >
            <span className={styles.minute}>{line.minute}&prime;</span>
            <span>
              {TONE_WORD[line.tone] ? <strong>{TONE_WORD[line.tone]}: </strong> : null}
              {line.text}
              {line.detail ? (
                <span className={`${styles.muted} ${styles.small}`}> ({line.detail})</span>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
      {moment && entry ? (
        <div className={`${styles.card} ${styles.moment}`}>
          <p className={styles.eyebrow}>{entry.minute}&prime; · Your moment</p>
          <h2 className={styles.cardTitle}>{moment.moment.title}</h2>
          <p>
            <Segments segments={moment.segments} />
          </p>
          <div className={styles.stack}>
            {moment.moment.options.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`${styles.option} ${styles[`risk_${option.risk}`]}`}
                onClick={() => onChoose(option.id)}
              >
                <RiskChip risk={option.risk} />
                <span className={styles.optionLabel}>{option.label}</span>
                <span className={styles.optionHint}>
                  Uses {ATTRIBUTE_NAMES[option.attribute]}, your bonus{" "}
                  {signed(momentModifier(save, option))}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ratingClass(rating: number): string {
  if (rating >= 7.5) return styles.rating_high ?? "";
  if (rating >= 6.2) return styles.rating_mid ?? "";
  return styles.rating_low ?? "";
}

function MatchSummary({ save, match }: { save: Save; match: MatchReport }) {
  const involvement =
    match.involvement === "injured"
      ? "You were injured and missed the match."
      : match.involvement === "unused"
        ? "You were an unused substitute."
        : null;
  return (
    <div className={styles.card}>
      <p className={styles.eyebrow}>
        {match.competition} · {match.round}
      </p>
      <Scoreboard
        homeId={match.homeId}
        awayId={match.awayId}
        playerClubId={save.clubId}
        score={match.score}
      />
      {involvement ? (
        <p className={styles.muted}>{involvement}</p>
      ) : (
        <p className={styles.row}>
          {match.rating !== null ? (
            <span className={`${styles.rating} ${ratingClass(match.rating)}`}>
              Rating {match.rating.toFixed(1)}
            </span>
          ) : null}
          <span>
            {match.involvement === "started" ? "Started" : "Came on"} · {match.minutes} min
            {match.goals ? ` · ${match.goals} ${match.goals > 1 ? "goals" : "goal"}` : ""}
            {match.assists ? ` · ${match.assists} ${match.assists > 1 ? "assists" : "assist"}` : ""}
          </span>
        </p>
      )}
      {match.highlights.length > 0 ? (
        <details>
          <summary>Match story</summary>
          <ul className={styles.list}>
            {match.highlights.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

/** Step 4: what happened this week. */
export function ResultStep({
  save,
  onNext,
  headingRef,
}: {
  save: Save;
  onNext: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const result = save.lastResult;
  if (!result) return null;
  const tier = result.roll?.tier;
  return (
    <section className={styles.card} aria-labelledby="step-title" aria-live="polite">
      <p className={styles.eyebrow}>Week {result.week}</p>
      <h1 id="step-title" tabIndex={-1} ref={headingRef} className={styles.cardTitle}>
        {result.sceneTitle ?? "The week"}
      </h1>
      {result.choiceLabel ? <p className={styles.muted}>You chose: {result.choiceLabel}</p> : null}
      {result.roll && tier ? (
        <div className={`${styles.rollBox} ${styles[`tier_${tier}`]}`}>
          <span className={styles.die} aria-hidden="true">
            {result.roll.die}
          </span>
          <span className={styles.rollText}>
            <span>
              d20 {result.roll.die} {signed(result.roll.modifier)} = {result.roll.total}
            </span>
            <span>against {result.roll.difficulty}</span>
          </span>
          <span className={styles.tierWord}>
            {TIER_ICONS[tier]} {TIER_LABELS[tier]}
          </span>
        </div>
      ) : null}
      <p>{result.outcomeText}</p>
      {result.changes.length > 0 ? (
        <ul className={styles.gains}>
          {result.changes.map((change) => (
            <li key={change} className={styles.chip}>
              {change}
            </li>
          ))}
        </ul>
      ) : null}
      <p className={styles.eyebrow}>Training: {result.trainingNote}</p>
      {result.trainingGains.length > 0 ? (
        <ul className={styles.gains}>
          {result.trainingGains.map((gain) => (
            <li key={gain} className={styles.gain}>
              ▲ {gain}
            </li>
          ))}
        </ul>
      ) : (
        <p className={`${styles.muted} ${styles.small}`}>
          No new attribute points this week, but the work adds up.
        </p>
      )}
      {result.matches.map((match) => (
        <MatchSummary key={`${match.competition}-${match.round}`} save={save} match={match} />
      ))}
      <p>
        <button type="button" className={styles.button} onClick={onNext}>
          {save.week >= 40 ? "End the season" : "Next week"}
        </button>
      </p>
    </section>
  );
}

export { Badge };
