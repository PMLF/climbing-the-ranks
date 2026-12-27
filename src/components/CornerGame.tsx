"use client";

import { useRef, useState } from "react";
import { describeMate } from "@/game/pitch/mate";
import {
  cornerOf,
  decideCorner,
  type Corner,
  type CornerPlay,
  type CornerSkill,
} from "@/game/pitch/corner";
import type { Spot } from "@/game/pitch/spot";
import { createRng } from "@/game/rng";
import { AimGame } from "./AimGame";
import { CornerScene } from "./pitch/CornerScene";
import { PRACTICE_CAST } from "./pitch/looks";
import type { AimedMatch } from "./TimedGame";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);
const PRACTICE_SKILL: CornerSkill = { room: 1.4, stray: 1.4, finish: 0.5, direct: 0.15 };

const WORDS: Record<Exclude<CornerPlay["ending"], "mate saved">, string> = {
  kept: "You keep the ball",
  lost: "He was marked",
  assist: "Goal! You set it up",
  cleared: "Headed away",
  goal: "Goal! Straight in",
  saved: "The keeper catches it",
  wide: "Over the bar",
};
const GOOD: readonly CornerPlay["ending"][] = ["kept", "assist", "mate saved", "goal"];

/** In a match, `on` is how this corner looks and `skill` what this player can do. */
export function CornerGame({
  match,
  on,
  skill = PRACTICE_SKILL,
}: {
  match?: AimedMatch<Spot, CornerPlay>;
  on?: Corner;
  skill?: CornerSkill;
}) {
  const [first] = useState(() => on ?? cornerOf(freshRng()));
  const served = useRef(first);
  return (
    <AimGame
      match={match}
      name="The corner"
      tally="came off"
      make={(canvas, events) =>
        new CornerScene(canvas, events, skill, first, match?.cast ?? PRACTICE_CAST)
      }
      decide={(to) => decideCorner(to, served.current, skill, freshRng())}
      describe={({ ending, flight }) => ({
        words: ending === "mate saved" ? describeMate(flight!) : WORDS[ending],
        good: GOOD.includes(ending),
      })}
      onAgain={(scene) => {
        served.current = cornerOf(freshRng());
        if (scene instanceof CornerScene) scene.serve(served.current);
      }}
    />
  );
}
