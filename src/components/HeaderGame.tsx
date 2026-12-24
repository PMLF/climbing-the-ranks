"use client";

import { useRef, useState } from "react";
import { describeAim, describeResult, type Aim, type Chance } from "@/game/pitch/aim";
import { decideHeader, headerFrom, type Header, type Leap } from "@/game/pitch/header";
import { createRng } from "@/game/rng";
import { HeaderScene } from "./pitch/HeaderScene";
import { PRACTICE_CAST } from "./pitch/looks";
import { TimedGame, type InMatch } from "./TimedGame";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

/** A cross to anywhere between the posts, near the penalty spot. */
function anyCross(): Chance {
  const rng = freshRng();
  return headerFrom(rng.next() * 3 - 1.5, 6.5 + rng.next() * 2.5, 2.1);
}

const FIRST_AIM: Aim = { x: -2.2, y: 0.8 };
const PRACTICE_WINDOW = 0.2;

function describe({ at, met, flight }: Header) {
  if (at === null) return { words: "It goes over you", good: false };
  if (!flight) return { words: "You miss it", good: false };
  const words = describeResult(flight);
  return {
    words: met === "badly" && flight.result === "saved" ? "Easy for the keeper" : words,
    good: flight.result === "goal",
  };
}

/** `cross` is the one to meet in a match, and how well this player times a jump. */
export function HeaderGame({
  match,
  cross,
}: {
  match?: InMatch<Leap, Header>;
  cross?: { chance: Chance; window: number };
}) {
  const [first] = useState(() => cross?.chance ?? anyCross());
  const served = useRef(first);
  const window = cross?.window ?? PRACTICE_WINDOW;
  const [aim, setAim] = useState(FIRST_AIM);
  return (
    <TimedGame
      match={match}
      name="The header"
      verb="Jump"
      tally="scored"
      note={describeAim(aim)}
      help="Jump when the circle in the air is full, by tapping the part of the goal you want to head it to. Too early or too late and the header is weak, or you miss it. With the button or Space it goes to the ring on the goal, which the arrow keys move."
      make={(canvas, events) =>
        new HeaderScene(
          canvas,
          events,
          first,
          window,
          FIRST_AIM,
          setAim,
          match?.cast ?? PRACTICE_CAST,
        )
      }
      decide={(leap) => decideHeader(leap, window, served.current, freshRng())}
      describe={describe}
      onAgain={(scene) => {
        served.current = anyCross();
        if (scene instanceof HeaderScene) scene.serve(served.current);
      }}
    />
  );
}
