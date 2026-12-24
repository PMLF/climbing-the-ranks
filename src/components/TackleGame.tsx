"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from "react";
import { decideTackle, type Tackle, type TackleResult } from "@/game/pitch/tackle";
import { canDraw } from "./canDraw";
import { PRACTICE_CAST, type Cast } from "./pitch/looks";
import { TackleScene } from "./pitch/TackleScene";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/** A tackle that belongs to a match: made once, and it counts. */
export interface MatchTackle {
  window: number;
  cast: Cast;
  caption: string;
  /** Decides the tackle and keeps the result. `start` is null if it was never made. */
  take: (start: number | null) => Tackle | null;
  /** The run has started, so there is no going back. */
  onStart: () => void;
  onDone: () => void;
}

type Phase = "waiting" | "running" | "sliding" | "over" | "replaying";

const WORDS: Record<TackleResult, string> = {
  won: "Ball won!",
  loose: "Loose ball",
  foul: "Foul",
  beaten: "He is past you",
};
const PRACTICE_WINDOW = 0.32;

export function TackleGame({ match }: { match?: MatchTackle }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<TackleScene | null>(null);
  const [supported] = useState(canDraw);
  const [phase, setPhase] = useState<Phase>("waiting");
  const [known, setKnown] = useState<TackleResult | null>(null);
  const [results, setResults] = useState<readonly TackleResult[]>([]);

  function tackle(start: number | null) {
    const decided = match ? match.take(start) : decideTackle(start, PRACTICE_WINDOW);
    if (!decided) return;
    scene.current?.slide(decided);
    setPhase("sliding");
  }

  const tooLate = useEffectEvent(() => tackle(null));
  const build = useEffectEvent(
    (on: HTMLCanvasElement) =>
      new TackleScene(
        on,
        {
          onTooLate: () => tooLate(),
          onResult: ({ result }) => {
            setKnown(result);
            setResults((all) => [...all, result]);
          },
          onEnd: () => setPhase("over"),
        },
        match?.window ?? PRACTICE_WINDOW,
        match?.cast ?? PRACTICE_CAST,
      ),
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

  function act() {
    if (!scene.current) return;
    if (phase === "waiting") {
      match?.onStart();
      scene.current.begin();
      setPhase("running");
    } else if (phase === "running") tackle(scene.current.now);
    else if (phase === "over" || phase === "replaying") {
      if (match) return match.onDone();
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
  const pressed = () => {
    if (phase === "running") act();
  };

  function keyed(event: KeyboardEvent) {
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
  const won = results.filter((result) => result === "won").length;
  const label = shown ? (match ? "Play on" : "Again") : phase === "waiting" ? "Start" : "Tackle";
  return (
    <>
      <div
        className={styles.stage}
        role="application"
        aria-label="The tackle"
        aria-describedby="tackle-help"
        tabIndex={0}
        onKeyDown={keyed}
        onPointerDown={pressed}
      >
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        <p className={styles.tally}>{match?.caption ?? `${won} won from ${results.length}`}</p>
        <p className={`${styles.result} ${known ? styles.resultShown : ""}`} role="status">
          {known ? WORDS[known] : ""}
        </p>
      </div>
      <div className={styles.controls}>
        <div className={styles.actions}>
          {/* One button that changes its words, so keyboard focus stays on it. */}
          <button
            type="button"
            className={ui.button}
            onPointerDown={pressed}
            onClick={phase === "running" ? undefined : act}
            onKeyDown={keyed}
            aria-disabled={phase === "sliding"}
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
              Watch in slow motion
            </button>
          ) : null}
        </div>
        <p id="tackle-help" className={styles.help}>
          Slide in when he has pushed the ball away from his feet: the circle around it is full. Too
          early or too late and you take the man. Tap the picture, the button or Space.
        </p>
      </div>
    </>
  );
}
