"use client";

import dynamic from "next/dynamic";
import styles from "./shot.module.css";

/** The 3D code is only downloaded here, so the rest of the game stays as light as it was. */
const ShotGame = dynamic(() => import("./ShotGame").then((module) => module.ShotGame), {
  ssr: false,
  loading: () => <p className={styles.notice}>Getting the pitch ready...</p>,
});

const TackleGame = dynamic(() => import("./TackleGame").then((module) => module.TackleGame), {
  ssr: false,
  loading: () => <p className={styles.notice}>Getting the pitch ready...</p>,
});

const KeeperGame = dynamic(() => import("./KeeperGame").then((module) => module.KeeperGame), {
  ssr: false,
  loading: () => <p className={styles.notice}>Getting the pitch ready...</p>,
});

const HeaderGame = dynamic(() => import("./HeaderGame").then((module) => module.HeaderGame), {
  ssr: false,
  loading: () => <p className={styles.notice}>Getting the pitch ready...</p>,
});

const AttackGame = dynamic(() => import("./AttackGame").then((module) => module.AttackGame), {
  ssr: false,
  loading: () => <p className={styles.notice}>Getting the pitch ready...</p>,
});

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
