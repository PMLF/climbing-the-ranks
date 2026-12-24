"use client";

import { useRef, useState } from "react";
import { decideDive, faceShot, type Dive, type Faced, type KeeperPlay } from "@/game/pitch/dive";
import { createRng } from "@/game/rng";
import { KeeperScene } from "./pitch/KeeperScene";
import { PRACTICE_CAST } from "./pitch/looks";
import { TimedGame, type InMatch } from "./TimedGame";

/** A shot from anywhere around the edge of the box. */
function anyShot(): Faced {
  const rng = createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);
  return faceShot(rng, { right: rng.next() * 8 - 4, out: 16 + rng.next() * 6 });
}

/** `shot` is the one to face in a match, and how well the keeper reads it. */
export function KeeperGame({
  match,
  shot,
}: {
  match?: InMatch<Dive, KeeperPlay>;
  shot?: { faced: Faced; blur: number };
}) {
  const [first] = useState(() => shot?.faced ?? anyShot());
  const faced = useRef(first);
  const blur = shot?.blur ?? 0.85;
  return (
    <TimedGame
      match={match}
      name="The save"
      verb="Dive"
      tally="saved"
      wide
      help="The ball is going somewhere inside the ring, and the ring closes in as you read the shot. Dive early to reach the corners, or wait to be surer. Tap where you want to dive; the button and Space go for the middle of the ring."
      make={(canvas, events) =>
        new KeeperScene(canvas, events, first, blur, match?.cast ?? PRACTICE_CAST)
      }
      decide={(dive) => decideDive(faced.current, dive)}
      describe={({ saved }) => ({ words: saved ? "Saved!" : "Goal", good: saved })}
      onAgain={(scene) => {
        faced.current = anyShot();
        if (scene instanceof KeeperScene) scene.face(faced.current);
      }}
    />
  );
}
