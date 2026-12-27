"use client";

import { useRef, useState } from "react";
import { describeResult } from "@/game/pitch/aim";
import { practicePlay } from "@/game/pitch/generate";
import { describeMate } from "@/game/pitch/mate";
import {
  playOpenOut,
  type Attack,
  type Decision,
  type OpenPlay,
  type Skill,
} from "@/game/pitch/open";
import type { Followed, Tried } from "@/game/pitch/rebound";
import { createRng } from "@/game/rng";
import { AimGame } from "./AimGame";
import { describeAll } from "./described";
import { AttackScene } from "./pitch/AttackScene";
import { usePracticeCast } from "./DrillContext";
import type { AimedMatch } from "./TimedGame";
import { useSeed } from "./useSeed";

const PRACTICE_SKILL: Skill = {
  unsteady: 1.2,
  stray: 0.75,
  reach: 0.85,
  past: 0.6,
  finish: { safe: 0.3, balanced: 0.45, risky: 0.65 },
};

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

const freshPlay = (): OpenPlay => practicePlay(freshRng());

const WORDS: Record<Exclude<Attack["ending"], "goal" | "missed" | "mate saved">, string> = {
  kept: "Good pass",
  past: "Past him",
  assist: "Goal! You set it up",
  "cut out": "Cut out",
  offside: "Offside",
  astray: "To nobody",
  tackled: "Tackled",
};
const GOOD: readonly Attack["ending"][] = ["goal", "assist", "kept", "past", "mate saved"];

function describe({ ending, shot }: Attack) {
  const words =
    ending === "goal" || ending === "missed"
      ? describeResult(shot!.flight)
      : ending === "mate saved"
        ? describeMate(shot!.flight)
        : WORDS[ending];
  return { words, good: GOOD.includes(ending) };
}

/** In a match, `on` is how this attack looks and `skill` what this player can do. */
export function AttackGame({
  match,
  on,
  skill = PRACTICE_SKILL,
}: {
  match?: AimedMatch<Tried<Decision>, Followed<Attack>>;
  on?: OpenPlay;
  skill?: Skill;
}) {
  const [first] = useState(() => on ?? freshPlay());
  const served = useRef(first);
  const { rng, next } = useSeed();
  const practice = usePracticeCast();
  return (
    <AimGame
      match={match}
      name="The attack"
      tally="came off"
      make={(canvas, events) =>
        new AttackScene(canvas, events, skill, first, match?.cast ?? practice)
      }
      decide={(tried) => playOpenOut(served.current, tried, skill, rng())}
      describe={({ play, loose }) => describeAll(describe(play), loose)}
      onAgain={(scene) => {
        next();
        served.current = freshPlay();
        if (scene instanceof AttackScene) scene.serve(served.current);
      }}
    />
  );
}
