"use client";

import Link from "next/link";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  aimAt,
  aimFromKey,
  aimFromPull,
  describeAim,
  describeResult,
  FIRST_AIM,
  PRACTICE,
  riskOf,
  takeShot,
  type Aim,
  type Chance,
} from "@/game/pitch/aim";
import type { Flight } from "@/game/pitch/ball";
import { createRng, type Rng } from "@/game/rng";
import { canDraw } from "./canDraw";
import { RiskTag } from "./Dice";
import { PRACTICE_CAST, type Cast } from "./pitch/looks";
import { ShotScene, type View } from "./pitch/ShotScene";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/**
 * Aiming, waiting for the ball, looking at what happened, or watching it again.
 * The shot itself is decided the moment it is taken; the scene only shows it.
 */
type Phase = "aiming" | "shooting" | "over" | "replaying";

const CAMERAS: readonly { id: View; label: string }[] = [
  { id: "behind", label: "Behind" },
  { id: "striker", label: "Striker" },
  { id: "keeper", label: "Keeper" },
];

/** A press that moves less than this, in pixels, is a tap and not a pull. */
const TAP = 10;
/** How much of the picture a full pull covers. */
const FULL_PULL = { right: 0.38, down: 0.3 };

const wantsLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A shot that belongs to a match: taken once, and it counts. */
export interface MatchShot {
  chance: Chance;
  cast: Cast;
  /** The minute and the score, shown over the picture. */
  caption: string;
  /** Decides the shot and keeps the result, before any of it is shown. */
  take: (aim: Aim) => Flight | null;
  onDone: () => void;
}

