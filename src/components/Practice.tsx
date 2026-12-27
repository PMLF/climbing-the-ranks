"use client";

import {
  AerialGame,
  AttackGame,
  CornerGame,
  FinishGame,
  HeaderGame,
  KeeperGame,
  LayOffGame,
  ShotGame,
  StopGame,
  TackleGame,
} from "./games";
import { PRACTICE_KICK } from "@/game/pitch/wall";
import type { DrillId } from "@/game/training";
import styles from "./shot.module.css";

const FreeKick = () => <ShotGame chance={PRACTICE_KICK} />;

export const PAGES = {
  attack: { title: "On the break", Game: AttackGame },
  shot: { title: "Edge of the box", Game: ShotGame },
  "free-kick": { title: "Over the wall", Game: FreeKick },
  tackle: { title: "Last man", Game: TackleGame },
  stop: { title: "In his way", Game: StopGame },
  corner: { title: "From the flag", Game: CornerGame },
  aerial: { title: "The high ball", Game: AerialGame },
  finish: { title: "First time", Game: FinishGame },
  header: { title: "In the air", Game: HeaderGame },
  "lay-off": { title: "For somebody else", Game: LayOffGame },
  save: { title: "In goal", Game: KeeperGame },
} as const satisfies Record<DrillId, unknown>;

/** A page to practise one of the things that come up in matches. */
export function Practice({ what }: { what: DrillId }) {
  const { title, Game } = PAGES[what];
  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
      <Game />
    </main>
  );
}
