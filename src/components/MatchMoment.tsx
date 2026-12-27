"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import {
  submitMoment,
  submitOpen,
  submitAerial,
  submitCorner,
  submitLayOff,
  submitStop,
  submitMeeting,
  submitSave,
  submitShot,
  submitTackle,
} from "@/game/game";
import {
  aerialFor,
  cornerSetup,
  layOffFor,
  stopFor,
  meetingFor,
  facedShot,
  matchScore,
  openSetup,
  shotChance,
  tackleChance,
} from "@/game/matchplay";
import { tally } from "@/game/shootout";
import type { Dive } from "@/game/pitch/dive";
import type { Decision } from "@/game/pitch/open";
import type { Aim } from "@/game/pitch/aim";
import type { Spot } from "@/game/pitch/spot";
import type { Position } from "@/game/player";
import { hashSeed } from "@/game/rng";
import type { Save } from "@/game/state";
import { kitsFor } from "@/game/clubs/kits";
import { getTeam } from "@/game/national/nations";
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
import { castFor } from "./pitch/looks";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

/** While the 3D parts are being tried out, each of them can be played again. */
const CAN_RETRY = process.env.NEXT_PUBLIC_RETRY_MOMENTS === "1";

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
  /** Counts the goes at it, while trying things out. */
  const [go, setGo] = useState(0);
  /** Started: there is no going back. Kept: the result is in the career. */
  const [state, setState] = useState<"open" | "started" | "kept">("open");
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const match = save.match;
  const chance = shotChance(save, optionId);
  const duel = tackleChance(save, optionId);
  const faced = facedShot(save, optionId);
  const cross = meetingFor(save, optionId);
  const aerial = aerialFor(save, optionId);
  const open = openSetup(save);
  const stop = stopFor(save, optionId);
  const layOff = layOffFor(save, optionId);
  const corner = cornerSetup(save);
  if (!match) return null;
  if (!chance && !duel && !faced && !cross && !aerial && !open && !stop && !corner && !layOff)
    return null;
  const Meet = cross?.by === "foot" ? FinishGame : HeaderGame;
  const [own, other] = [match.homeId, match.awayId].map((id) => getTeam(id));
  const [ours, theirs] = match.playerSide === "home" ? [own!, other!] : [other!, own!];
  const score = matchScore(match);
  const minute = match.timeline[match.cursor]?.minute ?? 0;

  const worn = kitsFor(own!, other!);
  const kits = castFor(
    ours === own ? worn.home : worn.away,
    ours === own ? worn.away : worn.home,
    SHIRT_NUMBER[save.player.position],
    hashSeed(save.seed, "opponent", theirs.id),
  );
  // A goalkeeper with the ball at his feet is still dressed as one.
  const cast = save.player.position === "GK" ? { ...kits, player: kits.goalie } : kits;
  const kicks = match.shootOut && tally(match.shootOut);
  const caption = kicks
    ? `Penalties · ${own!.short} ${kicks.home}–${kicks.away} ${other!.short}`
    : `${minute}′ · ${own!.short} ${score.home}–${score.away} ${other!.short}`;

  function keep(next: Save) {
    setState("kept");
    update(next);
  }

  function shoot(aim: Aim) {
    const made = submitShot(save, optionId, aim);
    if (made) keep(made.save);
    return made?.flight ?? null;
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

  function head(aim: Aim) {
    const made = submitMeeting(save, optionId, aim);
    if (made) keep(made.save);
    return made?.header ?? null;
  }

  function rise(at: number | null) {
    const made = submitAerial(save, optionId, at);
    if (made) keep(made.save);
    return made?.play ?? null;
  }

  function block(at: number | null) {
    const made = submitStop(save, optionId, at);
    if (made) keep(made.save);
    return made?.play ?? null;
  }

  function layItOff(to: Spot) {
    const made = submitLayOff(save, optionId, to);
    if (made) keep(made.save);
    return made?.play ?? null;
  }

  function deliver(to: Spot) {
    const made = submitCorner(save, to);
    if (made) keep(made.save);
    return made?.play ?? null;
  }

  function attack(decision: Decision) {
    const made = submitOpen(save, decision);
    // Past the defender, there is still a shot to aim before anything is kept.
    if (made && made.attack.onward === null) keep(made.save);
    return made?.attack ?? null;
  }

  /** Closing the picture while it is running lets the forward, or the cross, go by. */
  function closed() {
    if (state === "started") {
      if (aerial) rise(null);
      else if (stop) block(null);
      else tackle(null);
    }
    onClose();
  }

  /** Only when the picture cannot be shown. */
  function roll() {
    update(submitMoment(save, optionId));
    onClose();
  }

  function retry() {
    update(save);
    setState("open");
    setGo(go + 1);
  }
  const common = { cast, caption, onDone: onClose, onRetry: CAN_RETRY ? retry : undefined };
  const onStart = () => setState("started");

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
            <button type="button" className={ui.linkButton} onClick={onClose}>
              Back
            </button>
          </span>
        </header>
        <Fallback
          key={go}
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
            <ShotGame chance={chance} match={{ ...common, take: shoot }} />
          ) : faced ? (
            <KeeperGame
              shot={faced}
              // It counts as a goal until there is a dive, so that leaving and coming back
              // does not show where the ball goes.
              match={{ ...common, take: dive, onStart: () => dive(null) }}
            />
          ) : open ? (
            <AttackGame on={open.play} skill={open.skill} match={{ ...common, take: attack }} />
          ) : stop ? (
            <StopGame stop={stop} match={{ ...common, take: block, onStart }} />
          ) : layOff ? (
            <LayOffGame ball={layOff} match={{ ...common, take: layItOff }} />
          ) : corner ? (
            <CornerGame
              on={corner.corner}
              skill={corner.skill}
              match={{ ...common, take: deliver }}
            />
          ) : aerial ? (
            <AerialGame ball={aerial} match={{ ...common, take: rise, onStart }} />
          ) : cross ? (
            <Meet meeting={cross} match={{ ...common, take: head }} />
          ) : (
            <TackleGame duel={duel!} match={{ ...common, take: tackle, onStart }} />
          )}
        </Fallback>
      </div>
    </dialog>
  );
}
