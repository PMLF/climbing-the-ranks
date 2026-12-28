"use client";

import { NoPicture } from "./NoPicture";
import { Arrow, SwipeHand } from "./Swipe";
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
import type { Timing } from "@/game/pitch/steady";
import type { Cast } from "./pitch/looks";
import type { Pointed, TimedEvents, TimedScene } from "./pitch/TimedScene";
import { DrillContext } from "./DrillContext";
import { TimingSign } from "./TimingSign";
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
  /** How well it was timed, where that is known. */
  timing?: Timing | null;
}

/** Letting go nearer to where the finger went down than this, in pixels, is a tap. */
const TAP = 14;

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
  swipe = false,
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
  /** Whether the finger says which way and how far, and not only when. */
  swipe?: boolean;
  /** For practice: before another go. */
  onAgain?: (scene: TimedScene<Input, Play>) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const finger = useRef<{ id: number; at: Pointed } | null>(null);
  const [swiped, setSwiped] = useState<{ from: Pointed; to: Pointed } | null>(null);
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

  function act(point: Pointed | null = null, from: Pointed | null = null) {
    if (!scene.current) return;
    if (phase === "waiting") {
      match?.onStart();
      scene.current.begin();
      setPhase("running");
      // The button goes away: there is only the finger, or the space bar.
      if (swipe) stage.current?.focus({ preventScroll: true });
    } else if (phase === "running") {
      scene.current.act(point, from);
    } else if (phase === "over" || phase === "replaying") {
      if (match) return match.onDone();
      if (drill) return drill.onDone(won > 0);
      onAgain?.(scene.current);
      scene.current.reset();
      setKnown(null);
      setPhase("waiting");
    }
  }

  const won = results.filter(({ good }) => good).length;
  const onRetry = match?.onRetry ?? drill?.onRetry;
  const onwards = match ? "Play on" : drill ? "Continue" : "Again";

  function replay() {
    if (phase !== "over") return;
    scene.current?.replay();
    setPhase("replaying");
  }

  /** The moment a finger or button goes down counts, not when it comes up again. */
  const pressed = (event: PointerEvent) => {
    if (phase === "running" && event.button === 0) act();
  };

  function pointed(event: PointerEvent<HTMLDivElement>): Pointed {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - left) / width) * 2 - 1,
      y: 1 - ((event.clientY - top) / height) * 2,
    };
  }

  function touched(event: PointerEvent<HTMLDivElement>) {
    if (phase !== "running" || !event.isPrimary || event.button !== 0) return;
    if (!swipe) return act(pointed(event));
    event.currentTarget.setPointerCapture(event.pointerId);
    finger.current = { id: event.pointerId, at: pointed(event) };
  }

  function moved(event: PointerEvent<HTMLDivElement>) {
    const start = finger.current;
    const from = scene.current?.swipedFrom;
    if (!start || !from || start.id !== event.pointerId) return;
    const to = pointed(event);
    setSwiped({ from, to: { x: from.x + to.x - start.at.x, y: from.y + to.y - start.at.y } });
  }

  function lifted(event: PointerEvent<HTMLDivElement>) {
    const start = finger.current;
    if (!start || start.id !== event.pointerId) return;
    letGo();
    if (phase !== "running") return;
    const to = pointed(event);
    const { width, height } = event.currentTarget.getBoundingClientRect();
    const far = Math.hypot((to.x - start.at.x) * width, (to.y - start.at.y) * height) / 2;
    // A tap goes for that spot, for anyone who would rather not swipe.
    act(to, far > TAP ? start.at : null);
  }

  function letGo() {
    finger.current = null;
    setSwiped(null);
  }

  function keyed(event: KeyboardEvent) {
    if (event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) act();
  }

  if (!supported) return <NoPicture />;

  const shown = phase === "over" || phase === "replaying";
  const label = shown ? onwards : phase === "waiting" ? "Start" : verb;
  const caption = match?.caption ?? (drill ? "Training" : `${won} ${tally} from ${results.length}`);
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
        onPointerMove={moved}
        onPointerUp={lifted}
        onPointerCancel={letGo}
      >
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        {swiped && phase === "running" ? <Arrow {...swiped} /> : null}
        {swipe && phase === "waiting" ? <SwipeHand /> : null}
        <p className={styles.tally}>{caption}</p>
        <p className={`${styles.result} ${known ? styles.resultShown : ""}`} role="status">
          {known?.words} {known?.timing ? <TimingSign {...known.timing} /> : null}
        </p>
      </div>
      <div className={styles.controls}>
        <p id="timed-help" className={swipe ? ui.visuallyHidden : styles.hint}>
          {phase === "waiting" ? help : "\u00a0"}
        </p>
        <div className={styles.actions}>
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
          {/* One button that changes its words, so keyboard focus stays on it. */}
          <button
            type="button"
            className={`${ui.button} ${swipe && !shown && phase !== "waiting" ? styles.unseen : ""}`}
            onPointerDown={pressed}
            onClick={phase === "running" ? undefined : () => act()}
            onKeyDown={keyed}
            aria-disabled={phase === "acting"}
          >
            {label}
          </button>
        </div>
        {shown && onRetry ? (
          <button type="button" className={`${ui.linkButton} ${styles.retry}`} onClick={onRetry}>
            Try again
          </button>
        ) : null}
      </div>
    </>
  );
}
