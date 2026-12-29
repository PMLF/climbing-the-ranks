import type { Timing } from "@/game/pitch/steady";
import {
  CircleGeometry,
  DoubleSide,
  type Fog,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
} from "three";
import {
  FIRST_READ,
  HOME,
  isTime,
  reading,
  type Dive,
  type Faced,
  type KeeperPlay,
  diveTiming,
} from "@/game/pitch/dive";
import { keeperPose } from "@/game/pitch/keeper";
import { STRIKE_START, strikePose } from "@/game/pitch/strike";
import { clamp, mix } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import { SCENERY, type Cast } from "./looks";
import type { CameraShot } from "./framing";
import { buildBall, buildGoal, buildStand, netGive, rollTo } from "./scenery";
import { TimedScene, type Pointed, type TimedEvents } from "./TimedScene";

/** The flight of the ball is slowed down until the keeper goes, or nobody could react. */
const FLIGHT_PACE = 0.36;
const DIVE_PACE = 0.8;

/** Facing a shot, watched from behind the goal. */
export class KeeperScene extends TimedScene<Dive, KeeperPlay> {
  private readonly keeper: Figure;
  private readonly shooter: Figure;
  protected readonly ball = buildBall();
  private readonly goal = buildGoal();
  private readonly ring: Mesh;
  private readonly mark: MeshBasicMaterial;
  private readonly spot: Mesh;
  private clock = 0;
  protected readonly from = STRIKE_START;
  protected lastCall: number;
  protected override readonly across = [31, 36] as const;
  protected override readonly tall = [15, 50] as const;

  /** `blur` is how well the keeper reads a shot: less is better. */
  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<Dive, KeeperPlay>,
    private faced: Faced,
    private readonly blur: number,
    cast: Cast,
  ) {
    super(canvas, cast.fans, 9.5);
    // Watched from behind the goal, so there is a stand at the other end too.
    const opposite = buildStand(cast.fans);
    opposite.group.position.set(0, 0, 58);
    opposite.group.rotation.y = Math.PI;
    this.stands.push(opposite);
    this.scene.add(opposite.group);
    this.lastCall = 0;
    this.keeper = new Figure(cast.goalie, cast.number);
    this.shooter = new Figure(cast.forward, 9);
    this.stand();
    const guide = (this.mark = new MeshBasicMaterial({
      color: SCENERY.aim,
      toneMapped: false,
      fog: false,
      side: DoubleSide,
    }));
    this.ring = new Mesh(new RingGeometry(0.93, 1, 56), guide);
    this.spot = new Mesh(new CircleGeometry(0.09, 20), guide);
    this.scene.add(
      this.goal.group,
      this.keeper.group,
      this.shooter.group,
      this.ball,
      this.ring,
      this.spot,
    );
    this.reset();
    this.start();
  }

  /** Another shot to face, for practice. */
  face(faced: Faced): void {
    this.faced = faced;
    this.stand();
    this.reset();
  }

  /** Puts the shooter where the shot comes from. */
  private stand(): void {
    const { from: spot } = this.faced.shot;
    this.shooter.group.position.set(spot[0], 0, spot[2]);
    this.shooter.group.rotation.y = Math.PI + Math.atan2(spot[0], spot[2]);
    this.lastCall = this.faced.arrival - 0.02;
    this.keeper.group.position.z = this.faced.stands;
  }

  /**
   * As far from the keeper as the finger went, the same way. Or at the point touched on the goal,
   * or without one, at the middle of the ring.
   */
  protected inputAt(point: Pointed | null, from: Pointed | null): Dive {
    const guess = reading(this.faced, this.time, this.blur);
    const [to, start] = [point, from].map((at) => at && this.onGoalLine(at, this.faced.stands));
    if (to && start) {
      return { at: this.time, x: HOME[0] + to.x - start.x, y: HOME[1] + to.y - start.y };
    }
    return { at: this.time, x: (to ?? guess).x, y: (to ?? guess).y };
  }

  override get swipedFrom(): Pointed {
    const { x, y } = new Vector3(HOME[0], HOME[1], this.faced.stands).project(this.camera);
    return { x, y };
  }

  protected timingOf(time: number): Timing | null {
    return diveTiming(this.faced, time);
  }

  protected settledAt({ flight }: KeeperPlay): number {
    return flight.arrival;
  }

  protected override groansAt(play: KeeperPlay): number | null {
    return play.saved ? this.settledAt(play) : null;
  }

  protected override pace(): number {
    if (this.time < 0) return 1;
    return this.play ? DIVE_PACE : FLIGHT_PACE;
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const { time, play, faced } = this;
    this.shooter.pose(strikePose(time));
    // Until the keeper goes, nothing shows but the small hop as the ball is struck.
    this.keeper.pose(keeperPose(play ? time : Math.min(time, 0), play?.save ?? null, this.clock));
    const flight = play?.flight;
    const ball = time <= 0 ? faced.shot.from : (flight ?? faced.flight).positionAt(time);
    rollTo(this.ball, ball);
    const since = time - (flight?.arrival ?? Infinity);
    this.goal.bulge(ball, flight?.result === "goal" && since > 0 ? netGive(since) : 0);
    this.cheer(play?.saved ? since : 0, false);
    this.guide();

    // The nearest stand is where the camera is, but it is seen when watching again.
    this.stands[0]!.group.visible = this.replaying;
    const air = this.scene.fog as Fog;
    air.near = this.replaying ? 34 : 62;
    air.far = this.replaying ? 95 : 130;
    // Watched again from the front, where the dive is seen best.
    if (this.replaying) {
      const { from } = faced.shot;
      const target = faced.meets;
      const near = faced.stands;
      const x = clamp(target.x * 0.5, -1.4, 1.4);
      const out = near + (this.aspect < 1 ? 13 : 10.5);
      // To the side of the ball's path, or it would fly into the picture.
      const passing = mix([target.x, 0, 0], from, Math.min(1, out / from[2]))[0];
      return { from: [passing - Math.sign(target.x) * 2.6, 1.7, out], at: [x, 1.1, near] };
    }
    return { from: [0, 3.6, -15 + faced.stands * 0.6], at: [0, 1.35, 1] };
  }

  /** The ring always holds the spot the ball is going to, and changes colour when it is time. */
  private guide(): void {
    const shown = this.open && this.time > FIRST_READ;
    this.ring.visible = this.spot.visible = shown;
    if (!shown) return;
    const { x, y, r } = reading(this.faced, this.time, this.blur);
    const z = this.faced.stands - 0.05;
    this.ring.position.set(x, y, z);
    this.ring.scale.setScalar(r);
    this.mark.color.set(isTime(this.faced, this.time) ? SCENERY.now : SCENERY.aim);
    this.spot.position.set(x, y, z);
  }
}
