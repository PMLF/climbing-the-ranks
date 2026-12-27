"use client";

import { useRef, useState } from "react";
import { describeResult, type Aim } from "@/game/pitch/aim";
import type { Header } from "@/game/pitch/header";
import { wayOfMeeting, type Meeting } from "@/game/pitch/meeting";
import { createRng } from "@/game/rng";
import { finishAt, headerAt } from "@/game/shots";
import { AimGame } from "./AimGame";
import { MeetingScene } from "./pitch/MeetingScene";
import { PRACTICE_CAST } from "./pitch/looks";
import type { AimedMatch } from "./TimedGame";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

/** One of each kind, from anywhere it makes sense. */
function anyMeeting(by: Meeting["by"]): Meeting {
  const rng = freshRng();
  const right = rng.next() * 3 - 1.5;
  return by === "head"
    ? headerAt({ right, out: 6.5 + rng.next() * 2.5 }, 3, rng)
    : finishAt({ right, out: 10 + rng.next() * 7, drops: rng.chance(0.4) }, 4, rng);
}

/** A cross to send at goal first time. `meeting` is the one that comes in a match. */
function MeetingGame({
  match,
  meeting,
  by,
}: {
  match?: AimedMatch<Aim, Header>;
  meeting?: Meeting;
  by: Meeting["by"];
}) {
  const [first] = useState(() => wayOfMeeting(meeting ?? anyMeeting(by)));
  const served = useRef(first);
  return (
    <AimGame
      match={match}
      name={by === "head" ? "The header" : "The finish"}
      tally="scored"
      make={(canvas, events) =>
        new MeetingScene(canvas, events, first, match?.cast ?? PRACTICE_CAST)
      }
      decide={(aim) => served.current.decide(aim, freshRng())}
      describe={({ flight }: Header) => ({
        words: describeResult(flight!),
        good: flight!.result === "goal",
      })}
      onAgain={(scene) => {
        served.current = wayOfMeeting(anyMeeting(by));
        if (scene instanceof MeetingScene) scene.serve(served.current);
      }}
    />
  );
}

type Props = { match?: AimedMatch<Aim, Header>; meeting?: Meeting };
export const HeaderGame = (props: Props) => <MeetingGame {...props} by="head" />;
export const FinishGame = (props: Props) => <MeetingGame {...props} by="foot" />;
