import type { Timing } from "@/game/pitch/steady";
import { slowed } from "@/game/pitch/slowed";
import { Group } from "three";
import { SPEED } from "@/game/pitch/jog";
import { keeperPose } from "@/game/pitch/keeper";
import {
  isBehind,
  lastStop,
  placeOfStop,
  settledStop,
  stopBall,
  stoppedPose,
  stopperPose,
  stopTiming,
  stopToPitch,
  type Stop,
  type Stopped,
  timingOfStop,
} from "@/game/pitch/stop";
import { clamp, mix, smooth, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import { MomentMark } from "./Guide";
import type { Cast } from "./looks";
import type { CameraShot } from "./framing";
import { buildBall, buildGoal, rollTo } from "./scenery";
import { TimedScene, type TimedEvents } from "./TimedScene";

const LEAD_IN = -2.1;

/** From the side the player does not come from, unless the striker would then hide him. */
const seenFrom = ({ style }: Stop): 1 | -1 => (style === "round" || style === "front" ? 1 : -1);

/** Stopping a forward near goal, watched from one side. */
export class StopScene extends TimedScene<number, Stopped> {
  private readonly player: Figure;
  private readonly forward: Figure;
  private readonly keeper: Figure;
  protected readonly ball = buildBall();
  private readonly run = new Group();
  private readonly rival = new Group();
  private readonly mark = new MomentMark(this.scene, 0.5, null);
  private clock = 0;
  protected readonly from = LEAD_IN;
  protected lastCall = 0;
  protected override readonly lead = 1.1;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<number, Stopped>,
    private on: Stop,
    cast: Cast,
  ) {
    super(canvas, cast.fans, on.spot[2] - 1);
    this.player = new Figure(cast.player, cast.number);
    this.forward = new Figure(cast.forward, 9);
    this.keeper = new Figure(cast.goalie, 1);
    this.run.add(this.player.group);
    this.rival.add(this.forward.group);
    this.scene.add(this.run, this.rival, this.keeper.group, buildGoal().group, this.ball);
    this.serve(on);
    this.start();
  }

  /** Another one, for practice. */
  serve(on: Stop): void {
    this.on = on;
    this.lastCall = lastStop(on);
    const { at, turn } = placeOfStop(on);
    this.run.position.set(...at);
    this.run.rotation.y = turn;
    this.standOn(seenFrom(on) * on.side < 0 ? 1 : -1);
    this.reset();
  }

  protected inputAt(): number {
    return this.time;
  }

  protected timingOf(time: number): Timing | null {
    return timingOfStop(time, this.on);
  }

  protected settledAt(play: Stopped): number {
    return settledStop(play, this.on);
  }

  protected override pace(): number {
    return this.play ? 0.9 : slowed(stopTiming(this.time, this.on));
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const { time, play, on } = this;
    this.player.pose(stopperPose(time, on, play));
    const { at, turn, pose } = stoppedPose(time, on, play);
    this.rival.position.set(...at);
    this.rival.rotation.y = turn;
    this.forward.pose(pose);
    const ball = stopBall(time, on, play);
    rollTo(this.ball, ball);
    this.keeper.pose(keeperPose(time, time > 0 ? (play?.against ?? null) : null, this.clock));
    this.cheer(play?.result === "won" ? time - this.settledAt(play) : 0, false);

    if (this.open) this.mark.show(ball, stopTiming(time, on));
    else this.mark.hide();
    return this.watch(ball);
  }

  private watch(ball: Vec): CameraShot {
    const { time, play, on } = this;
    const near = clamp(8 / Math.min(1, this.aspect * 1.25), 8, 9.8);
    const behind = isBehind(on.style);
    // The ball and the two of them have to be in the picture together when it is time to go.
    const before = clamp(-time, 0, 1.15);
    const middle = behind ? 1.45 * before - 0.6 : 1.2 * (before / 1.15 - 1);
    // They run at each other before a shot, which fits a phone only seen from behind one of them.
    const angle = behind ? 0.2 : 0.9;
    const reach = behind ? 2.9 * before + 1.4 : (SPEED * before + 1.2) * Math.cos(angle);
    const back = Math.max(near, reach / (this.aspect < 1 ? 0.28 : 0.39));
    const from = stopToPitch(on, [
      seenFrom(on) * back * Math.cos(angle),
      2.1,
      middle - back * Math.sin(angle),
    ]);
    const at = stopToPitch(on, [0, 1, middle]);
    // A ball that gets past is followed to see where it goes.
    const lost = play?.result === "lost" && !this.still && !this.replaying;
    const away = lost ? smooth(time, isBehind(on.style) ? 0.9 : 0.12, 1.6) * 0.75 : 0;
    const shot = { from, at: mix(at, [ball[0], 0.8, Math.max(0, ball[2])], away) };
    const settled = play ? this.settledAt(play) : Infinity;
    return this.following(shot, ball, time < settled);
  }
}
