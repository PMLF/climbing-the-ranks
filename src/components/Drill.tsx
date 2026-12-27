"use client";

import { useState } from "react";
import { DRILL_NAMES, type DrillId } from "@/game/training";
import { CAN_RETRY } from "./canRetry";
import { DrillContext } from "./DrillContext";
import { Overlay } from "./Overlay";
import { PAGES } from "./Practice";
import ui from "./ui.module.css";

/** The week's drill, in practice bibs. `onDone` gets 1 if it came off and 0 if not. */
export function Drill({
  what,
  number,
  onDone,
  onClose,
}: {
  what: DrillId;
  /** On the player's back. */
  number: number;
  onDone: (good?: number) => void;
  onClose: () => void;
}) {
  const { Game } = PAGES[what];
  /** Counts the goes at it, while trying things out. */
  const [go, setGo] = useState(0);
  return (
    <Overlay
      title={DRILL_NAMES[what]}
      back={onClose}
      onClosed={onClose}
      again={go}
      instead={
        <>
          <p>The 3D picture could not be shown.</p>
          <button type="button" className={ui.button} onClick={() => onDone()}>
            Train without it
          </button>
        </>
      }
    >
      <DrillContext
        value={{
          number,
          onDone: (good) => onDone(good ? 1 : 0),
          onRetry: CAN_RETRY ? () => setGo(go + 1) : undefined,
        }}
      >
        <Game />
      </DrillContext>
    </Overlay>
  );
}
