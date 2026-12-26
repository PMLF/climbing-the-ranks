"use client";

import {
  AerialGame,
  AttackGame,
  FinishGame,
  HeaderGame,
  KeeperGame,
  ShotGame,
  TackleGame,
} from "./games";
import { PRACTICE_KICK } from "@/game/pitch/wall";
import styles from "./shot.module.css";

const FreeKick = () => <ShotGame practice={PRACTICE_KICK} />;

const PAGES = {
  attack: { title: "On the break", Game: AttackGame },
  shot: { title: "Edge of the box", Game: ShotGame },
  "free-kick": { title: "Over the wall", Game: FreeKick },
  tackle: { title: "Last man", Game: TackleGame },
  aerial: { title: "The high ball", Game: AerialGame },
  finish: { title: "First time", Game: FinishGame },
  header: { title: "In the air", Game: HeaderGame },
  save: { title: "In goal", Game: KeeperGame },
} as const;

/** A page to practise one of the things that come up in matches. */
export function Practice({ what }: { what: keyof typeof PAGES }) {
  const { title, Game } = PAGES[what];
  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
      <Game />
    </main>
  );
}
