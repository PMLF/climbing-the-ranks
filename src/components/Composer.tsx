"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SEASON_WEEKS } from "@/game/calendar";
import {
  answerLoan,
  currentScene,
  GENERATED_SCENE,
  nextWeek,
  submitChoice,
  submitFullTime,
  submitMoment,
  submitTraining,
  weekPreview,
} from "@/game/game";
import { isOnPitch, lastMinute, matchModifier } from "@/game/matchplay";
import { isPlayable, isWhole, type MomentOption } from "@/game/moments";
import {
  ATTRIBUTE_NAMES,
  INTENSITIES,
  overallRating,
  TRAINING_FOCUS,
  trainingForecast,
  type Attribute,
  type IntensityId,
} from "@/game/player";
import { holderKey } from "@/game/staff";
import type { Save } from "@/game/state";
import { coachPlan, DRILL_NAMES } from "@/game/training";
import { rollModifier } from "@/game/story";
import type { Risk } from "@/game/dice";
import { clubIn, divisionName, getClub, ratingIn } from "@/game/world";
import { chooseShirt, shirtChoices, shirtOf } from "@/game/shirts";
import { LOAN_BONUS, playingTime } from "@/game/match";
import { ShirtPicker } from "./ShirtPicker";
import { ApproachControls, EnergyBar } from "./ApproachControls";
import { Badge } from "./ClubVisuals";
import { Drill } from "./Drill";
import { RiskTag, signed } from "./Dice";
import { GeneratedReplies } from "./GeneratedReplies";
import type { Live } from "./LiveMatch";
import { Icon, Level } from "./Icons";
import { Bar, Meter, toneFor } from "./Meter";
import { Tip } from "./Tip";
import { useTips } from "./useTips";
import { Avatar, ClubLink, Segments } from "./Profiles";
import { useCanDraw } from "./useCanDraw";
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
function Ask({
  children,
  focusKey,
  unseen = false,
}: {
  children: string;
  focusKey: string;
  /** For a question that the answers below it already ask. */
  unseen?: boolean;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const ready = useContext(Ready);
  useEffect(() => {
    if (ready) ref.current?.focus({ preventScroll: true });
  }, [focusKey, ready]);
  return (
    <h2 ref={ref} tabIndex={-1} className={unseen ? styles.visuallyHidden : game.ask}>
      {children}
    </h2>
  );
}

function Choice({
  label,
  risk,
  attribute,
  bonus,
  onClick,
}: {
  label: string;
  risk: Risk;
  attribute: Attribute;
  bonus: number;
  onClick: () => void;
}) {
  return (
    <button type="button" className={styles.option} onClick={onClick}>
      <span className={styles.optionLabel}>{label}</span>
      <span className={styles.optionHint}>
        {ATTRIBUTE_NAMES[attribute]} {signed(bonus)}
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
      <Ask focusKey={scene.event.id} unseen>
        What do you do?
      </Ask>
      <Tip id="choices" />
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

/** The matches of the week, which is what the training is for. */
function ThisWeek({ save }: { save: Save }) {
  const { matches } = weekPreview(save);
  if (matches.length === 0) return <p className={game.note}>No match this week</p>;
  return (
    <ul className={game.thisWeek} aria-label="Matches this week">
      {matches.map((match) => (
        <li key={match.id}>
          <Badge club={getClub(match.homeId)} size={20} />
          <span>
            <strong>
              {match.home} v {match.away}
            </strong>
            {match.suspended ? <span className={game.suspended}> You are suspended</span> : null}
          </span>
          <Badge club={getClub(match.awayId)} size={20} />
        </li>
      ))}
    </ul>
  );
}

const LEVELS = { light: 1, balanced: 2, heavy: 3 } as const satisfies Record<IntensityId, number>;

function TrainingPlanner({ save, update }: { save: Save; update: Update }) {
  const [intensity, setIntensity] = useState<IntensityId>("balanced");
  const [drilling, setDrilling] = useState(false);
  const in3d = useCanDraw();
  const { focus, says, drill } = coachPlan(save);
  const forecast = trainingForecast(save.player, { focus, intensity });
  const entry = TRAINING_FOCUS.find((item) => item.id === focus);
  const energyAfter = Math.max(0, Math.min(100, save.player.energy + forecast.energyChange));
  const coach = save.people[holderKey(save, "coach")];
  const train = (good?: number) => update(submitTraining(save, { intensity, drill: good }));
  if (save.injuredUntil >= save.week) {
    const left = save.injuredUntil - save.week + 1;
    return (
      <>
        <Ask focusKey={`training-${save.week}`}>You are injured</Ask>
        <ThisWeek save={save} />
        <p className={game.note}>
          {left === 1 ? "You should be back next week." : `${left} weeks to go.`}
        </p>
        <div className={game.act}>
          <button
            type="button"
            className={styles.button}
            onClick={() => update(submitTraining(save, { intensity: "balanced" }))}
          >
            Start the week
          </button>
        </div>
      </>
    );
  }
  return (
    <>
      <Ask focusKey={`training-${save.week}`}>{`Training: ${entry?.label ?? ""}`}</Ask>
      <ThisWeek save={save} />
      <Tip id="training" />
      <p className={game.coachSays}>
        {coach ? <Avatar name={coach.name} /> : null}
        <span>
          <span className={styles.visuallyHidden}>
            {coach ? `${coach.name}, your manager: ` : "Your manager: "}
          </span>
          “{says}”
        </span>
      </p>
      {focus === "rest" ? null : (
        <fieldset className={game.chips} data-three>
          <legend className={styles.visuallyHidden}>How hard</legend>
          {INTENSITIES.map((item) => (
            <label key={item.id} className={game.pick} title={item.description}>
              <input
                type="radio"
                name="intensity"
                checked={intensity === item.id}
                onChange={() => setIntensity(item.id)}
              />
              <Level of={LEVELS[item.id]} />
              <span>{item.label}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className={game.act}>
        <p className={game.forecast} aria-live="polite">
          <Icon name="energy" />
          <span className={`${game.legsBar} ${energyAfter < 35 ? game.legsWarn : ""}`}>
            <Bar value={save.player.energy} next={energyAfter} />
          </span>
          <span>
            <span className={styles.visuallyHidden}>Energy </span>
            <strong>
              {save.player.energy} → {energyAfter}
            </strong>
          </span>
          {focus === "rest" ? null : (
            <span className={forecast.injuryPercent >= 5 ? game.risky : undefined}>
              <Icon name="injury" size={16} />
              <span className={styles.visuallyHidden}>Injury risk </span>
              <strong>{forecast.injuryPercent}%</strong>
            </span>
          )}
        </p>
        {drill && in3d ? (
          <>
            <button
              type="button"
              className={styles.button}
              title={DRILL_NAMES[drill]}
              onClick={() => setDrilling(true)}
            >
              Go to training
            </button>
            <button type="button" className={styles.buttonQuiet} onClick={() => train()}>
              Skip the drill
            </button>
          </>
        ) : (
          <button type="button" className={styles.button} onClick={() => train()}>
            Start the week
          </button>
        )}
      </div>
      {drill && drilling ? (
        <Drill
          what={drill}
          number={shirtOf(save)}
          onDone={train}
          onClose={() => setDrilling(false)}
        />
      ) : null}
    </>
  );
}

/** What is played in 3D is not also rolled for: the dice are for browsers that cannot draw. */
function offered(options: readonly MomentOption[], in3d: boolean): readonly MomentOption[] {
  const played = in3d ? options.filter(isPlayable) : [];
  return played.length > 0 ? played : options;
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
  const in3d = useCanDraw();
  if (live.atDecision && moment) {
    const minute = state.timeline[state.cursor]?.minute ?? live.minute;
    // Choosing is part of playing this one, so there is one way in.
    const whole = isWhole(moment.moment) && in3d;
    return (
      <>
        <Ask
          focusKey={`${state.fixtureId}-${state.cursor}`}
        >{`${minute}′ · ${moment.moment.title}`}</Ask>
        <p style={{ margin: 0 }}>
          <Segments segments={moment.segments} />
        </p>
        <EnergyBar save={save} state={state} minute={minute} update={update} />
        {whole ? (
          <button
            type="button"
            className={styles.button}
            onClick={() =>
              onPlay({ save, optionId: moment.moment.options[0].id, title: moment.moment.title })
            }
          >
            <Icon name="play" /> Play it
          </button>
        ) : null}
        {(whole ? [] : offered(moment.moment.options, in3d)).map((option) => (
          <Choice
            key={option.id}
            label={option.label}
            risk={option.risk}
            attribute={option.attribute}
            bonus={matchModifier(save, option)}
            onClick={() =>
              isPlayable(option) && in3d
                ? onPlay({ save, optionId: option.id, title: option.label })
                : update(submitMoment(save, option.id))
            }
          />
        ))}
      </>
    );
  }
  if (live.atFullTime) {
    return (
      <div className={game.act}>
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
  const { minute } = live;
  if (isOnPitch(state, minute) && minute < lastMinute(state)) {
    return (
      <>
        <Tip id="energy" />
        <ApproachControls save={save} state={state} minute={minute} update={update} />
      </>
    );
  }
  // The row stays while the match runs, so nothing shifts when skipping becomes possible.
  return (
    <div className={`${styles.row} ${game.liveRow}`}>
      {live.skip ? (
        <button type="button" className={styles.buttonSecondary} onClick={live.skip.run}>
          {entering ? "Skip to when you come on" : "Skip to full time"}
        </button>
      ) : null}
    </div>
  );
}

/** The number for the back, at a new club or when the player has earned a better one. */
function ShirtChoice({ save, update }: { save: Save; update: Update }) {
  const now = shirtOf(save);
  const [picked, setPicked] = useState(now);
  const numbers = [...new Set([...shirtChoices(save), now])].sort((a, b) => a - b);
  return (
    <>
      <Ask focusKey={`shirt-${save.clubId}-${save.season}`}>Your number</Ask>
      <ShirtPicker
        club={getClub(save.clubId)}
        numbers={numbers}
        value={picked}
        onPick={setPicked}
      />
      <div className={game.act}>
        <button
          type="button"
          className={styles.button}
          onClick={() => update(chooseShirt(save, picked))}
        >
          Take number {picked}
        </button>
      </div>
    </>
  );
}

const PLAYS = ["None", "Little", "Some", "Regular"] as const;

/** How much football there would be at a club, as a bar. */
function PlayingTime({ save, clubId, bonus = 0 }: { save: Save; clubId: string; bonus?: number }) {
  const share = playingTime(overallRating(save.player), ratingIn(save.clubStates, clubId), bonus);
  return (
    <Meter
      icon="clock"
      label="Playing time"
      value={share * 100}
      max={100}
      tone={toneFor(share * 100)}
      text={PLAYS[Math.min(3, Math.ceil(share * 4 - 0.2))] ?? "None"}
    />
  );
}

/** Another club wants to borrow the player, and it is up to him. */
function LoanBid({ save, clubId, update }: { save: Save; clubId: string; update: Update }) {
  const club = clubIn(save.clubStates, clubId);
  const own = getClub(save.clubId);
  return (
    <>
      <Ask focusKey={`loan-${clubId}-${save.week}`}>Loan offer</Ask>
      <section className={game.bid} aria-label={`${club.name}, on loan until the summer`}>
        <Badge club={club} size={40} />
        <div>
          <ClubLink clubId={clubId} badge={false} />
          <div className={`${styles.muted} ${styles.small}`}>
            {divisionName(club.country, club.division)}
          </div>
        </div>
        <PlayingTime save={save} clubId={clubId} bonus={LOAN_BONUS} />
      </section>
      <section className={game.bid} aria-label={`${own.name}, if you stay`}>
        <Badge club={own} size={40} />
        <div>
          <strong>{own.name}</strong>
          <div className={`${styles.muted} ${styles.small}`}>Your club</div>
        </div>
        <PlayingTime save={save} clubId={save.clubId} />
      </section>
      <div className={game.act}>
        <button
          type="button"
          className={styles.button}
          onClick={() => update(answerLoan(save, true))}
        >
          Go on loan
        </button>
        <button
          type="button"
          className={styles.buttonQuiet}
          onClick={() => update(answerLoan(save, false))}
        >
          Stay
        </button>
      </div>
    </>
  );
}

/** The bottom of the chat: whatever the game is asking the player right now. */
export function Composer({
  save,
  update: change,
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
  const { learnt } = useTips();
  // Whoever has done it needs no more telling.
  const update: Update = (next) => {
    if (save.phase === "scene") learnt("choices");
    if (save.phase === "training" && !save.shirtOpen && !save.loanBid) learnt("training");
    if (save.phase === "match" && live && !live.atDecision && !live.atFullTime) learnt("energy");
    change(next);
  };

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

  const waiting = save.phase === "match" && !live?.view.state.kickedOff;
  // A scene is answered first. The number can be chosen any time before the next match.
  const asksShirt =
    save.shirtOpen && (waiting || save.phase === "training" || save.phase === "result");
  // Before kick-off the match card holds the button.
  if (waiting && !asksShirt) return null;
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
              heading={(focusKey) => (
                <Ask focusKey={focusKey} unseen>
                  What do you do?
                </Ask>
              )}
              choice={({ key, ...props }) => <Choice key={key} {...props} />}
            />
          ) : null}
          {asksShirt ? <ShirtChoice save={save} update={update} /> : null}
          {save.phase === "training" && !asksShirt ? (
            save.loanBid ? (
              <LoanBid save={save} clubId={save.loanBid} update={update} />
            ) : (
              <TrainingPlanner save={save} update={update} />
            )
          ) : null}
          {save.phase === "match" && live && !waiting ? (
            <MatchControls save={save} update={update} live={live} onPlay={onPlay} />
          ) : null}
          {save.phase === "result" && !asksShirt ? (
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
