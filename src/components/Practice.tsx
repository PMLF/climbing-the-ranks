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

/** A page to practise one of the things that come up in matches. */
export function Practice({ what }: { what: "shot" | "tackle" }) {
  return (
    <main id="main" className={styles.page}>
      <h1 className={styles.title}>{what === "shot" ? "Edge of the box" : "Last man"}</h1>
      {what === "shot" ? <ShotGame /> : <TackleGame />}
    </main>
  );
}
