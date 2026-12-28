import { Mesh, RingGeometry, Vector3 } from "three";
import { aimAt, aimFromKey, aimFromPull, FIRST_AIM, type Aim } from "@/game/pitch/aim";
import type { Risk } from "@/game/dice";
import type { Spot } from "@/game/pitch/spot";
import { clamp, type Vec } from "@/game/pitch/vec";
import { Guide } from "./Guide";
import { guideMaterial } from "./scenery";
import { TimedScene, type Pointed, type TimedEvents } from "./TimedScene";

export interface AimEvents<Input, Play> extends TimedEvents<Input, Play> {
  /** It has stopped and waits for the player to aim, for as long as it takes. */
  onHold: () => void;
}

/** What letting go now would do. */
export interface Preview {
  words: string;
  /** Left out where it would say nothing. */
  risk?: Risk;
}

/** How far the finger has moved, as a part of the picture: 1 is all of it. */
export interface Pull {
  right: number;
  down: number;
}

/** How much of the picture a full pull covers, when aiming at goal. */
const FULL_PULL = { right: 0.34, down: 0.27 };
/** Aiming at the pitch, the aim moves this much further than the finger. */
const GAIN = 1.7;
/** How far one press of an arrow key moves the aim over the picture. */
const NUDGE: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-0.05, 0],
  ArrowRight: [0.05, 0],
  ArrowUp: [0, 0.04],
  ArrowDown: [0, -0.04],
};
/** It slows down over this many seconds before it stops, so that it is seen coming. */
const SLOWS = 0.3;

/**
 * Something that runs until the ball can be played, and then stops for the player to aim. The
 * ball is pulled back like a catapult and let go, and everything goes on from there.
 */
export abstract class AimScene<Input, Play> extends TimedScene<Input, Play> {
  protected abstract override readonly events: AimEvents<Input, Play>;
  protected readonly lastCall = Infinity;
  protected readonly guide = new Guide(this.scene);
  /** Where the player will meet a ball that is still on its way. Never a second ball. */
  private readonly meets = new Mesh(new RingGeometry(0.17, 0.21, 40), guideMaterial(true));
  private announcedHold = false;
  /** Where on the picture the player points, for aiming at the pitch. */
  private cursor: Pointed | null = null;
  private goalAim: Aim | null = null;
  private wanted: Input | null = null;

  /** When it stops for the player, or null if there is nothing left to choose. */
  protected abstract stopsAt(): number | null;
  /** Where the ball is played from. */
  protected abstract origin(): Vec;
  /** Whether only the goal can be aimed at. */
  protected abstract atGoal(): boolean;
  /**
   * How far along the grass a full pull sends the ball, in metres. Without it the aim moves over
   * the picture, which is too coarse when the grass is seen from far away.
   */
  protected readonly reach: number | null = null;
  /** What pointing at the goal means, or null if it is too far away. */
  protected abstract toGoal(aim: Aim): Input | null;
  /** What pointing at the grass means. */
  protected toGrass(x: number, z: number): Input | null {
    void x;
    void z;
    return null;
  }
  /** Shows what is aimed at, and says it in words. */
  protected abstract show(wanted: Input): Preview;

  protected inputAt(): Input | null {
    return this.wanted;
  }

  /** Shows where a ball that is still coming will be played from. */
  protected showMeeting(): void {
    if (!this.meets.parent) this.scene.add(this.meets);
    this.meets.visible = this.aiming;
    this.meets.position.set(...this.origin());
    this.meets.quaternion.copy(this.camera.quaternion);
  }

  /** Whether it stands still, waiting for the player. */
  get aiming(): boolean {
    const stop = this.stopsAt();
    return this.speed > 0 && !this.replaying && stop !== null && this.time >= stop;
  }

  protected override held(): void {
    const stop = this.stopsAt();
    if (stop === null || this.replaying || this.speed === 0 || this.time < stop) return;
    this.time = stop;
    if (this.announcedHold) return;
    this.announcedHold = true;
    this.events.onHold();
  }

  protected override pace(): number {
    const stop = this.stopsAt();
    return stop === null ? 1 : clamp((stop - this.time) / SLOWS, 0.2, 1);
  }

  override reset(): void {
    super.reset();
    this.announcedHold = false;
    this.clear();
  }

  /** Aims by pulling the ball back: to the left to aim right, further to aim further. */
  pull({ right, down }: Pull): Preview | null {
    if (this.atGoal()) {
      return this.want(aimFromPull(right / FULL_PULL.right, down / FULL_PULL.down));
    }
    if (this.reach !== null) return this.sendAlong({ right, down }, this.reach);
    const from = this.seen(this.origin());
    return this.look({ x: from.x - 2 * GAIN * right, y: from.y + 2 * GAIN * down });
  }

