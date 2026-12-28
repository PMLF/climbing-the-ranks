"use client";

import {
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { canDraw } from "./canDraw";
import { RiskTag } from "./Dice";
import { NoPicture } from "./NoPicture";
import type { AimEvents, AimScene, Preview } from "./pitch/AimScene";
import type { AimedMatch, Result } from "./TimedGame";
import { DrillContext } from "./DrillContext";
import { FINGER } from "./Swipe";
import { TimingSign } from "./TimingSign";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/**
 * Running in, standing still for the player to aim, on its way, looking at what happened, or
 * watching it again. What comes of it is decided when the ball is let go; the scene shows it.
 */
type Phase = "running" | "aiming" | "playing" | "over" | "replaying";

/** Letting go nearer to where the finger went down than this, in pixels, plays nothing. */
const TAP = 14;

interface Held {
  id: number;
  x: number;
  y: number;
  /** Pulled far enough to be a pull and not a tap. */
  far: boolean;
}

/** The band from the ball to the finger, in parts of a hundred of the picture. */
interface Band {
  x: number;
  y: number;
  right: number;
  down: number;
}

/** The screen around anything that is aimed: pull the ball back, and let go. */
export function AimGame<Input, Play>({
  match,
  name,
  tally,
  make,
  decide,
  describe,
  onAgain,
  wide = false,
}: {
  match?: AimedMatch<Input, Play>;
  name: string;
  /** For practice: what the number of good ones is called. */
  tally: string;
  make: (canvas: HTMLCanvasElement, events: AimEvents<Input, Play>) => AimScene<Input, Play>;
  /** For practice: what comes of it. In a match, the match decides. */
  decide: (input: Input) => Play | null;
  describe: (play: Play) => Result;
  /** For practice: before another go. */
  onAgain?: (scene: AimScene<Input, Play>) => void;
  /** Whether the picture is better kept from getting tall. */
  wide?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<AimScene<Input, Play> | null>(null);
  const held = useRef<Held | null>(null);
  const drill = useContext(DrillContext);
  const [supported] = useState(canDraw);
  const [phase, setPhase] = useState<Phase>("running");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [band, setBand] = useState<Band | null>(null);
  /** Shows how it is done, until it has been done. */
  const [hint, setHint] = useState<{ x: number; y: number } | null>(null);
  const [known, setKnown] = useState<Result | null>(null);
  const [results, setResults] = useState<readonly Result[]>([]);

  const ballAt = () => {
    const { x, y } = scene.current!.ballSeen;
    return { x: (x + 1) * 50, y: (1 - y) * 50 };
  };

  // Everything this is given is fixed for as long as the picture is up.
  const build = useEffectEvent((on: HTMLCanvasElement) =>
    make(on, {
      onHold: () => {
        setPhase("aiming");
        setHint(ballAt());
      },
      onDecide: (input) => {
        if (input === null) return null;
        const play = match ? match.take(input) : decide(input);
        // The match has moved on without this, so there is nothing to show.
        if (!play) match?.onDone();
        return play;
      },
      onResult: (play) => {
        const result = { ...describe(play), timing: scene.current?.timing ?? null };
        setKnown(result);
        // Watching it again does not count twice.
        setResults((all) => (match ? all : [...all, result]));
      },
      onEnd: () => setPhase("over"),
    }),
  );
  useEffect(() => {
    if (!canvas.current) return;
    const made = build(canvas.current);
    scene.current = made;
    return () => {
      scene.current = null;
      made.dispose();
    };
  }, []);

  function play() {
    if (phase !== "aiming" || !preview) return;
    setPreview(null);
    setHint(null);
    setPhase("playing");
    scene.current?.release();
    // The button that was pressed goes away.
    stage.current?.focus({ preventScroll: true });
  }

  function forget() {
    scene.current?.clear();
    setPreview(null);
  }

  function carryOn() {
    if (match) return match.onDone();
    if (drill) return drill.onDone(won > 0);
    setKnown(null);
    setPhase("running");
    if (scene.current) onAgain?.(scene.current);
    stage.current?.focus({ preventScroll: true });
  }

  const won = results.filter(({ good }) => good).length;
  const onRetry = match?.onRetry ?? drill?.onRetry;
  const onwards = match ? "Play on" : drill ? "Continue" : "Again";

  function replay() {
    if (phase !== "over") return;
    scene.current?.replay();
    setPhase("replaying");
  }

  function pressed(event: PointerEvent<HTMLDivElement>) {
    if (phase !== "aiming" || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = { id: event.pointerId, x: event.clientX, y: event.clientY, far: false };
  }

  function moved(event: PointerEvent<HTMLDivElement>) {
    const start = held.current;
    if (!start || start.id !== event.pointerId || !scene.current) return;
    const [right, down] = [event.clientX - start.x, event.clientY - start.y];
    if (Math.hypot(right, down) <= TAP) {
      // Back where it began: let go here and nothing happens.
      if (start.far) forget();
      return setBand(null);
    }
    start.far = true;
    const { width, height } = event.currentTarget.getBoundingClientRect();
    const pull = { right: right / width, down: down / height };
    setHint(null);
    setBand({ ...ballAt(), right: pull.right * 100, down: pull.down * 100 });
    setPreview(scene.current.pull(pull));
  }

  function released(event: PointerEvent<HTMLDivElement>) {
    const start = held.current;
    if (!start || start.id !== event.pointerId) return;
    held.current = null;
    setBand(null);
    if (start.far) return play();
    // A tap aims there, for anyone who would rather not drag; a button then plays it.
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const point = {
      x: ((event.clientX - left) / width) * 2 - 1,
      y: 1 - ((event.clientY - top) / height) * 2,
    };
    setHint(null);
    setPreview(scene.current?.point(point) ?? null);
  }

  function cancelled() {
    held.current = null;
    setBand(null);
    forget();
  }

  function keyed(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === " ") {
      event.preventDefault();
      if (event.repeat) return;
      return phase === "over" ? carryOn() : play();
    }
    if (phase !== "aiming" || !event.key.startsWith("Arrow")) return;
    event.preventDefault();
    setHint(null);
    setPreview(scene.current?.nudge(event.key) ?? null);
  }

  if (!supported) return <NoPicture />;

  const shown = phase === "over" || phase === "replaying";
  const caption = match?.caption ?? (drill ? "Training" : `${won} ${tally} from ${results.length}`);
  return (
    <>
      <div
        ref={stage}
        className={wide ? styles.wide : styles.stage}
        role="application"
        aria-label={name}
        aria-describedby="aim-help"
        tabIndex={0}
        onKeyDown={keyed}
        onPointerDown={pressed}
        onPointerMove={moved}
        onPointerUp={released}
        onPointerCancel={cancelled}
      >
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        {band ? <Catapult {...band} /> : null}
        {hint && phase === "aiming" ? <Hand {...hint} /> : null}
        <p className={styles.tally}>{caption}</p>
        <p className={`${styles.result} ${known ? styles.resultShown : ""}`} role="status">
          {known?.words} {known?.timing ? <TimingSign {...known.timing} /> : null}
        </p>
      </div>
      <div className={styles.controls}>
        {/* Always there, so that the picture keeps its size. */}
        <div className={styles.aim}>
          {preview ? (
            <>
              <p className={styles.where} role="status" aria-label="Aim">
                {preview.words}
              </p>
              {preview.risk ? <RiskTag risk={preview.risk} /> : null}
            </>
          ) : (
            // The finger over the ball shows how.
            <p className={ui.visuallyHidden}>
              {phase === "aiming" ? "Pull the ball back, aim, and let go." : null}
            </p>
          )}
        </div>
        <div className={styles.actions}>
          {shown ? (
            <>
              <button
                type="button"
                className={ui.buttonSecondary}
                onClick={replay}
                aria-disabled={phase === "replaying"}
              >
                Watch again
              </button>
              <button type="button" className={ui.button} onClick={carryOn}>
                {onwards}
              </button>
            </>
          ) : (
            // Only for an aim that was not pulled: letting go plays the others.
            <button
              type="button"
              className={`${ui.button} ${preview && !band ? "" : styles.unseen}`}
              onClick={play}
            >
              Play it
            </button>
          )}
        </div>
        {shown && onRetry ? (
          <button type="button" className={`${ui.linkButton} ${styles.retry}`} onClick={onRetry}>
            Try again
          </button>
        ) : null}
        <p id="aim-help" className={ui.visuallyHidden}>
          Pull back from the ball and let go to play it. Pull to the left to aim right, and further
          to send it further or higher. The circle opens and closes: let go when it is small. Or tap
          where it should go. With a keyboard, the arrow keys aim and Space plays it.
        </p>
      </div>
    </>
  );
}

/** The ball held back, as in a catapult. */
function Catapult({ x, y, right, down }: Band) {
  return (
    <svg className={styles.over} aria-hidden="true">
      <line
        className={styles.band}
        x1={`${x}%`}
        y1={`${y}%`}
        x2={`${x + right}%`}
        y2={`${y + down}%`}
      />
      <circle className={styles.grip} cx={`${x + right}%`} cy={`${y + down}%`} r="13" />
    </svg>
  );
}

/** A finger that pulls the ball back and lets go, over and over. */
function Hand({ x, y }: { x: number; y: number }) {
  return (
    <svg className={styles.over} aria-hidden="true">
      <svg x={`${x}%`} y={`${y}%`} overflow="visible">
        <line className={styles.handBand} x1="0" y1="0" x2="-28" y2="84" />
        <g className={styles.hand}>
          <circle className={styles.grip} r="13" />
          <path className={styles.finger} d={FINGER} />
        </g>
      </svg>
    </svg>
  );
}
