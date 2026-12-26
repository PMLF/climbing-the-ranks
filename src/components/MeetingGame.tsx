"use client";

import { useRef, useState } from "react";
import { describeAim, describeResult, type Aim } from "@/game/pitch/aim";
import type { Header, Leap } from "@/game/pitch/header";
import { wayOfMeeting, type Meeting } from "@/game/pitch/meeting";
import { createRng } from "@/game/rng";
import { finishAt, headerAt } from "@/game/shots";
import { MeetingScene } from "./pitch/MeetingScene";
import { PRACTICE_CAST } from "./pitch/looks";
import { TimedGame, type InMatch } from "./TimedGame";

const freshRng = () => createRng(crypto.getRandomValues(new Uint32Array(1))[0]!);

/** One of each kind, from anywhere it makes sense. */
function anyMeeting(by: Meeting["by"]): Meeting {
  const rng = freshRng();
  const right = rng.next() * 3 - 1.5;
  return by === "head"
    ? headerAt({ right, out: 6.5 + rng.next() * 2.5 }, 3, rng)
    : finishAt({ right, out: 10 + rng.next() * 7, drops: rng.chance(0.4) }, 4, rng);
}

const FIRST_AIM: Aim = { x: -2.2, y: 0.8 };

const WORDS = {
  head: { name: "The header", verb: "Jump", never: "It goes over you", missed: "You miss it" },
  foot: { name: "The finish", verb: "Hit it", never: "It runs past you", missed: "You miss it" },
} as const;

/** A cross to send at goal first time. `meeting` is the one that comes in a match. */
function MeetingGame({
  match,
  meeting,
  by,
}: {
  match?: InMatch<Leap, Header>;
  meeting?: Meeting;
  by: Meeting["by"];
}) {
  const [first] = useState(() => wayOfMeeting(meeting ?? anyMeeting(by)));
  const served = useRef(first);
  const [aim, setAim] = useState(FIRST_AIM);
  const { name, verb, never, missed } = WORDS[by];
  return (
    <TimedGame
      match={match}
      name={name}
      verb={verb}
      tally="scored"
      note={describeAim(aim)}
      help={
        by === "head"
          ? "Jump when the circle in the air is full, by tapping the part of the goal you want to head it to. Too early or too late and the header is weak, or you miss it. With the button or Space it goes to the ring on the goal, which the arrow keys move."
          : "Hit it when the circle on the grass is full, by tapping the part of the goal you want. Too early or too late and you do not catch it properly, or miss it. With the button or Space it goes to the ring on the goal, which the arrow keys move."
      }
      make={(canvas, events) =>
        new MeetingScene(canvas, events, first, FIRST_AIM, setAim, match?.cast ?? PRACTICE_CAST)
      }
      decide={(leap) => served.current.decide(leap, freshRng())}
      describe={({ at, met, flight }: Header) => {
        if (!flight) return { words: at === null ? never : missed, good: false };
        const words = describeResult(flight);
        return {
          words: met === "badly" && flight.result === "saved" ? "Easy for the keeper" : words,
          good: flight.result === "goal",
        };
      }}
      onAgain={(scene) => {
        served.current = wayOfMeeting(anyMeeting(by));
        if (scene instanceof MeetingScene) scene.serve(served.current);
      }}
    />
  );
}

type Props = { match?: InMatch<Leap, Header>; meeting?: Meeting };
export const HeaderGame = (props: Props) => <MeetingGame {...props} by="head" />;
export const FinishGame = (props: Props) => <MeetingGame {...props} by="foot" />;
