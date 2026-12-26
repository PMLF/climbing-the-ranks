"use client";

import dynamic from "next/dynamic";
import styles from "./shot.module.css";

/**
 * Everything that is played in 3D. The 3D code is only downloaded when one of these is
 * shown, so the rest of the game stays as light as it was.
 */

const Loading = () => <p className={styles.notice}>Getting the pitch ready...</p>;

export const ShotGame = dynamic(() => import("./ShotGame").then((module) => module.ShotGame), {
  ssr: false,
  loading: Loading,
});
export const AttackGame = dynamic(
  () => import("./AttackGame").then((module) => module.AttackGame),
  { ssr: false, loading: Loading },
);
export const CornerGame = dynamic(
  () => import("./CornerGame").then((module) => module.CornerGame),
  { ssr: false, loading: Loading },
);
export const FinishGame = dynamic(
  () => import("./MeetingGame").then((module) => module.FinishGame),
  { ssr: false, loading: Loading },
);
export const AerialGame = dynamic(
  () => import("./AerialGame").then((module) => module.AerialGame),
  { ssr: false, loading: Loading },
);
export const HeaderGame = dynamic(
  () => import("./MeetingGame").then((module) => module.HeaderGame),
  { ssr: false, loading: Loading },
);
export const LayOffGame = dynamic(
  () => import("./LayOffGame").then((module) => module.LayOffGame),
  { ssr: false, loading: Loading },
);
export const StopGame = dynamic(() => import("./StopGame").then((module) => module.StopGame), {
  ssr: false,
  loading: Loading,
});
export const TackleGame = dynamic(
  () => import("./TackleGame").then((module) => module.TackleGame),
  { ssr: false, loading: Loading },
);
export const KeeperGame = dynamic(
  () => import("./KeeperGame").then((module) => module.KeeperGame),
  { ssr: false, loading: Loading },
);
