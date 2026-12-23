"use client";

import dynamic from "next/dynamic";
import styles from "./shot.module.css";

/** The 3D code is only downloaded here, so the rest of the game stays as light as it was. */
const ShotGame = dynamic(() => import("./ShotGame").then((module) => module.ShotGame), {
  ssr: false,
  loading: () => <p className={styles.notice}>Getting the pitch ready...</p>,
});

export function ShotLoader() {
  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>Edge of the box</h1>
      <ShotGame />
    </main>
  );
}
