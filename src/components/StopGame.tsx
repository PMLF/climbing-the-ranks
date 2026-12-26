"use client";

import { useRef, useState } from "react";
import {
  decideStop,
  isBehind,
  stopOf,
  type Stop,
  type Stopped,
  type StopStyle,
} from "@/game/pitch/stop";
import { createRng } from "@/game/rng";
import { PRACTICE_CAST } from "./pitch/looks";
import { StopScene } from "./pitch/StopScene";
import { TimedGame, type InMatch } from "./TimedGame";

const STYLES = ["stand", "throw", "nick", "stay", "round", "front"] as const;
const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

function anyStop(style: StopStyle): Stop {
  const rng = freshRng();
  const out = isBehind(style) ? 20 + rng.next() * 4 : 11 + rng.next() * 3;
  return stopOf(style, { right: rng.next() * 8 - 4, out }, rng.chance(0.5) ? 1 : -1, 0.24, rng);
}

const VERBS: Record<StopStyle, string> = {
  stand: "Stand up to it",
  throw: "Throw yourself",
  nick: "Go for the ball",
  stay: "Foot in",
  round: "Go round him",
  front: "Step in front",
};

/** `stop` is the one that comes in a match. */
export function StopGame({ match, stop }: { match?: InMatch<number, Stopped>; stop?: Stop }) {
  const [first] = useState(() => stop ?? anyStop(freshRng().pick(STYLES)));
  const served = useRef(first);
  const behind = isBehind(first.style);
  const words: Record<Stopped["result"], string> = behind
    ? { won: "Ball won!", loose: "Loose ball", lost: "He turns past you" }
    : { won: "Blocked!", loose: "Out for a corner", lost: "He gets his shot away" };
  if (first.style === "nick") Object.assign(words, { won: "Ball won!", loose: "Loose ball" });
  return (
    <TimedGame
      match={match}
      name={behind ? "The striker" : "The block"}
      verb={VERBS[first.style]}
      tally="stopped"
      help="Go when the circle around the ball is full. Too early or too late and he gets away from you. Tap the picture, the button or Space."
      make={(canvas, events) => new StopScene(canvas, events, first, match?.cast ?? PRACTICE_CAST)}
      decide={(at) => decideStop(at, served.current, freshRng())}
      describe={({ result }) => ({ words: words[result], good: result === "won" })}
      onAgain={(scene) => {
        served.current = anyStop(first.style);
        if (scene instanceof StopScene) scene.serve(served.current);
      }}
    />
  );
}
