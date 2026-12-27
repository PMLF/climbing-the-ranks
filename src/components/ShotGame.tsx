"use client";

import { useState } from "react";
import { describeResult, PRACTICE, type Aim, type Chance } from "@/game/pitch/aim";
import type { Flight } from "@/game/pitch/ball";
import { takeChance, type Followed, type Tried } from "@/game/pitch/rebound";
import { createRng } from "@/game/rng";
import { withOthers } from "@/game/shots";
import { AimGame } from "./AimGame";
import { describeAll } from "./described";
import { usePracticeCast } from "./DrillContext";
import { ShotScene } from "./pitch/ShotScene";
import type { AimedMatch } from "./TimedGame";
import { useSeed } from "./useSeed";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

/** A shot at a ball that waits. `chance` is the one that comes in a match. */
export function ShotGame({
  match,
  chance: given,
}: {
  match?: AimedMatch<Tried<Aim>, Followed<Flight>>;
  chance?: Chance;
}) {
  const [chance] = useState(() =>
    match && given ? given : withOthers(given ?? PRACTICE, freshRng()),
  );
  const { rng, next } = useSeed();
  const practice = usePracticeCast();
  return (
    <AimGame
      match={match}
      name="The shot"
      tally="scored"
      make={(canvas, events) => new ShotScene(canvas, events, chance, match?.cast ?? practice)}
      decide={(tried) => takeChance(tried, chance, rng())}
      describe={({ play, loose }) =>
        describeAll({ words: describeResult(play), good: play.result === "goal" }, loose)
      }
      onAgain={(scene) => {
        next();
        scene.begin();
      }}
    />
  );
}
