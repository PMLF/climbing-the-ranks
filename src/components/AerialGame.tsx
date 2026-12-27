"use client";

import { useRef, useState } from "react";
import { decideAerial, highBall, type Aerial, type Duty, type HighBall } from "@/game/pitch/aerial";
import { createRng } from "@/game/rng";
import { AerialScene } from "./pitch/AerialScene";
import { usePracticeCast } from "./DrillContext";
import { TimedGame, type InMatch } from "./TimedGame";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

function anyBall(duty: Duty): HighBall {
  const rng = freshRng();
  const spot = { right: rng.next() * 4 - 2, out: 5 + rng.next() * 3 };
  return highBall(duty, spot, rng.chance(0.5) ? 1 : -1, 0.22);
}

const WORDS: Record<Duty, Record<Aerial["result"], string>> = {
  head: { won: "Headed clear!", loose: "Only half away", lost: "He gets there first" },
  catch: { won: "Caught!", loose: "Dropped", lost: "You miss it" },
  punch: { won: "Punched clear!", loose: "A weak punch", lost: "You miss it" },
};

/** `ball` is the one that comes in a match. */
export function AerialGame({ match, ball }: { match?: InMatch<number, Aerial>; ball?: HighBall }) {
  const [first] = useState(
    () => ball ?? anyBall(freshRng().pick(["head", "catch", "punch"] as const)),
  );
  const served = useRef(first);
  const { duty } = first;
  const practice = usePracticeCast();
  return (
    <TimedGame
      match={match}
      name="The high ball"
      verb={duty === "catch" ? "Catch it" : duty === "punch" ? "Punch it" : "Jump"}
      tally="won"
      wide
      help="Tap when the circle is full."
      make={(canvas, events) => new AerialScene(canvas, events, first, match?.cast ?? practice)}
      decide={(at) => decideAerial(at, served.current, freshRng())}
      describe={({ result }) => ({ words: WORDS[duty][result], good: result === "won" })}
      onAgain={(scene) => {
        served.current = anyBall(duty);
        if (scene instanceof AerialScene) scene.serve(served.current);
      }}
    />
  );
}
