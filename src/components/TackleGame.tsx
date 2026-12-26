"use client";

import { useRef, useState } from "react";
import {
  decideTackle,
  duelOf,
  type Duel,
  type Tackle,
  type TackleResult,
} from "@/game/pitch/tackle";
import { createRng } from "@/game/rng";
import { PRACTICE_CAST } from "./pitch/looks";
import { TackleScene } from "./pitch/TackleScene";
import { TimedGame, type InMatch } from "./TimedGame";

const WORDS: Record<TackleResult, string> = {
  won: "Ball won!",
  loose: "Loose ball",
  foul: "Foul",
  beaten: "He is past you",
};
const PRACTICE_WINDOW = 0.32;
const anyDuel = () => {
  const rng = createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);
  return duelOf(PRACTICE_WINDOW, rng, rng.pick(["slide", "stand"]));
};

/** `duel` is the one that comes in a match. */
export function TackleGame({ match, duel }: { match?: InMatch<number, Tackle>; duel?: Duel }) {
  const [first] = useState(() => duel ?? anyDuel());
  const faced = useRef(first);
  return (
    <TimedGame
      match={match}
      name="The tackle"
      verb="Tackle"
      tally="won"
      help="Go in when he has pushed the ball away from his feet: the circle around it is full. The further he pushes it, the longer you have. Too early or too late and you take the man. Tap the picture, the button or Space."
      make={(canvas, events) =>
        new TackleScene(canvas, events, first, match?.cast ?? PRACTICE_CAST)
      }
      decide={(start) => decideTackle(start, faced.current)}
      describe={({ result }) => ({ words: WORDS[result], good: result === "won" })}
      onAgain={(scene) => {
        faced.current = anyDuel();
        if (scene instanceof TackleScene) scene.face(faced.current);
      }}
    />
  );
}
