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
import type { Risk } from "@/game/dice";
import { canDraw } from "./canDraw";
import { RiskTag } from "./Dice";
import type { Cast } from "./pitch/looks";
import type { Pointed, TimedEvents, TimedScene } from "./pitch/TimedScene";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/** What both a tackle and a save need to know when they belong to a match. */
export interface InMatch<Input, Play> {
  cast: Cast;
  caption: string;
  /** Decides it and keeps the result. The input is null if the player never acted. */
  take: (input: Input | null) => Play | null;
  /** It has started, so there is no going back. */
  onStart: () => void;
  onDone: () => void;
}

interface Result {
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
  choices,
  wide = false,
  note,
}: {
  match?: InMatch<Input, Play>;
  name: string;
  /** What the button says while there is something to do. */
  verb?: string;
  help: string;
  /** For practice: what the number of good ones is called. */
  tally: string;
  make: (canvas: HTMLCanvasElement, events: TimedEvents<Input, Play>) => TimedScene<Input, Play>;
  /** For practice: what comes of it. In a match, the match decides. */
  decide: (input: Input | null) => Play | null;
  describe: (play: Play) => Result;
  /** Whether the picture is better kept from getting tall. */
  wide?: boolean;
  /** Set when there is more than one thing to do: a button for each, in place of `verb`. */
  choices?: readonly { id: string; label: string; risk: Risk }[];
  /** Something to say next to the button, such as the aim in words. */
  note?: string;
  /** For practice: before another go. */
  onAgain?: (scene: TimedScene<Input, Play>) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<TimedScene<Input, Play> | null>(null);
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

  function act(point: Pointed | null = null, choice?: string) {
    if (!scene.current) return;
    if (phase === "waiting") {
      match?.onStart();
      scene.current.begin();
      setPhase("running");
      // The button that was pressed goes away.
      if (choices) stage.current?.focus({ preventScroll: true });
    } else if (phase === "running") {
      if (point || choice || !choices) scene.current.act(point, choice);
    } else if (phase === "over" || phase === "replaying") {
      if (match) return match.onDone();
      onAgain?.(scene.current);
      scene.current.reset();
      setKnown(null);
      setPhase("waiting");
    }
  }

  function replay() {
    if (phase !== "over") return;
    scene.current?.replay();
    setPhase("replaying");
  }

  /** The moment a finger or button goes down counts, not when it comes up again. */
  const pressed = (event: PointerEvent, choice?: string) => {
    if (phase === "running" && event.button === 0) act(null, choice);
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
    if (scene.current?.key(event.key)) return event.preventDefault();
    const chosen = choices?.[Number(event.key) - 1];
    if (chosen && phase === "running") return act(null, chosen.id);
    if (event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) act();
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
  const won = results.filter(({ good }) => good).length;
  const choosing = choices && (phase === "running" || phase === "acting") ? choices : null;
  const label = shown ? (match ? "Play on" : "Again") : phase === "waiting" ? "Start" : verb;
  return (
    <>
      <div
        ref={stage}
        className={wide ? styles.wide : styles.stage}
        role="application"
        aria-label={name}
        aria-describedby="timed-help"
        tabIndex={0}
        onKeyDown={keyed}
        onPointerDown={touched}
      >
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        <p className={styles.tally}>{match?.caption ?? `${won} ${tally} from ${results.length}`}</p>
        <p className={`${styles.result} ${known ? styles.resultShown : ""}`} role="status">
          {known?.words}
        </p>
      </div>
      <div className={styles.controls}>
        {note === undefined ? null : (
          <div className={styles.aim}>
            <p className={styles.where} role="status" aria-label="Aim">
              {note}
            </p>
          </div>
        )}
        <div className={choosing ? styles.choices : styles.actions}>
          {choosing ? (
            choosing.map(({ id, label, risk }) => (
              <button
                key={id}
                type="button"
                className={`${ui.buttonSecondary} ${styles.choice}`}
                onPointerDown={(event) => pressed(event, id)}
                // Enter and Space; a pointer has already chosen by now.
                onClick={() => act(null, id)}
                aria-disabled={phase === "acting"}
              >
                {label}
                <RiskTag risk={risk} />
              </button>
            ))
          ) : (
            <>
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
            </>
          )}
          {shown ? (
            <button
              type="button"
              className={ui.buttonSecondary}
              onClick={replay}
              aria-disabled={phase === "replaying"}
            >
              Watch in slow motion
            </button>
          ) : null}
        </div>
        <p id="timed-help" className={styles.help}>
          {help}
        </p>
      </div>
    </>
  );
}
