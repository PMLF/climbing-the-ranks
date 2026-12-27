"use client";

import { DRILL_NAMES, GOES, type DrillId } from "@/game/training";
import { DrillContext } from "./DrillContext";
import { Overlay } from "./Overlay";
import { PAGES } from "./Practice";
import ui from "./ui.module.css";

/** The week's drill, in practice bibs. `onDone` gets how many of them came off. */
export function Drill({
  what,
  onDone,
  onClose,
}: {
  what: DrillId;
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
      <DrillContext value={{ goes: GOES, onDone }}>
        <Game />
      </DrillContext>
    </Overlay>
  );
}
