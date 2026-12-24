"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { submitMoment, submitShot } from "@/game/game";
import { matchScore, shotChance } from "@/game/matchplay";
import type { Position } from "@/game/player";
import { hashSeed } from "@/game/rng";
import type { Save } from "@/game/state";
import { getClub } from "@/game/world";
import { castFor } from "./pitch/looks";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

const ShotGame = dynamic(() => import("./ShotGame").then((module) => module.ShotGame), {
  ssr: false,
  loading: () => <p className={styles.notice}>Getting the pitch ready...</p>,
});

const SHIRT_NUMBER: Record<Position, number> = {
  GK: 1,
  RB: 2,
  LB: 3,
  CB: 4,
  CDM: 6,
  RW: 7,
  CM: 8,
  ST: 9,
  CAM: 10,
  LW: 11,
};

/** If the 3D part fails to load or draw, the match must still be able to go on. */
class Fallback extends Component<{ children: ReactNode; instead: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.instead : this.props.children;
  }
}

/**
 * A shot at goal in the middle of a match, over the whole screen. `save` is the career as
 * it was when the chance came; the result is kept the moment the ball is struck.
 */
export function MatchShot({
  save,
  optionId,
  title,
  update,
  onClose,
}: {
  save: Save;
  optionId: string;
  title: string;
  update: (next: Save) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [taken, setTaken] = useState(false);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const match = save.match;
  const chance = shotChance(save, optionId);
  if (!match || !chance) return null;
  const [own, other] = [match.homeId, match.awayId].map((id) => getClub(id));
  const [ours, theirs] = match.playerSide === "home" ? [own!, other!] : [other!, own!];
  const score = matchScore(match);
  const minute = match.timeline[match.cursor]?.minute ?? 0;

  function roll() {
    update(submitMoment(save, optionId));
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      className={styles.overlay}
      aria-label={title}
      onClose={onClose}
      // Keys pressed here must not reach the game behind.
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className={styles.page}>
        <header className={styles.head}>
          <h2 className={styles.title}>{title}</h2>
          {/* Its space is kept, so the picture does not change size as the ball is struck. */}
          <span className={taken ? styles.unseen : styles.ways}>
            <button type="button" className={ui.linkButton} onClick={roll}>
              Roll instead
            </button>
            <button type="button" className={ui.linkButton} onClick={onClose}>
              Back
            </button>
          </span>
        </header>
        <Fallback
          instead={
            <div className={styles.notice}>
              <p>The 3D picture could not be shown.</p>
              <button type="button" className={ui.button} onClick={taken ? onClose : roll}>
                {taken ? "Play on" : "Roll for it"}
              </button>
            </div>
          }
        >
          <ShotGame
            match={{
              chance,
              cast: castFor(
                ours.colors,
                theirs.colors,
                SHIRT_NUMBER[save.player.position],
                hashSeed(save.seed, "keeper", theirs.id),
              ),
              caption: `${minute}′ · ${own!.short} ${score.home}–${score.away} ${other!.short}`,
              take: (aim) => {
                const shot = submitShot(save, optionId, aim);
                if (!shot) return null;
                setTaken(true);
                update(shot.save);
                return shot.flight;
              },
              onDone: onClose,
            }}
          />
        </Fallback>
      </div>
    </dialog>
  );
}
