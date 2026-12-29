"use client";

import { DRILL_NAMES, type DrillId } from "@/game/training";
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
  return (
    <Overlay
      title={DRILL_NAMES[what]}
      back={onClose}
      onClosed={onClose}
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
        }}
      >
        <Game />
      </DrillContext>
    </Overlay>
  );
}
