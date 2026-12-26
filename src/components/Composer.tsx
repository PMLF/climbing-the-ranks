"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SEASON_WEEKS } from "@/game/calendar";
import {
  currentScene,
  GENERATED_SCENE,
  nextWeek,
  submitChoice,
  submitFullTime,
  submitMoment,
  submitTraining,
  weekPreview,
} from "@/game/game";
import { momentModifier } from "@/game/matchplay";
import { isPlayable, isWhole } from "@/game/moments";
import {
  ATTRIBUTE_NAMES,
  INTENSITIES,
  TRAINING_FOCUS,
  trainingForecast,
  type Attribute,
  type IntensityId,
  type TrainingFocusId,
} from "@/game/player";
import type { Save } from "@/game/state";
import { rollModifier } from "@/game/story";
import type { Risk } from "@/game/dice";
import { RiskTag, signed } from "./Dice";
import { GeneratedReplies } from "./GeneratedReplies";
import type { Live } from "./LiveMatch";
import { Segments } from "./Profiles";
import { useMomentChoice } from "./useMomentChoice";
import game from "./game.module.css";
import styles from "./ui.module.css";

type Update = (next: Save) => void;

/** A choice about to be played in 3D, with the career as it was when it came up. */
export interface Played {
  save: Save;
  optionId: string;
  title: string;
}

/** False while the story is still arriving above the question. */
const Ready = createContext(true);

