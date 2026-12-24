"use client";

import { AttackGame, HeaderGame, KeeperGame, ShotGame, TackleGame } from "./games";
import styles from "./shot.module.css";

const PAGES = {
  attack: { title: "On the break", Game: AttackGame },
  shot: { title: "Edge of the box", Game: ShotGame },
  tackle: { title: "Last man", Game: TackleGame },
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
