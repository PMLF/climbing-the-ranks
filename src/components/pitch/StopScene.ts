import { CircleGeometry, Group, Mesh, RingGeometry } from "three";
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
} from "@/game/pitch/stop";
import { clamp, mix, smooth, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import type { Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, guideMaterial, rollTo } from "./scenery";
import { TimedScene, type TimedEvents } from "./TimedScene";

const PACE = 0.72;
const LEAD_IN = -2.1;

/** From the side the player does not come from, unless the striker would then hide him. */
const seenFrom = ({ style }: Stop): 1 | -1 => (style === "round" || style === "front" ? 1 : -1);

/** Stopping a forward near goal, watched from one side. */
export class StopScene extends TimedScene<number, Stopped> {
  private readonly player: Figure;
  private readonly forward: Figure;
  private readonly keeper: Figure;
  private readonly ball = buildBall();
  private readonly run = new Group();
  private readonly rival = new Group();
  private readonly ring = new Mesh(new RingGeometry(0.44, 0.5, 48), guideMaterial(false));
  private readonly disc = new Mesh(new CircleGeometry(0.44, 40), guideMaterial(false));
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
    for (const mark of [this.ring, this.disc]) mark.rotation.x = -Math.PI / 2;
    this.scene.add(
      this.run,
      this.rival,
      this.keeper.group,
      buildGoal().group,
      this.ball,
      this.ring,
      this.disc,
    );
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

  protected settledAt(play: Stopped): number {
    return settledStop(play, this.on);
  }

  protected override pace(): number {
    return PACE;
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
    this.cheer(play?.result === "won" ? time - this.settledAt(play) : 0);

    this.ring.visible = this.disc.visible = this.open;
    const good = stopTiming(time, on);
    this.ring.position.set(ball[0], 0.012, ball[2]);
    this.disc.position.set(ball[0], 0.01, ball[2]);
    this.disc.scale.setScalar(Math.max(0.01, good));
    Object.assign(this.disc.material, { opacity: good === 1 ? 0.95 : 0.35 });
    return this.watch(ball);
  }

  private watch(ball: Vec): CameraShot {
    const { time, play, on } = this;
    const near = clamp(8 / Math.min(1, this.aspect * 1.25), 8, 9.8);
    // The pass and the two of them have to be in the picture together when it is time to go.
    const before = clamp(-time, 0, 1.15);
    const reach = isBehind(on.style) ? 2.9 * before + 1.4 : 0;
    const back = Math.max(near, reach / (this.aspect < 1 ? 0.28 : 0.39));
    const middle = isBehind(on.style) ? 1.45 * before - 0.6 : -1.2;
    const from = stopToPitch(on, [seenFrom(on) * back, 2.1, middle - 1.6]);
    const at = stopToPitch(on, [0, 1, middle]);
    // A ball that gets past is followed to see where it goes.
    const lost = play?.result === "lost" && !this.still && !this.replaying;
    const away = lost ? smooth(time, isBehind(on.style) ? 0.9 : 0.12, 1.6) * 0.75 : 0;
    return { from, at: mix(at, [ball[0], 0.8, Math.max(0, ball[2])], away) };
  }
}
