"use client";

import { decideTackle, type Tackle, type TackleResult } from "@/game/pitch/tackle";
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

/** `window` is how many seconds of each touch are good enough to win the ball. */
export function TackleGame({
  match,
  window = PRACTICE_WINDOW,
}: {
  match?: InMatch<number, Tackle>;
  window?: number;
}) {
  return (
    <TimedGame
      match={match}
      name="The tackle"
      verb="Tackle"
      tally="won"
      help="Slide in when he has pushed the ball away from his feet: the circle around it is full. Too early or too late and you take the man. Tap the picture, the button or Space."
      make={(canvas, events) =>
        new TackleScene(canvas, events, window, match?.cast ?? PRACTICE_CAST)
      }
      decide={(start) => decideTackle(start, window)}
      describe={({ result }) => ({ words: WORDS[result], good: result === "won" })}
    />
  );
}
