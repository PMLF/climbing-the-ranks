"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import {
  submitMoment,
  submitAttack,
  submitHeader,
  submitSave,
  submitShot,
  submitTackle,
} from "@/game/game";
import {
  attackSetup,
  attackSkill,
  crossFor,
  facedShot,
  matchScore,
  shotChance,
  tackleChance,
} from "@/game/matchplay";
import type { Dive } from "@/game/pitch/dive";
import type { Decision } from "@/game/pitch/attack";
import type { Leap } from "@/game/pitch/header";
import type { Position } from "@/game/player";
import { hashSeed } from "@/game/rng";
import type { Save } from "@/game/state";
import { getClub } from "@/game/world";
import { castFor } from "./pitch/looks";
import { useMomentChoice } from "./useMomentChoice";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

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
 * A shot, a header, a tackle or a save in the middle of a match, over the whole screen.
 * `save` is the career as it was when the chance came; the result is kept the moment it is decided.
 */
export function MatchMoment({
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
  /** Started: there is no going back. Kept: the result is in the career. */
  const [state, setState] = useState<"open" | "started" | "kept">("open");
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const { choose } = useMomentChoice();

  const match = save.match;
  const chance = shotChance(save, optionId);
  const window = tackleChance(save, optionId);
  const faced = facedShot(save, optionId);
  const cross = crossFor(save, optionId);
  const skill = attackSkill(save);
  if (!match || (!chance && window === null && !faced && !cross && !skill)) return null;
  const [own, other] = [match.homeId, match.awayId].map((id) => getClub(id));
  const [ours, theirs] = match.playerSide === "home" ? [own!, other!] : [other!, own!];
  const score = matchScore(match);
  const minute = match.timeline[match.cursor]?.minute ?? 0;

  const cast = castFor(
    ours.colors,
    theirs.colors,
    SHIRT_NUMBER[save.player.position],
    hashSeed(save.seed, "opponent", theirs.id),
  );
  const caption = `${minute}′ · ${own!.short} ${score.home}–${score.away} ${other!.short}`;

  function keep(next: Save) {
    setState("kept");
    update(next);
  }

  function tackle(start: number | null) {
    const made = submitTackle(save, optionId, start);
    if (made) keep(made.save);
    return made?.tackle ?? null;
  }

  function dive(input: Dive | null) {
    const made = submitSave(save, optionId, input);
    if (made) keep(made.save);
    return made?.play ?? null;
  }

  function head(leap: Leap | null) {
    const made = submitHeader(save, optionId, leap);
    if (made) keep(made.save);
    return made?.header ?? null;
  }

  function attack(decision: Decision | null) {
    const made = submitAttack(save, decision);
    if (made) keep(made.save);
    return made?.attack ?? null;
  }

  /** Closing the picture while it is running lets the forward, or the cross, go by. */
  function closed() {
    if (state === "started") {
      if (skill) attack(null);
      else if (cross) head(null);
      else tackle(null);
    }
    onClose();
  }

  function roll() {
    // There are three choices to roll for, so they are offered instead.
    if (skill) choose(false);
    else update(submitMoment(save, optionId));
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      className={styles.overlay}
      aria-label={title}
      onClose={closed}
      // Keys pressed here must not reach the game behind.
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className={styles.page}>
        <header className={styles.head}>
          <h2 className={styles.title}>{title}</h2>
          {/* Its space is kept, so the picture does not change size as the ball is struck. */}
          <span className={state === "open" ? styles.ways : styles.unseen}>
            {skill ? null : (
              <button type="button" className={ui.linkButton} onClick={roll}>
                Roll instead
              </button>
            )}
            <button type="button" className={ui.linkButton} onClick={onClose}>
              Back
            </button>
          </span>
        </header>
        <Fallback
          instead={
            <div className={styles.notice}>
              <p>The 3D picture could not be shown.</p>
              <button
                type="button"
                className={ui.button}
                onClick={state === "open" ? roll : closed}
              >
                {state === "open" ? "Roll for it" : "Play on"}
              </button>
            </div>
          }
        >
          {chance ? (
            <ShotGame
              match={{
                chance,
                cast,
                caption,
                take: (aim) => {
                  const shot = submitShot(save, optionId, aim);
                  if (shot) keep(shot.save);
                  return shot?.flight ?? null;
                },
                onDone: onClose,
              }}
            />
          ) : faced ? (
            <KeeperGame
              shot={faced}
              match={{
                cast,
                caption,
                take: dive,
                // It counts as a goal until there is a dive, so that leaving and coming back
                // does not show where the ball goes.
                onStart: () => dive(null),
                onDone: onClose,
              }}
            />
          ) : skill ? (
            <AttackGame
              on={attackSetup(save)!}
              skill={skill}
              match={{
                cast,
                caption,
                take: attack,
                onStart: () => setState("started"),
                onDone: onClose,
              }}
            />
          ) : cross ? (
            <HeaderGame
              cross={cross}
              match={{
                cast,
                caption,
                take: head,
                onStart: () => setState("started"),
                onDone: onClose,
              }}
            />
          ) : (
            <TackleGame
              window={window!}
              match={{
                cast,
                caption,
                take: tackle,
                onStart: () => setState("started"),
                onDone: onClose,
              }}
            />
          )}
        </Fallback>
      </div>
    </dialog>
  );
}
