"use client";

import { describeResult } from "@/game/pitch/aim";
import { describeMate } from "@/game/pitch/mate";
import { useRef, useState } from "react";
import { layItOff, type LaidOff, type LayOff } from "@/game/pitch/layoff";
import type { Followed, Tried } from "@/game/pitch/rebound";
import type { Target } from "@/game/pitch/open";
import { createRng } from "@/game/rng";
import { layOffAt } from "@/game/shots";
import { AimGame } from "./AimGame";
import { describeAll } from "./described";
import { LayOffScene } from "./pitch/LayOffScene";
import { usePracticeCast } from "./DrillContext";
import type { AimedMatch } from "./TimedGame";
import { useSeed } from "./useSeed";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

function anyLayOff(by: LayOff["by"]): LayOff {
  const rng = freshRng();
  const right = rng.next() * 5 - 2.5;
  const out = by === "head" ? 5.5 + rng.next() * 3 : 7.5 + rng.next() * 4;
  if (by === "foot" && rng.chance(0.35)) {
    return layOffAt({ by, right, out: out + 3, held: true }, 4, rng);
  }
  return layOffAt({ by, right, out }, 4, rng);
}

const WORDS: Record<Exclude<LaidOff["result"], "mate saved" | "missed">, string> = {
  assist: "He scores!",
  loose: "To nobody",
  goal: "Goal!",
};

/** `ball` is the one that comes in a match. */
export function LayOffGame({
  match,
  ball,
}: {
  match?: AimedMatch<Tried<Target>, Followed<LaidOff>>;
  ball?: LayOff;
}) {
  const [first] = useState(() => ball ?? anyLayOff(freshRng().pick(["head", "foot"] as const)));
  const served = useRef(first);
  const { rng, next } = useSeed();
  const practice = usePracticeCast();
  return (
    <AimGame
      match={match}
      name="The lay-off"
      tally="scored"
      make={(canvas, events) => new LayOffScene(canvas, events, first, match?.cast ?? practice)}
      decide={(tried) => layItOff(tried, served.current, rng())}
      describe={({ play: { result, flight }, loose }) =>
        describeAll(
          {
            words:
              result === "mate saved"
                ? describeMate(flight!)
                : result === "missed"
                  ? flight!.result === "blocked"
                    ? "Blocked"
                    : describeResult(flight!)
                  : WORDS[result],
            good: result === "assist" || result === "goal",
          },
          loose,
        )
      }
      onAgain={(scene) => {
        next();
        served.current = anyLayOff(first.by);
        if (scene instanceof LayOffScene) scene.serve(served.current);
      }}
    />
  );
}
