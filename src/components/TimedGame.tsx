"use client";

import { NoPicture } from "./NoPicture";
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
import type { Cast } from "./pitch/looks";
import type { Pointed, TimedEvents, TimedScene } from "./pitch/TimedScene";
import { DrillContext } from "./DrillContext";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/** What anything played in 3D needs to know when it belongs to a match. */
export interface AimedMatch<Input, Play> {
  cast: Cast;
  caption: string;
  /** Decides it and keeps the result. */
  take: (input: Input) => Play | null;
  onDone: () => void;
  /** Set while trying things out: goes back to before it. */
  onRetry?: () => void;
}

/** The same for what does not wait: the input is null if the player never acted. */
export interface InMatch<Input, Play> extends AimedMatch<Input | null, Play> {
  /** It has started, so there is no going back. */
  onStart: () => void;
}

export interface Result {
  words: string;
  good: boolean;
}

type Phase = "waiting" | "running" | "acting" | "over" | "replaying";

/** The screen around a scene where the player picks the moment: one button does it all. */
export function TimedGame<Input, Play>({
  match,
  name,
  verb,
  help,
  tally,
  make,
  decide,
  describe,
  onAgain,
  wide = false,
}: {
  match?: InMatch<Input, Play>;
  name: string;
  /** What the button says while there is something to do. */
  verb: string;
  /** One short line: when to press. */
  help: string;
  /** For practice: what the number of good ones is called. */
  tally: string;
  make: (canvas: HTMLCanvasElement, events: TimedEvents<Input, Play>) => TimedScene<Input, Play>;
  /** For practice: what comes of it. In a match, the match decides. */
  decide: (input: Input | null) => Play | null;
  describe: (play: Play) => Result;
  /** Whether the picture is better kept from getting tall. */
  wide?: boolean;
  /** For practice: before another go. */
  onAgain?: (scene: TimedScene<Input, Play>) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<TimedScene<Input, Play> | null>(null);
  const drill = useContext(DrillContext);
  const [supported] = useState(canDraw);
  const [phase, setPhase] = useState<Phase>("waiting");
  const [known, setKnown] = useState<Result | null>(null);
  const [results, setResults] = useState<readonly Result[]>([]);

  // Everything this is given is fixed for as long as the picture is up.
  const build = useEffectEvent((on: HTMLCanvasElement) =>
    make(on, {
      onDecide: (input) => {
        setPhase("acting");
        const play = match ? match.take(input) : decide(input);
        // The match has moved on without this, so there is nothing to show.
        if (!play) match?.onDone();
        return play;
      },
      onResult: (play) => {
        const result = describe(play);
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

  function act(point: Pointed | null = null) {
    if (!scene.current) return;
    if (phase === "waiting") {
      match?.onStart();
      scene.current.begin();
      setPhase("running");
    } else if (phase === "running") {
      scene.current.act(point);
    } else if (phase === "over" || phase === "replaying") {
      if (match) return match.onDone();
      if (over) return drill.onDone(won);
      onAgain?.(scene.current);
      scene.current.reset();
      setKnown(null);
      setPhase("waiting");
    }
  }

  const won = results.filter(({ good }) => good).length;
  const over = drill !== null && results.length >= drill.goes;
  const onwards = match ? "Play on" : over ? "Finish training" : "Again";

  function replay() {
    if (phase !== "over") return;
    scene.current?.replay();
    setPhase("replaying");
  }

  /** The moment a finger or button goes down counts, not when it comes up again. */
  const pressed = (event: PointerEvent) => {
    if (phase === "running" && event.button === 0) act();
  };

  function touched(event: PointerEvent<HTMLDivElement>) {
    if (phase !== "running" || !event.isPrimary || event.button !== 0) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    act({
      x: ((event.clientX - left) / width) * 2 - 1,
      y: 1 - ((event.clientY - top) / height) * 2,
    });
  }

  function keyed(event: KeyboardEvent) {
    if (event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) act();
  }

  if (!supported) return <NoPicture />;

  const shown = phase === "over" || phase === "replaying";
  const label = shown ? onwards : phase === "waiting" ? "Start" : verb;
  const caption =
    match?.caption ??
    (drill && !shown
      ? `Go ${results.length + 1} of ${drill.goes}`
      : `${won} ${tally} from ${results.length}`);
  return (
    <>
      <div
        className={wide ? styles.wide : styles.stage}
        role="application"
        aria-label={name}
        aria-describedby="timed-help"
        tabIndex={0}
        onKeyDown={keyed}
        onPointerDown={touched}
      >
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        <p className={styles.tally}>{caption}</p>
        <p className={`${styles.result} ${known ? styles.resultShown : ""}`} role="status">
          {known?.words}
        </p>
      </div>
      <div className={styles.controls}>
        <p id="timed-help" className={styles.hint}>
          {help}
        </p>
        <div className={styles.actions}>
          {/* One button that changes its words, so keyboard focus stays on it. */}
          <button
            type="button"
            className={ui.button}
            onPointerDown={pressed}
            onClick={phase === "running" ? undefined : () => act()}
            onKeyDown={keyed}
            aria-disabled={phase === "acting"}
          >
            {label}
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
          {shown && match?.onRetry ? (
            <button type="button" className={ui.buttonSecondary} onClick={match.onRetry}>
              Try again
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