export function ShotGame({ match }: { match?: MatchShot }) {
  const chance = match?.chance ?? PRACTICE;
  const cast = match?.cast ?? PRACTICE_CAST;
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ShotScene | null>(null);
  const rng = useRef<Rng | null>(null);
  const current = useRef<Flight | null>(null);
  const pull = useRef<{ id: number; x: number; y: number; before: Aim; far: boolean } | null>(null);

  const [supported] = useState(canDraw);
  const [phase, setPhase] = useState<Phase>("aiming");
  const [aim, setAim] = useState(FIRST_AIM);
  const [known, setKnown] = useState<Flight | null>(null);
  const [results, setResults] = useState<readonly Flight[]>([]);
  const [slow, setSlow] = useState(false);
  const [view, setView] = useState<View>("behind");

  // The chance and the clothes are fixed for as long as the picture is up.
  const build = useEffectEvent((on: HTMLCanvasElement) => {
    const made = new ShotScene(
      on,
      {
        onResult: (flight) => {
          setKnown(flight);
          // Watching it again does not count twice.
          setResults((all) => (all.at(-1) === flight ? all : [...all, flight]));
        },
        onEnd: () => setPhase("over"),
      },
      wantsLessMotion(),
      chance,
      cast,
    );
    scene.current = made;
    return made;
  });
  useEffect(() => {
    if (!canvas.current) return;
    const made = build(canvas.current);
    return () => {
      scene.current = null;
      made.dispose();
    };
  }, []);

  useEffect(() => {
    if (scene.current) Object.assign(scene.current, { slow, view });
  }, [slow, view]);

  useEffect(() => {
    if (phase === "aiming") scene.current?.setAim(aim);
  }, [aim, phase]);

  function shoot() {
    if (phase !== "aiming" || !scene.current) return;
    let taken: Flight | null;
    if (match) taken = match.take(aim);
    else {
      rng.current ??= createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);
      taken = takeShot(aim, rng.current, chance);
    }
    if (!taken) return;
    current.current = taken;
    setKnown(null);
    setPhase("shooting");
    scene.current.play(taken);
  }

  function replay() {
    if (phase !== "over" || !current.current) return;
    setPhase("replaying");
    scene.current?.play(current.current);
  }

  function carryOn() {
    if (match) return match.onDone();
    scene.current?.reset();
    setKnown(null);
    setPhase("aiming");
  }

  function pressed(event: PointerEvent<HTMLDivElement>) {
    if (phase !== "aiming" || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pull.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      before: aim,
      far: false,
    };
  }

  function moved(event: PointerEvent<HTMLDivElement>) {
    const start = pull.current;
    if (!start || start.id !== event.pointerId) return;
    const [right, down] = [event.clientX - start.x, event.clientY - start.y];
    if (Math.hypot(right, down) > TAP) start.far = true;
    if (!start.far) return;
    const { width, height } = event.currentTarget.getBoundingClientRect();
    setAim(aimFromPull(right / (width * FULL_PULL.right), down / (height * FULL_PULL.down)));
  }

  function released(event: PointerEvent<HTMLDivElement>) {
    const start = pull.current;
    if (!start || start.id !== event.pointerId) return;
    pull.current = null;
    if (start.far) return;
    // A tap on the goal aims there, for anyone who would rather not drag.
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const spot = scene.current?.aimUnder(
      ((event.clientX - left) / width) * 2 - 1,
      1 - ((event.clientY - top) / height) * 2,
    );
    if (spot) setAim(aimAt(spot));
  }

  function cancelled() {
    if (pull.current) setAim(pull.current.before);
    pull.current = null;
  }

  function keyed(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === " " && event.repeat) return event.preventDefault();
    if (phase === "over" && event.key === " ") {
      event.preventDefault();
      return carryOn();
    }
    if (phase !== "aiming") return;
    const next = aimFromKey(aim, event.key);
    if (next) setAim(next);
    else if (event.key === " ") shoot();
    else return;
    event.preventDefault();
  }

  if (!supported) {
    return (
      <div className={styles.notice}>
        <p>This part needs 3D graphics, and your browser has them turned off or missing.</p>
        <Link className={ui.button} href="/">
          Back to the game
        </Link>
      </div>
    );
  }

  const shown = phase === "over" || phase === "replaying";
  const risk = riskOf(aim, chance);
  const words = known ? describeResult(known) : "";
  const goals = results.filter(({ result }) => result === "goal").length;
  return (
    <>
      <div
        className={styles.stage}
        role="application"
        aria-label="The shot"
        aria-describedby="shot-help"
        tabIndex={0}
        onKeyDown={keyed}
        onPointerDown={pressed}
        onPointerMove={moved}
        onPointerUp={released}
        onPointerCancel={cancelled}
      >
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        <p className={styles.tally}>
          {match?.caption ?? `${goals} ${goals === 1 ? "goal" : "goals"} from ${results.length}`}
        </p>
        <p className={`${styles.result} ${words ? styles.resultShown : ""}`} role="status">
          {words}
        </p>
      </div>

      <div className={styles.controls}>
        <div className={styles.aim}>
          <p className={styles.where} aria-live="polite">
            {describeAim(aim)}
          </p>
          <RiskTag risk={risk} />
        </div>
        <div className={styles.actions}>
          {/* One button that changes its words, so keyboard focus stays on it. */}
          <button
            type="button"
            className={ui.button}
            onClick={shown ? carryOn : shoot}
            aria-disabled={phase === "shooting"}
          >
            {shown ? (match ? "Play on" : "Next shot") : "Shoot"}
          </button>
          {shown ? (
            <button
              type="button"
              className={ui.buttonSecondary}
              onClick={replay}
              aria-disabled={phase === "replaying"}
            >
              Watch again
            </button>
          ) : null}
        </div>
        <div className={styles.options}>
          <fieldset className={styles.cameras}>
            <legend className={ui.visuallyHidden}>Camera</legend>
            {CAMERAS.map(({ id, label }) => (
              <label key={id} className={styles.camera}>
                <input
                  type="radio"
                  name="camera"
                  checked={view === id}
                  onChange={() => setView(id)}
                />
                {label}
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            className={styles.toggle}
            aria-pressed={slow}
            onClick={() => setSlow(!slow)}
          >
            Slow motion
          </button>
        </div>
        <p id="shot-help" className={styles.help}>
          Drag back from the ball to aim, or tap the goal, then press Shoot. With a keyboard: arrow
          keys and Space. The ball lands somewhere inside the ring.
        </p>
      </div>
    </>
  );
}
