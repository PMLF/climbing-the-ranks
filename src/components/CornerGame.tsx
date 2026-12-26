"use client";

import { useRef, useState } from "react";
import {
  cornerOf,
  decideCorner,
  DELIVERIES,
  DELIVERY_RISK,
  type Corner,
  type CornerPlay,
  type CornerSkill,
  type Delivery,
} from "@/game/pitch/corner";
import { createRng } from "@/game/rng";
import { CornerScene } from "./pitch/CornerScene";
import { PRACTICE_CAST } from "./pitch/looks";
import { TimedGame, type InMatch } from "./TimedGame";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);
const PRACTICE_SKILL: CornerSkill = { room: 1.4, finish: 0.5, direct: 0.15 };

const LABELS: Record<Delivery, string> = {
  short: "Short",
  near: "Near post",
  far: "Far post",
  direct: "Straight at goal",
};
const WORDS: Record<CornerPlay["ending"], string> = {
  kept: "You keep the ball",
  lost: "He was marked",
  assist: "Goal! You set it up",
  "mate saved": "The keeper saves it",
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
  match?: InMatch<Delivery, CornerPlay>;
  on?: Corner;
  skill?: CornerSkill;
}) {
  const [first] = useState(() => on ?? cornerOf(freshRng()));
  const served = useRef(first);
  return (
    <TimedGame
      match={match}
      name="The corner"
      choices={DELIVERIES.map((id) => ({ id, label: LABELS[id], risk: DELIVERY_RISK[id] }))}
      tally="came off"
      wide
      help="Choose where it goes before you reach the ball. The circles show how much room each team-mate has: when one is full, he has lost his marker. Tap a circle or the goal, or press a button. On a keyboard, press 1 to 4."
      make={(canvas, events) =>
        new CornerScene(canvas, events, skill, first, match?.cast ?? PRACTICE_CAST)
      }
      decide={(to) => decideCorner(to, served.current, skill, freshRng())}
      describe={({ ending }) => ({ words: WORDS[ending], good: GOOD.includes(ending) })}
      onAgain={(scene) => {
        served.current = cornerOf(freshRng());
        if (scene instanceof CornerScene) scene.serve(served.current);
      }}
    />
  );
}