/** The heading of whatever is being asked now. It takes focus when the question changes. */
function Ask({ children, focusKey }: { children: string; focusKey: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const ready = useContext(Ready);
  useEffect(() => {
    if (ready) ref.current?.focus({ preventScroll: true });
  }, [focusKey, ready]);
  return (
    <h2 ref={ref} tabIndex={-1} className={game.ask}>
      {children}
    </h2>
  );
}

function Choice({
  label,
  risk,
  attribute,
  bonus,
  note,
  onClick,
}: {
  label: string;
  risk: Risk;
  attribute: Attribute;
  bonus: number;
  note?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className={styles.option} onClick={onClick}>
      <span className={styles.optionLabel}>{label}</span>
      <span className={styles.optionHint}>
        {ATTRIBUTE_NAMES[attribute]} {signed(bonus)}
        {note ? ` · ${note}` : ""}
      </span>
      <RiskTag risk={risk} />
    </button>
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
        <Choice
          key={option.id}
          label={option.label}
          risk={option.risk}
          attribute={option.attribute}
          bonus={rollModifier(save, option, cast)}
          onClick={() => update(submitChoice(save, option.id))}
        />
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
  const matches =
    preview.matches.length > 0
      ? `This week: ${preview.matches.map((match) => `${match.home} v ${match.away}`).join(", then ")}`
      : "No match this week";
  const missed = preview.matches.filter((match) => match.suspended).length;
  const ban =
    missed === 0
      ? ""
      : missed < preview.matches.length
        ? " · you are suspended for one of them"
        : " · you are suspended";
  if (save.injuredUntil >= save.week) {
    const left = save.injuredUntil - save.week + 1;
    return (
      <>
        <Ask focusKey={`training-${save.week}`}>You are injured</Ask>
        <p className={game.note}>
          {matches} · {left === 1 ? "you should be back next week" : `${left} weeks to go`}
        </p>
        <div className={game.act}>
          <p className={game.forecast}>No training. This week is for getting better.</p>
          <button
            type="button"
            className={styles.button}
            onClick={() => update(submitTraining(save, { focus: "rest", intensity: "balanced" }))}
          >
            Start the week
          </button>
        </div>
      </>
    );
  }
  return (
    <>
      <Ask focusKey={`training-${save.week}`}>Plan your training</Ask>
      <p className={game.note}>
        {matches}
        {ban}
      </p>
      <fieldset className={game.chips}>
        <legend>Work on</legend>
        {TRAINING_FOCUS.map((item) => (
          <label key={item.id} className={game.pick}>
            <input
              type="radio"
              name="focus"
              checked={focus === item.id}
              onChange={() => setFocus(item.id)}
            />
            <span>{item.label}</span>
            {item.attribute ? (
              <span className={game.pickNote}>{save.player.attributes[item.attribute]}</span>
            ) : null}
          </label>
        ))}
      </fieldset>
      <fieldset className={game.chips} data-three disabled={focus === "rest"}>
        <legend>How hard</legend>
        {INTENSITIES.map((item) => (
          <label key={item.id} className={game.pick} title={item.description}>
            <input
              type="radio"
              name="intensity"
              checked={intensity === item.id}
              onChange={() => setIntensity(item.id)}
            />
            <span>{item.label}</span>
          </label>
        ))}
      </fieldset>
      <div className={game.act}>
        <p className={game.forecast} aria-live="polite">
          {focus === "rest"
            ? `Rest: energy ${save.player.energy} → ${energyAfter}`
            : `Energy ${save.player.energy} → ${energyAfter} · injury risk ${forecast.injuryPercent}%${
                forecast.weeksToNext && entry?.attribute
                  ? ` · next point in about ${forecast.weeksToNext} ${forecast.weeksToNext === 1 ? "week" : "weeks"}`
                  : ""
              }`}
        </p>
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

/** What the bottom of the chat holds during a match, or null when the card has it all. */
function MatchControls({
  save,
  update,
  live,
  onPlay,
}: {
  save: Save;
  update: Update;
  live: Live;
  onPlay: (played: Played) => void;
}) {
  const { moment, state } = live.view;
  const play = useMomentChoice();
  if (live.atDecision && moment) {
    const minute = state.timeline[state.cursor]?.minute ?? live.minute;
    // Choosing is part of playing this one, so there is one way in.
    const whole = isWhole(moment.moment) && play.in3d;
    return (
      <>
        <Ask
          focusKey={`${state.fixtureId}-${state.cursor}`}
        >{`${minute}′ · ${moment.moment.title}`}</Ask>
        <p style={{ margin: 0 }}>
          <Segments segments={moment.segments} />
        </p>
        {whole ? (
          <button
            type="button"
            className={`${styles.option} ${styles.stacked}`}
            onClick={() =>
              onPlay({ save, optionId: moment.moment.options[0].id, title: moment.moment.title })
            }
          >
            <span className={styles.optionLabel}>Play it</span>
            <span className={styles.optionHint}>
              {moment.moment.open ? "Look up and choose on the run" : "You take it"} · you play it
              in 3D
            </span>
          </button>
        ) : null}
        {(whole ? [] : moment.moment.options).map((option) => (
          <Choice
            key={option.id}
            label={option.label}
            risk={option.risk}
            attribute={option.attribute}
            bonus={momentModifier(save, option)}
            note={isPlayable(option) && play.in3d ? "you play it in 3D" : undefined}
            onClick={() =>
              isPlayable(option) && play.in3d
                ? onPlay({ save, optionId: option.id, title: option.label })
                : update(submitMoment(save, option.id))
            }
          />
        ))}
        {play.able && (isWhole(moment.moment) || moment.moment.options.some(isPlayable)) ? (
          <label className={game.momentChoice}>
            <input
              type="checkbox"
              checked={play.in3d}
              onChange={(event) => play.choose(event.target.checked)}
            />
            Play key moments in 3D
          </label>
        ) : null}
      </>
    );
  }
  if (live.atFullTime) {
    return (
      <div className={game.act}>
        <p className={game.note}>The final whistle.</p>
        <button
          type="button"
          className={styles.button}
          onClick={() => update(submitFullTime(save))}
        >
          Leave the pitch
        </button>
      </div>
    );
  }
  const entering = state.involvement === "substitute" && live.minute < state.enterMinute;
  // The row stays while the match runs, so nothing shifts when skipping becomes possible.
  return (
    <div className={`${styles.row} ${game.liveRow}`}>
      {live.skip ? (
        <button type="button" className={styles.buttonSecondary} onClick={live.skip.run}>
          {entering ? "Skip to when you come on" : "Skip to full time"}
        </button>
      ) : (
        <span className={game.note}>You are on the pitch.</span>
      )}
    </div>
  );
}

/** The bottom of the chat: whatever the game is asking the player right now. */
export function Composer({
  save,
  update,
  live,
  ready,
  onPlay,
}: {
  save: Save;
  update: Update;
  live: Live | null;
  ready: boolean;
  onPlay: (played: Played) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const settled = useRef(0);

  // While the story arrives the area keeps its old height, so the chat does not jump.
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    if (ready) {
      element.style.height = "";
      settled.current = element.offsetHeight;
    } else if (settled.current) {
      element.style.height = `${settled.current}px`;
    }
  });

  // Before kick-off the match card holds the button.
  if (save.phase === "match" && !live?.view.state.kickedOff) return null;
  return (
    // Hidden (but keeping its space) until the story above has finished arriving.
    <div ref={box} className={`${game.composer} ${ready ? game.arrive : game.waiting}`}>
      <div className={game.composerInner}>
        <Ready.Provider value={ready}>
          {save.phase === "scene" && save.scene?.eventId !== GENERATED_SCENE ? (
            <SceneReplies save={save} update={update} />
          ) : null}
          {save.phase === "scene" && save.scene?.eventId === GENERATED_SCENE ? (
            <GeneratedReplies
              save={save}
              update={update}
              heading={(focusKey) => <Ask focusKey={focusKey}>What do you do?</Ask>}
              choice={({ key, ...props }) => <Choice key={key} {...props} />}
            />
          ) : null}
          {save.phase === "training" ? <TrainingPlanner save={save} update={update} /> : null}
          {save.phase === "match" && live ? (
            <MatchControls save={save} update={update} live={live} onPlay={onPlay} />
          ) : null}
          {save.phase === "result" ? (
            <div className={game.act}>
              <button
                type="button"
                className={styles.button}
                onClick={() => update(nextWeek(save))}
              >
                {save.national.camp
                  ? "Carry on"
                  : save.week >= SEASON_WEEKS
                    ? "End the season"
                    : "Next week"}
              </button>
            </div>
          ) : null}
          {save.phase === "done" || save.phase === "retired" ? (
            <Link className={styles.button} href="/season">
              {save.phase === "done" ? "See your season" : "See your career"}
            </Link>
          ) : null}
        </Ready.Provider>
      </div>
    </div>
  );
}
