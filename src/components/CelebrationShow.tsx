"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import type { Honour } from "@/game/honours";
import { getTeam, isNation } from "@/game/national/nations";
import { nationalShirt, shirtOf } from "@/game/shirts";
import type { Save } from "@/game/state";
import { ratingIn } from "@/game/world";
import { CelebrationScene } from "./pitch/CelebrationScene";
import { castFor } from "./pitch/looks";
import { setCrowd } from "./sound";
import { crowdFor } from "./useSound";
import styles from "./shot.module.css";

/** The picture of it: whose shirt it was won in, and how many people came. */
export function CelebrationShow({ save, honour }: { save: Save; honour: Honour }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const nation = isNation(honour.teamId);
  const crowd = nation ? 1 : crowdFor(ratingIn(save.clubStates, honour.teamId));
  const build = useEffectEvent((on: HTMLCanvasElement) => {
    const { home } = getTeam(honour.teamId);
    const { position } = save.player;
    const cast = castFor(home, home, nation ? nationalShirt(position) : shirtOf(save), 0);
    const player = position === "GK" ? cast.goalie : cast.player;
    return new CelebrationScene(on, honour.prize, honour.leads, { ...cast, player });
  });
  useEffect(() => {
    if (!canvas.current) return;
    const scene = build(canvas.current);
    return () => scene.dispose();
  }, []);
  useEffect(() => {
    setCrowd(crowd);
    return () => setCrowd(0);
  }, [crowd]);
  return (
    <div className={styles.show}>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
    </div>
  );
}
