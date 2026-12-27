"use client";

import { useRef, useState } from "react";
import { describeResult, type Aim } from "@/game/pitch/aim";
import type { Header } from "@/game/pitch/header";
import { meet, wayOfMeeting, type Meeting } from "@/game/pitch/meeting";
import type { Followed, Tried } from "@/game/pitch/rebound";
import { createRng } from "@/game/rng";
import { finishAt, headerAt, inACrowd } from "@/game/shots";
import { AimGame } from "./AimGame";
import { describeAll } from "./described";
import { MeetingScene } from "./pitch/MeetingScene";
import { usePracticeCast } from "./DrillContext";
import type { AimedMatch } from "./TimedGame";
import { useSeed } from "./useSeed";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

/** One of each kind, from anywhere it makes sense. */
function anyMeeting(by: Meeting["by"]): Meeting {
  const rng = freshRng();
  const right = rng.next() * 3 - 1.5;
  const meeting =
    by === "head"
      ? headerAt({ right, out: 6.5 + rng.next() * 2.5 }, 3, rng)
      : finishAt({ right, out: 10 + rng.next() * 7, drops: rng.chance(0.4) }, 4, rng);
  return inACrowd(meeting, rng);
}

/** A cross to send at goal first time. `meeting` is the one that comes in a match. */
function MeetingGame({
  match,
  meeting,
  by,
}: {
  match?: AimedMatch<Tried<Aim>, Followed<Header>>;
  meeting?: Meeting;
  by: Meeting["by"];
}) {
  const [first] = useState(() => wayOfMeeting(meeting ?? anyMeeting(by)));
  const served = useRef(first);
  const { rng, next } = useSeed();
  const practice = usePracticeCast();
  return (
    <AimGame
      match={match}
      name={by === "head" ? "The header" : "The finish"}
      tally="scored"
      make={(canvas, events) => new MeetingScene(canvas, events, first, match?.cast ?? practice)}
      decide={(tried) => meet(served.current, tried, rng())}
      describe={({ play: { flight }, loose }) =>
        describeAll({ words: describeResult(flight!), good: flight!.result === "goal" }, loose)
      }
      onAgain={(scene) => {
        next();
        served.current = wayOfMeeting(anyMeeting(by));
        if (scene instanceof MeetingScene) scene.serve(served.current);
      }}
    />
  );
}

type Props = { match?: AimedMatch<Tried<Aim>, Followed<Header>>; meeting?: Meeting };
export const HeaderGame = (props: Props) => <MeetingGame {...props} by="head" />;
export const FinishGame = (props: Props) => <MeetingGame {...props} by="foot" />;
