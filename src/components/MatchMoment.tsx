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
import { getMoment, isWhole } from "@/game/moments";
import { tally } from "@/game/shootout";
import type { Dive } from "@/game/pitch/dive";
import type { Delivery } from "@/game/pitch/corner";
import type { Decision } from "@/game/pitch/open";
import type { Leap } from "@/game/pitch/header";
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
import { useMomentChoice } from "./useMomentChoice";
import styles from "./shot.module.css";
import ui from "./ui.module.css";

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
  const duel = tackleChance(save, optionId);
  const faced = facedShot(save, optionId);
  const cross = meetingFor(save, optionId);
  const aerial = aerialFor(save, optionId);
  const open = openSetup(save);
  const stop = stopFor(save, optionId);
  const layOff = layOffFor(save, optionId);
  const corner = cornerSetup(save);
  const moment = getMoment(match?.timeline[match.cursor]?.momentId ?? "");
  const whole = moment !== undefined && isWhole(moment);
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
    const made = submitMeeting(save, optionId, leap);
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

  function layItOff(at: number | null) {
    const made = submitLayOff(save, optionId, at);
    if (made) keep(made.save);
    return made?.play ?? null;
  }

  function deliver(to: Delivery | null) {
    const made = submitCorner(save, to);
    if (made) keep(made.save);
    return made?.play ?? null;
  }

  function attack(decision: Decision | null) {
    const made = submitOpen(save, decision);
    if (made) keep(made.save);
    return made?.attack ?? null;
  }

  /** Closing the picture while it is running lets the forward, or the cross, go by. */
  function closed() {
    if (state === "started") {
      if (open) attack(null);
      else if (cross) head(null);
      else if (aerial) rise(null);
      else if (stop) block(null);
      else if (layOff) layItOff(null);
      else if (corner) deliver(null);
      else tackle(null);
    }
    onClose();
  }

  function roll() {
    // There are three choices to roll for, so they are offered instead.
    if (whole) choose(false);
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
            {whole ? null : (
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
          ) : open ? (
            <AttackGame
              on={open.play}
              skill={open.skill}
              match={{
                cast,
                caption,
                take: attack,
                onStart: () => setState("started"),
                onDone: onClose,
              }}
            />
          ) : stop ? (
            <StopGame
              stop={stop}
              match={{
                cast,
                caption,
                take: block,
                onStart: () => setState("started"),
                onDone: onClose,
              }}
            />
          ) : layOff ? (
            <LayOffGame
              ball={layOff}
              match={{
                cast,
                caption,
                take: layItOff,
                onStart: () => setState("started"),
                onDone: onClose,
              }}
            />
          ) : corner ? (
            <CornerGame
              on={corner.corner}
              skill={corner.skill}
              match={{
                cast,
                caption,
                take: deliver,
                onStart: () => setState("started"),
                onDone: onClose,
              }}
            />
          ) : aerial ? (
            <AerialGame
              ball={aerial}
              match={{
                cast,
                caption,
                take: rise,
                onStart: () => setState("started"),
                onDone: onClose,
              }}
            />
          ) : cross ? (
            <Meet
              meeting={cross}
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
              duel={duel!}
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
