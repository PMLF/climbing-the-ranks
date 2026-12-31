"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { isCelebrated, type Honour } from "@/game/honours";
import { getTeam } from "@/game/national/nations";
import type { Save } from "@/game/state";
import type { CelebrationScene } from "./pitch/CelebrationScene";
import { ReplayButtons } from "./ReplayButtons";
import { Overlay } from "./Overlay";
import { PrizeIcon } from "./Prize";
import { useCanDraw } from "./useCanDraw";
import shot from "./shot.module.css";
import ui from "./ui.module.css";

const CelebrationShow = dynamic(
  () => import("./CelebrationShow").then((module) => module.CelebrationShow),
  { ssr: false, loading: () => <p className={shot.notice}>Getting the pitch ready...</p> },
);

/**
 * Stops the story for what is won while the game is open, as each comes up in it, and for what
 * the player asks to see again. `hidden` entries have not come up yet.
 */
export function useCelebration(save: Save | null | undefined, hidden: number) {
  const able = useCanDraw();
  const total = save?.feedTotal ?? 0;
  const career = save?.seed;
  const [state, setState] = useState({ career, seen: total });
  const [again, setAgain] = useState<Honour | null>(null);
  // What was there when a career is opened has been celebrated.
  if (state.career !== career) setState({ career, seen: total });

  const first = total - (save?.feed.length ?? 0);
  const at =
    !save || state.career !== career
      ? -1
      : save.feed.findIndex(
          (item, i) =>
            item.type === "honour" &&
            isCelebrated(item) &&
            first + i >= state.seen &&
            first + i < total - hidden,
        );
  const fresh = at >= 0 ? (save!.feed[at] as Honour) : null;
  const showing = able ? (again ?? fresh) : null;
  const done = useCallback(() => {
    if (again) setAgain(null);
    else if (at >= 0) setState({ career, seen: first + at + 1 });
  }, [again, at, career, first]);
  return { showing, key: again ? "again" : first + at, done, watch: able ? setAgain : undefined };
}

/** What was won, over the whole screen, until the player has seen enough. */
export function Celebration({
  save,
  honour,
  onDone,
}: {
  save: Save;
  honour: Honour;
  onDone: () => void;
}) {
  const scene = useRef<CelebrationScene | null>(null);
  const [replaying, setReplaying] = useState(false);
  const carryOn = (
    <button type="button" className={ui.button} onClick={onDone}>
      Continue
    </button>
  );
  return (
    <Overlay
      title={honour.title}
      back={null}
      onClosed={onDone}
      instead={
        <>
          <PrizeIcon prize={honour.prize} size={128} />
          {carryOn}
        </>
      }
    >
      <CelebrationShow
        save={save}
        honour={honour}
        onScene={(built) => {
          scene.current = built;
        }}
        onEnd={() => setReplaying(false)}
      />
      <div className={shot.controls}>
        <p className={shot.where}>{honour.note}</p>
        <div className={shot.actions}>
          <ReplayButtons
            scene={scene}
            sign={{ caption: getTeam(honour.teamId).name, result: honour.title }}
            replaying={replaying}
            onReplay={() => setReplaying(true)}
          />
          {carryOn}
        </div>
      </div>
    </Overlay>
  );
}
