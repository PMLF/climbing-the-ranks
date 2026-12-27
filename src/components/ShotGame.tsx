"use client";

import { useState } from "react";
import { describeResult, PRACTICE, takeShot, type Aim, type Chance } from "@/game/pitch/aim";
import type { Flight } from "@/game/pitch/ball";
import { createRng } from "@/game/rng";
import { AimGame } from "./AimGame";
import { PRACTICE_CAST } from "./pitch/looks";
import { ShotScene } from "./pitch/ShotScene";
import type { AimedMatch } from "./TimedGame";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

/** A shot at a ball that waits. `chance` is the one that comes in a match. */
export function ShotGame({
  match,
  chance = PRACTICE,
}: {
  match?: AimedMatch<Aim, Flight>;
  chance?: Chance;
}) {
  const [rng] = useState(freshRng);
  return (
    <AimGame
      match={match}
      name="The shot"
      tally="scored"
      make={(canvas, events) => new ShotScene(canvas, events, chance, match?.cast ?? PRACTICE_CAST)}
      decide={(aim) => takeShot(aim, rng, chance)}
      describe={(flight) => ({
        words: describeResult(flight),
        good: flight.result === "goal",
      })}
      onAgain={(scene) => scene.begin()}
    />
  );
}
