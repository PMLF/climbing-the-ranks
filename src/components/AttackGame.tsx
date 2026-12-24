"use client";

import { useRef, useState } from "react";
import { describeAim, describeResult, type Aim } from "@/game/pitch/aim";
import { decideAttack, type Attack, type Decision, type Skill } from "@/game/pitch/attack";
import { breakFrom, type Break } from "@/game/pitch/break";
import { createRng } from "@/game/rng";
import { AttackScene } from "./pitch/AttackScene";
import { PRACTICE_CAST } from "./pitch/looks";
import { TimedGame, type InMatch } from "./TimedGame";

const FIRST_AIM: Aim = { x: -2.2, y: 0.8 };
const PRACTICE_SKILL: Skill = { unsteady: 1.2, window: 0.42, finish: 0.65, support: 0.3 };

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

export const ATTACK_CHOICES = [
  { id: "pass", label: "Pass", risk: "safe" },
  { id: "shoot", label: "Shoot", risk: "balanced" },
  { id: "through", label: "Through ball", risk: "risky" },
] as const;

const WORDS: Record<Exclude<Attack["ending"], "goal" | "missed">, string> = {
  kept: "Good pass",
  assist: "Goal! You set it up",
  "mate saved": "The keeper saves it",
  "cut out": "Cut out",
  offside: "Offside",
  tackled: "Tackled",
};

function describe({ ending, shot }: Attack) {
  const words =
    ending === "goal" || ending === "missed" ? describeResult(shot!.flight) : WORDS[ending];
  return { words, good: ending === "goal" || ending === "assist" };
}

/** In a match, `on` is how this break looks and `skill` what this player can do. */
export function AttackGame({
  match,
  on,
  skill = PRACTICE_SKILL,
}: {
  match?: InMatch<Decision, Attack>;
  on?: Break;
  skill?: Skill;
}) {
  const [first] = useState(() => on ?? breakFrom(freshRng()));
  const served = useRef(first);
  const [aim, setAim] = useState(FIRST_AIM);
  return (
    <TimedGame
      match={match}
      name="The attack"
      choices={ATTACK_CHOICES}
      tally="scored"
      wide
      note={`Shot: ${describeAim(aim).toLowerCase()}`}
      help="Choose before the defender reaches you: tap the free team-mate, the goal, or the large circle to play the ball in behind. Wait until that circle is full: too early is cut out, too late is offside. On a keyboard, press 1, 2 or 3; the arrow keys aim the shot."
      make={(canvas, events) =>
        new AttackScene(
          canvas,
          events,
          skill,
          first,
          FIRST_AIM,
          setAim,
          match?.cast ?? PRACTICE_CAST,
        )
      }
      decide={(decision) => decideAttack(served.current, decision, skill, freshRng())}
      describe={describe}
      onAgain={(scene) => {
        served.current = breakFrom(freshRng());
        if (scene instanceof AttackScene) scene.serve(served.current);
      }}
    />
  );
}
