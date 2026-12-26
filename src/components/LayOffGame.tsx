"use client";

import { useRef, useState } from "react";
import { decideLayOff, type LaidOff, type LayOff } from "@/game/pitch/layoff";
import { createRng } from "@/game/rng";
import { layOffAt } from "@/game/shots";
import { LayOffScene } from "./pitch/LayOffScene";
import { PRACTICE_CAST } from "./pitch/looks";
import { TimedGame, type InMatch } from "./TimedGame";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

function anyLayOff(by: LayOff["by"]): LayOff {
  const rng = freshRng();
  const right = rng.next() * 5 - 2.5;
  const out = by === "head" ? 5.5 + rng.next() * 3 : 7.5 + rng.next() * 4;
  if (by === "foot" && rng.chance(0.35)) {
    return layOffAt({ by, right, out: out + 3, held: true }, 4, rng, "safe");
  }
  return layOffAt({ by, right, out }, 4, rng, "safe");
}

const WORDS: Record<LaidOff["result"], string> = {
  assist: "He scores!",
  "mate saved": "His shot is saved",
  loose: "Short of him",
  missed: "You miss it",
};

/** `ball` is the one that comes in a match. */
export function LayOffGame({ match, ball }: { match?: InMatch<number, LaidOff>; ball?: LayOff }) {
  const [first] = useState(() => ball ?? anyLayOff(freshRng().pick(["head", "foot"] as const)));
  const served = useRef(first);
  const head = first.by === "head";
  return (
    <TimedGame
      match={match}
      name="The lay-off"
      verb={head ? "Head it to him" : "Lay it off"}
      tally="scored"
      help={`${head ? "Jump when the circle in the air is full" : "Go when the circle on the grass is full"}, and the ball goes to the ring your team-mate is running to. Too early or too late and it never gets there. Tap the picture, the button or Space.`}
      make={(canvas, events) =>
        new LayOffScene(canvas, events, first, match?.cast ?? PRACTICE_CAST)
      }
      decide={(at) => decideLayOff(at, served.current, freshRng())}
      describe={({ result }) => ({
        words: WORDS[result],
        good: result === "assist",
      })}
      onAgain={(scene) => {
        served.current = anyLayOff(first.by);
        if (scene instanceof LayOffScene) scene.serve(served.current);
      }}
    />
  );
}
