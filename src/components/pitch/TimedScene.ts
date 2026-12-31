import type { Mesh } from "three";
import { contactAt } from "@/game/pitch/contact";
import type { Timing } from "@/game/pitch/steady";
import type { Vec } from "@/game/pitch/vec";
import { hear, react } from "../sound";
import { Film, type Sign } from "./Film";
import type { CameraShot } from "./framing";
import { PitchView } from "./PitchView";

/** What the screen is asked, and told, while something with a right moment is played. */
export interface TimedEvents<Input, Play> {
  /** Decides what comes of it. The input is null if the player let the moment go by. */
  onDecide: (input: Input | null) => Play | null;
  onResult: (play: Play) => void;
  /** Everything has come to rest. */
  onEnd: () => void;
}

const RESULT_DELAY = 0.45;
const REST = 1.5;
/** Less time than this between two pictures says nothing about how fast the ball goes. */
const SHORTEST = 0.001;
const TOO_FAST = 60;
const ONE_TOUCH = 0.12;
const REPLAY_SPEED = 0.35;

/**
 * Something that runs by itself until the player picks the moment to act: a tackle or a
 * save. Times are in seconds, each with its own zero.
 */
export abstract class TimedScene<Input, Play> extends PitchView {
  protected time = 0;
  protected play: Play | null = null;
  /** Watching it again. */
  protected replaying = false;
  /** 0 while waiting to start, and once it is over. */
  protected speed = 0;
  private announced = false;
  /** The video being made of it. */
  private filming: Film | null = null;
  /** How fast the ball was going. */
  private ballSpeed: Vec | null = null;
  /** One touch can take two pictures to show, and is heard once. */
  private heardUntil = -Infinity;
  /** How well the player timed what he did last. Null if he did nothing, or nothing would do. */
  timing: Timing | null = null;
  protected abstract readonly events: TimedEvents<Input, Play>;
  protected abstract readonly from: number;
  /** The last moment to act. */
  protected abstract lastCall: number;

  /** `from` is where a swipe that ended at `point` began. */
  protected abstract inputAt(point: Pointed | null, from: Pointed | null): Input | null;
  /** How well something done at this time was timed. */
  protected abstract timingOf(time: number): Timing | null;
  /** When it is settled: the boot or the hands have got there, or the ball is in. */
  protected abstract settledAt(play: Play): number;
  protected abstract draw(passed: number): CameraShot;
  protected abstract readonly ball: Mesh;
  /** When a chance comes to nothing, which the crowd is sorry about. */
  protected groansAt(play: Play): number | null {
    void play;
    return null;
  }
  /** Whoever gets to the ball now does it with his hands. */
  protected get byHand(): boolean {
    return false;
  }
  /** How long before that a replay starts. */
  protected readonly lead: number = 0.9;
  protected replayFrom(play: Play): number {
    return this.settledAt(play) - this.lead;
  }
  protected pace(): number {
    return 1;
  }

  /** Hears the ball being struck, or hitting the frame, from how it moves. */
  private listen(from: Vec, moved: number): void {
    if (moved < SHORTEST) return;
    const now = this.ball.position.toArray();
    const speed: Vec = [
      (now[0] - from[0]) / moved,
      (now[1] - from[1]) / moved,
      (now[2] - from[2]) / moved,
    ];
    const before = this.ballSpeed;
    // Faster than any shot: it was put somewhere else, and did not go there.
    this.ballSpeed = Math.hypot(...speed) > TOO_FAST ? null : speed;
    if (!before || !this.ballSpeed || this.time < this.heardUntil) return;
    const contact = contactAt(now, before, speed);
    if (!contact) return;
    const gloves = contact.sound === "kick" && this.byHand;
    hear(gloves ? "save" : contact.sound, contact.loud);
    this.heardUntil = this.time + ONE_TOUCH;
  }

  /** For what stops to wait for the player: holds the time there. */
  protected held(): void {}

  /** Whether the player can act now, so that the guide should be shown. */
  protected get open(): boolean {
    return this.speed > 0 && !this.play;
  }

  begin(): void {
    this.reset();
    this.speed = 1;
  }

  reset(): void {
    this.cut();
    this.time = this.from;
    this.play = null;
    this.timing = null;
    this.announced = this.replaying = false;
    this.speed = 0;
    this.quiet = false;
    this.ballSpeed = null;
    this.heardUntil = -Infinity;
  }

  /** The player acts, pointing at the picture or not. Returns whether it was taken. */
  act(point: Pointed | null, from: Pointed | null = null): boolean {
    if (!this.open) return false;
    const input = this.inputAt(point, from);
    if (input === null) return false;
    this.timing = this.timingOf(this.time);
    this.play = this.events.onDecide(input);
    return this.play !== null;
  }

  /** Where on the picture a swipe is shown to begin. */
  get swipedFrom(): Pointed | null {
    return null;
  }

  /** Shows it again, slowly, from shortly before the end. */
  replay(): void {
    if (!this.play) return;
    this.time = this.replayFrom(this.play);
    this.replaying = this.quiet = true;
    this.ballSpeed = null;
    this.heardUntil = -Infinity;
    this.speed = REPLAY_SPEED;
  }

  /** Shows it again and makes a video of it, with the crowd. Null if that cannot be done. */
  async film(sign: Sign): Promise<Blob | null> {
    this.replay();
    try {
      this.filming = new Film(this.canvas, sign);
    } catch {
      return null;
    }
    this.quiet = false;
    return this.filming.made;
  }

  protected override drawn(): void {
    if (!this.filming || !this.play) return;
    this.filming.add(this.time > this.settledAt(this.play) + RESULT_DELAY);
    if (this.speed > 0) return;
    this.filming.finish();
    this.filming = null;
  }

  private cut(): void {
    this.filming?.stop();
    this.filming = null;
  }

  override dispose(): void {
    this.cut();
    super.dispose();
  }

  protected step(passed: number): CameraShot {
    const before = this.time;
    this.time += passed * this.speed * (this.replaying ? 1 : this.pace());
    this.held();
    const moved = this.time - before;
    if (this.open && this.time > this.lastCall) this.play = this.events.onDecide(null);
    if (this.play && this.speed > 0) {
      const settled = this.settledAt(this.play);
      if (!this.announced && this.time > settled + RESULT_DELAY) {
        this.announced = true;
        this.events.onResult(this.play);
      }
      if (this.time > settled + RESULT_DELAY + REST) {
        this.speed = 0;
        this.events.onEnd();
      }
    }
    const from = this.ball.position.toArray();
    const camera = this.draw(moved);
    this.listen(from, moved);
    const groan = this.play && (!this.replaying || this.filming) ? this.groansAt(this.play) : null;
    if (groan !== null && before < groan && this.time >= groan) react("ooh");
    return camera;
  }
}

/** A point of the picture, from -1 to 1 each way. */
export interface Pointed {
  x: number;
  y: number;
}