  /** Away from the finger on the picture, and as far on the grass as it was pulled. */
  private sendAlong({ right, down }: Pull, reach: number): Preview | null {
    const [x, , z] = this.origin();
    const from = this.seen([x, 0, z]);
    const far = Math.hypot(right * this.aspect, down);
    const step = 0.02 / Math.max(Math.abs(right), Math.abs(down));
    const near = this.under({ x: from.x - right * step, y: from.y + down * step });
    const [dx, dz] = [near.x - x, near.z - z];
    const metres = ((far / FULL_PULL.down) * reach) / Math.hypot(dx, dz);
    const at = onPitch({ x: x + dx * metres, z: z + dz * metres });
    this.cursor = this.seen([at.x, 0, at.z]);
    return this.shown(this.toGrass(at.x, at.z));
  }

  /** Aims at a point of the picture, for those who would rather not drag. */
  point(at: Pointed): Preview | null {
    if (!this.atGoal()) return this.look(at);
    const hit = this.onGoalLine(at);
    return hit && hit.y >= -1 ? this.want(aimAt(hit)) : null;
  }

  /** Moves the aim with the arrow keys. */
  nudge(key: string): Preview | null {
    if (this.atGoal()) {
      const aim = aimFromKey(this.goalAim ?? FIRST_AIM, key);
      return aim && this.want(aim);
    }
    const move = Object.hasOwn(NUDGE, key) ? NUDGE[key]! : null;
    if (!move) return null;
    const from = this.cursor ?? this.ahead();
    return this.look({ x: from.x + move[0], y: from.y + move[1] });
  }

  /** Lets go of the ball without playing it. */
  clear(): void {
    this.cursor = this.goalAim = this.wanted = null;
    this.guide.hide();
  }

  /** Plays it. False if it is not aimed at anything. */
  release(): boolean {
    if (!this.aiming || !this.wanted) return false;
    const made = this.events.onDecide(this.wanted);
    this.clear();
    this.meets.visible = false;
    if (!made) return false;
    this.play = made;
    this.announcedHold = false;
    return true;
  }

  /** Where the ball is on the picture. */
  get ballSeen(): Pointed {
    return this.seen(this.origin());
  }

  /** Somewhere in front of the ball, to start from with the keys. */
  private ahead(): Pointed {
    const { x, y } = this.seen(this.origin());
    return { x, y: Math.min(0.9, y + 0.3) };
  }

  private seen([x, y, z]: Vec): Pointed {
    const at = new Vector3(x, y, z).project(this.camera);
    return { x: at.x, y: at.y };
  }

  private want(aim: Aim): Preview | null {
    this.goalAim = aim;
    return this.shown(this.toGoal(aim));
  }

  private shown(wanted: Input | null): Preview | null {
    this.wanted = wanted;
    if (wanted !== null) return this.show(wanted);
    this.guide.hide();
    return null;
  }

  /** What is under a point of the picture: the goal, or else the grass. */
  private look(at: Pointed): Preview | null {
    const point = { x: clamp(at.x, -0.98, 0.98), y: clamp(at.y, -0.98, 0.98) };
    this.cursor = point;
    const goal = this.onGoalLine(point);
    if (goal && goal.y > 0 && Math.abs(goal.x) < 4.6) {
      const shot = this.toGoal(aimAt(goal));
      if (shot !== null) return this.shown(shot);
    }
    const grass = this.onGrass(point);
    return this.shown(this.toGrass(grass.x, grass.z));
  }

  /** The grass under a point of the picture, and no further than the goal line. */
  private onGrass(point: Pointed): Spot {
    return onPitch(this.under(point));
  }

  /** The same, wherever it is. */
  private under({ x, y }: Pointed): Spot {
    const eye = this.camera.position;
    const ray = new Vector3(x, y, 0.5).unproject(this.camera).sub(eye);
    const toLine = ray.z < 0 ? (LINE - eye.z) / ray.z : Infinity;
    const down = ray.y < 0 ? -eye.y / ray.y : Infinity;
    const far = Math.min(toLine > 0 ? toLine : Infinity, down, 80 / ray.length());
    return { x: eye.x + ray.x * far, z: eye.z + ray.z * far };
  }
}

/** As close to the goal line as the ball is ever played. */
const LINE = 0.6;
const onPitch = ({ x, z }: Spot): Spot => ({ x: clamp(x, -33, 33), z: Math.max(LINE, z) });
