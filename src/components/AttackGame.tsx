"use client";

import { useRef, useState } from "react";
import { describeAim, describeResult, type Aim } from "@/game/pitch/aim";
import { openPlay, TEMPLATES } from "@/game/pitch/generate";
import {
  decideOpen,
  type Act,
  type Attack,
  type Decision,
  type OpenPlay,
  type Skill,
} from "@/game/pitch/open";
import { createRng } from "@/game/rng";
import { AttackScene } from "./pitch/AttackScene";
import { PRACTICE_CAST } from "./pitch/looks";
import { TimedGame, type InMatch } from "./TimedGame";

const FIRST_AIM: Aim = { x: -2.2, y: 0.8 };
const PRACTICE_SKILL: Skill = {
  unsteady: 1.2,
  reach: 0.85,
  window: 0.46,
  finish: { safe: 0.3, balanced: 0.45, risky: 0.65 },
};

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

function freshPlay(): OpenPlay {
  const rng = freshRng();
  // Practice is at one goal, so without the one that starts at the other.
  return openPlay(rng.pick(TEMPLATES.filter((template) => template !== "sweeper")), rng);
}

function labelOf(act: Act): string {
  if (act.kind === "shoot") return "Shoot";
  if (act.kind === "carry") return act.shoot ? "Take him on and shoot" : "Take him on";
  if (act.lofted) return "Long pass";
  return act.to === "runner" ? "Through ball" : "Pass";
}

const choicesOf = ({ acts }: OpenPlay) =>
  (["safe", "balanced", "risky"] as const).map((risk) => ({
    id: risk,
    label: labelOf(acts[risk]),
    risk,
  }));

const WORDS: Record<Exclude<Attack["ending"], "goal" | "missed">, string> = {
  kept: "Good pass",
  past: "Past him",
  assist: "Goal! You set it up",
  "mate saved": "The keeper saves it",
  "cut out": "Cut out",
  offside: "Offside",
  tackled: "Tackled",
};
const GOOD: readonly Attack["ending"][] = ["goal", "assist", "kept", "past", "mate saved"];

function describe({ ending, shot }: Attack) {
  const words =
    ending === "goal" || ending === "missed" ? describeResult(shot!.flight) : WORDS[ending];
  return { words, good: GOOD.includes(ending) };
}

/** In a match, `on` is how this attack looks and `skill` what this player can do. */
export function AttackGame({
  match,
  on,
  skill = PRACTICE_SKILL,
}: {
  match?: InMatch<Decision, Attack>;
  on?: OpenPlay;
  skill?: Skill;
}) {
  const [play, setPlay] = useState(() => on ?? freshPlay());
  const served = useRef(play);
  const [aim, setAim] = useState(FIRST_AIM);
  const shoots = Object.values(play.acts).some(
    (act) => act.kind === "shoot" || (act.kind === "carry" && act.shoot),
  );
  return (
    <TimedGame
      match={match}
      name="The attack"
      choices={choicesOf(play)}
      tally="came off"
      wide
      note={shoots ? `Shot: ${describeAim(aim).toLowerCase()}` : "No shot from here"}
      help="Choose before the defender reaches you. The circles show where a pass would be met, or where to run. A full circle is on; if not, someone can get to it. No circle means offside. Tap a circle, a team-mate or the goal. On a keyboard, press 1, 2 or 3; the arrow keys aim the shot."
      make={(canvas, events) =>
        new AttackScene(
          canvas,
          events,
          skill,
          served.current,
          FIRST_AIM,
          setAim,
          match?.cast ?? PRACTICE_CAST,
        )
      }
      decide={(decision) => decideOpen(served.current, decision, skill, freshRng())}
      describe={describe}
      onAgain={(scene) => {
        served.current = freshPlay();
        setPlay(served.current);
        if (scene instanceof AttackScene) scene.serve(served.current);
      }}
    />
  );
}
