import { Vector3 } from "three";
import { describeAim, riskOf, type Aim } from "@/game/pitch/aim";
import type { Flight } from "@/game/pitch/ball";
import type { Skeleton } from "@/game/pitch/body";
import { keeperPose } from "@/game/pitch/keeper";
import { mixed, reframed, type Place } from "@/game/pitch/posed";
import {
  chaserAt,
  isPending,
  LAST_LOOK,
  reboundBall,
  settledLoose,
  type Chaser,
  type Followed,
  type Loose,
  type Others,
  type Tried,
} from "@/game/pitch/rebound";
import type { Spot } from "@/game/pitch/spot";
import { swingFor } from "@/game/pitch/steady";
import { mix, smooth, type Vec } from "@/game/pitch/vec";
import { AimScene, type AimEvents, type Preview } from "./AimScene";
import { Figure } from "./Figure";
import type { Cast } from "./looks";
import type { CameraShot } from "./framing";
import { buildBall, buildGoal, netGive, rollTo } from "./scenery";

export type FollowedEvents<Input, Play> = AimEvents<Tried<Input>, Followed<Play>>;

/** How long somebody takes to go from what he was doing to going after the ball. */
const TURNS = 0.35;

/**
 * Something that ends in a shot. If the ball comes back into play, everybody near goes for it,
 * and if the player is the first to it, it all stops again for another shot.
 */
export abstract class ReboundScene<Input, Play> extends AimScene<Tried<Input>, Followed<Play>> {
  protected readonly ball = buildBall();
  protected readonly goal = buildGoal();
  protected readonly keeper: Figure;
  private readonly waiting: Readonly<Record<"mate" | "marker", Figure>>;
  protected clock = 0;
  /** What the player did first, while there is a rebound left to take. */
  private tried: Input | null = null;

  constructor(canvas: HTMLCanvasElement, cast: Cast, centre: number) {
    super(canvas, cast.fans, centre);
    this.keeper = new Figure(cast.keeper);
    this.waiting = {
      mate: new Figure(cast.mate, cast.number === 11 ? 10 : 11),
      marker: new Figure(cast.forward, 5),
    };
    const { mate, marker } = this.waiting;
    mate.group.visible = marker.group.visible = false;
    this.scene.add(this.goal.group, this.ball, this.keeper.group, mate.group, marker.group);
  }

  /* What each kind of moment is, up to the end of the first shot. */

  /** When it stops for the player, or null if there is nothing left to choose. */
  protected abstract holds(): number | null;
  protected abstract ballFrom(): Vec;
  protected abstract goalOnly(): boolean;
  protected abstract shootAt(aim: Aim): Input | null;
  protected sendTo(spot: Spot): Input | null {
    void spot;
    return null;
  }
  protected abstract preview(wanted: Input): Preview;
  protected abstract doneAt(play: Play): number;
  /** The shot that came of it, if any, and when it was struck. */
  protected abstract shotOf(play: Play): { flight: Flight; struck: number } | null;
  protected abstract picture(passed: number): CameraShot;
  /** Whoever goes for a loose ball. */
  protected abstract chaser(who: Chaser): Figure | null;

  /** What has been decided so far. */
  protected get done(): Play | null {
    return this.play?.play ?? null;
  }

  /** For a shot with nobody else in it: those who wait for what comes back. */
  protected stranger(who: "mate" | "marker"): Figure {
    return this.waiting[who];
  }
  protected wait(others: Others | undefined, ball: Vec): void {
    for (const who of ["mate", "marker"] as const) {
      const { group } = this.waiting[who];
      group.visible = others !== undefined;
      if (!others) continue;
      const { place, pose } = chaserAt(who, this.time, others[who], null, ball);
      group.position.set(...place.at);
      group.rotation.y = place.turn;
      this.waiting[who].pose(pose);
    }
  }

  private get loose(): Loose | null {
    return this.play?.loose ?? null;
  }
  private get pending(): boolean {
    return isPending(this.loose);
  }
  /** When the first shot was struck. Everything about a rebound is told from there. */
  private get struck(): number {
    return this.shotOf(this.done!)!.struck;
  }

  override reset(): void {
    super.reset();
    this.tried = null;
  }

  protected stopsAt(): number | null {
    return this.pending ? this.struck + this.loose!.rebound.time - LAST_LOOK : this.holds();
  }

  protected origin(): Vec {
    return this.pending ? this.loose!.chance.spot : this.ballFrom();
  }

  protected atGoal(): boolean {
    return this.pending || this.goalOnly();
  }

