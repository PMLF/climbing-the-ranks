"use client";

import { describeMate } from "@/game/pitch/mate";
import { useRef, useState } from "react";
import { decideLayOff, type LaidOff, type LayOff } from "@/game/pitch/layoff";
import type { Spot } from "@/game/pitch/spot";
import { createRng } from "@/game/rng";
import { layOffAt } from "@/game/shots";
import { AimGame } from "./AimGame";
import { LayOffScene } from "./pitch/LayOffScene";
import { PRACTICE_CAST } from "./pitch/looks";
import type { AimedMatch } from "./TimedGame";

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

const WORDS: Record<Exclude<LaidOff["result"], "mate saved">, string> = {
  assist: "He scores!",
  loose: "To nobody",
};

/** `ball` is the one that comes in a match. */
export function LayOffGame({ match, ball }: { match?: AimedMatch<Spot, LaidOff>; ball?: LayOff }) {
  const [first] = useState(() => ball ?? anyLayOff(freshRng().pick(["head", "foot"] as const)));
  const served = useRef(first);
  return (
    <AimGame
      match={match}
      name="The lay-off"
      tally="scored"
      make={(canvas, events) =>
        new LayOffScene(canvas, events, first, match?.cast ?? PRACTICE_CAST)
      }
      decide={(to) => decideLayOff(to, served.current, freshRng())}
      describe={({ result, flight }) => ({
        words: result === "mate saved" ? describeMate(flight!) : WORDS[result],
        good: result === "assist",
      })}
      onAgain={(scene) => {
        served.current = anyLayOff(first.by);
        if (scene instanceof LayOffScene) scene.serve(served.current);
      }}
    />
  );
}