  protected toGoal(aim: Aim): Tried<Input> | null {
    if (this.pending && this.tried !== null) return { first: this.tried, again: aim };
    const first = this.shootAt(aim);
    return first === null ? null : { first };
  }

  protected override toGrass(spot: Spot): Tried<Input> | null {
    const first = this.sendTo(spot);
    return first === null ? null : { first };
  }

  protected show({ first, again }: Tried<Input>): Preview {
    if (!again || !this.loose) return this.preview(first);
    const { chance } = this.loose;
    this.guide.shot(again, chance);
    return {
      words: describeAim(again),
      risk: riskOf(again, chance),
      swing: swingFor(chance.unsteady),
    };
  }

  override release(): boolean {
    const made = super.release();
    if (made) this.tried = this.released!.first;
    return made;
  }

  protected settledAt({ play, loose }: Followed<Play>): number {
    if (!loose) return this.doneAt(play);
    return isPending(loose) ? Infinity : this.shotOf(play)!.struck + settledLoose(loose);
  }

  protected override groansAt({ play }: Followed<Play>): number | null {
    const shot = this.shotOf(play);
    return shot && shot.flight.result !== "goal" ? shot.struck + shot.flight.arrival : null;
  }

  protected override replayFrom({ play }: Followed<Play>): number {
    return this.doneAt(play) - this.lead;
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const camera = this.picture(passed);
    if (this.pending) this.showMeeting();
    return this.loose ? this.scramble(this.loose, camera) : camera;
  }

  private scramble(loose: Loose, camera: CameraShot): CameraShot {
    const { rebound, second } = loose;
    const { flight } = this.shotOf(this.done!)!;
    const time = this.time - this.struck;
    const { from, homes, runs, time: reached } = rebound;

    const ball = second && time > reached ? reboundBall(time, rebound, second) : null;
    if (ball) rollTo(this.ball, ball);
    const seen = this.ball.position.toArray();
    for (const who of ["player", "mate", "marker"] as const) {
      const [figure, home] = [this.chaser(who), homes[who]];
      if (!figure || !home) continue;
      const { place, pose } = chaserAt(who, time, home, rebound, seen);
      const off = Math.min(from, from + runs[who].late);
      take(figure, place, pose, smooth(time, off, off + TURNS));
    }

    // The keeper gets up and turns to whatever comes next.
    const next = second?.flight ?? null;
    const own = time - reached;
    const at: Place = { at: [rebound.keeper, 0, 0], turn: 0 };
    const faced = next && {
      ...next,
      crossing: [next.crossing[0] - rebound.keeper, next.crossing[1], next.crossing[2]] as Vec,
    };
    const up = smooth(time, flight.arrival + 0.3, reached - 0.05);
    take(this.keeper, at, keeperPose(own, own > 0 ? faced : null, this.clock), up);

    const inNet = next?.result === "goal" ? own - next.arrival : 0;
    this.goal.bulge(seen, inNet > 0 ? netGive(inNet) : 0);
    this.cheer(inNet);

    // Behind the ball, looking at the goal, by the time it is reached.
    const [x, , z] = rebound.at;
    const upright = this.aspect < 1;
    const go = this.still ? 1 : smooth(time, flight.arrival - 0.1, reached - LAST_LOOK);
    // From out wide that is not the same as further from the goal line.
    const back = upright ? 13 : 9;
    const wide = smooth(Math.abs(x) / z, 0.8, 1.4);
    const far = Math.hypot(x, z);
    const behind: Vec = mix(
      [x * 0.75, 0, z + back],
      [x + (x / far) * back, 0, z + (z / far) * back],
      wide,
    );
    const shot = {
      from: mix(camera.from, [behind[0], upright ? 4.8 : 3.6, behind[2]], go),
      at: mix(camera.at, [x * 0.35, 0.5, 0], go),
    };
    return this.following(shot, seen, time < (next ? reached + next.arrival : reached));
  }
}

const TO = new Vector3();
/** Has a figure do something else, from where it is: 0 is not yet, 1 is only that. */
function take(figure: Figure, place: Place, pose: Skeleton, part: number): void {
  const { group, posed } = figure;
  if (!posed || part <= 0) return;
  group.updateWorldMatrix(true, false);
  const at = group.getWorldPosition(new Vector3()).toArray();
  const [x, , z] = group.getWorldDirection(TO).toArray();
  const own: Place = { at, turn: Math.atan2(x, z) };
  figure.pose(mixed(posed, reframed(pose, place, own), part));
}
