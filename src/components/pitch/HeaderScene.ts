import {
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
} from "three";
import { aimAt, aimFromKey, spread, type Aim, type Chance } from "@/game/pitch/aim";
import {
  CROSS_TIME,
  crossAt,
  crossedFrom,
  headerPose,
  LAST_JUMP,
  leapTiming,
  type Header,
  type Leap,
} from "@/game/pitch/header";
import { keeperPose } from "@/game/pitch/keeper";
import { strikePose } from "@/game/pitch/strike";
import { clamp, mix, smooth } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import { SCENERY, type Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, netGive, rollTo } from "./scenery";
import { TimedScene, type Pointed, type TimedEvents } from "./TimedScene";

/** Slowed a little, to have time to choose a corner and a moment. */
const PACE = 0.7;
/** The first look is at whoever crosses it. */
const LEAD_IN = -2.5;

/** Heading a cross at goal, watched from behind the player. */
export class HeaderScene extends TimedScene<Leap, Header> {
  private readonly player: Figure;
  private readonly crosser: Figure;
  private readonly keeper: Figure;
  private readonly ball = buildBall();
  private readonly goal = buildGoal();
  /** Where the ball can be met: the disc fills the ring when it is time to jump. */
  private readonly ring: Mesh;
  private readonly disc: Mesh;
  private readonly target: Mesh;
  private readonly centre: Mesh;
  private readonly run = new Group();
  private readonly wing = new Group();
  private clock = 0;
  protected readonly from = LEAD_IN;
  protected readonly lastCall = LAST_JUMP;
  protected override readonly lead = 1.35;
  protected override readonly across = [36, 46] as const;

  /** `window` is how many seconds are good enough for a clean header. */
  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<Leap, Header>,
    private chance: Chance,
    private readonly window: number,
    private aim: Aim,
    /** Called when the arrow keys move the aim. */
    private readonly onAim: (aim: Aim) => void,
    cast: Cast,
  ) {
    super(canvas, cast.fans, 6);
    this.player = new Figure(cast.player, cast.number);
    this.crosser = new Figure(cast.mate, cast.number === 7 ? 11 : 7);
    this.keeper = new Figure(cast.keeper);
    // Movements are worked out towards +z; here the goal is the other way.
    this.run.rotation.y = Math.PI;
    this.run.add(this.player.group);
    this.wing.add(this.crosser.group);
    const guide = () =>
      new MeshBasicMaterial({
        color: SCENERY.aim,
        toneMapped: false,
        fog: false,
        side: DoubleSide,
        transparent: true,
        depthTest: false,
      });
    this.ring = new Mesh(new RingGeometry(0.33, 0.38, 48), guide());
    this.disc = new Mesh(new CircleGeometry(0.33, 40), guide());
    this.target = new Mesh(new RingGeometry(0.94, 1, 56), guide());
    this.centre = new Mesh(new CircleGeometry(0.07, 20), guide());
    this.scene.add(
      this.run,
      this.wing,
      this.keeper.group,
      this.goal.group,
      this.ball,
      this.ring,
      this.disc,
      this.target,
      this.centre,
    );
    this.stand();
    this.reset();
    this.start();
  }

  /** Another cross, for practice. */
  serve(chance: Chance): void {
    this.chance = chance;
    this.stand();
    this.reset();
  }

  private stand(): void {
    const { spot } = this.chance;
    this.run.position.set(spot[0], 0, spot[2]);
    const from = crossedFrom(this.chance);
    this.wing.position.set(from[0], 0, from[2]);
    this.wing.rotation.y = Math.atan2(spot[0] - from[0], spot[2] - from[2]);
    this.ring.position.set(...spot);
    this.disc.position.set(...spot);
  }

  override key(name: string): boolean {
    const moved = this.play ? null : aimFromKey(this.aim, name);
    if (!moved) return false;
    this.aim = moved;
    this.onAim(moved);
    return true;
  }

  protected inputAt(point: Pointed | null): Leap {
    const touched = point && this.onGoalLine(point);
    if (touched) {
      this.aim = aimAt(touched);
      this.onAim(this.aim);
    }
    return { at: this.time, aim: this.aim };
  }

  private onGoalLine({ x, y }: Pointed): Aim | null {
    const eye = this.camera.position;
    const ray = new Vector3(x, y, 0.5).unproject(this.camera).sub(eye);
    if (ray.z >= 0) return null;
    const hit = eye.clone().addScaledVector(ray, -eye.z / ray.z);
    return { x: hit.x, y: hit.y };
  }

  protected settledAt({ flight }: Header): number {
    return flight?.arrival ?? 0.3;
  }

  protected override pace(): number {
    return PACE;
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const { time, play, chance } = this;
    const { spot } = chance;
    const flight = play?.flight ?? null;
    const ball = flight && time > 0 ? flight.positionAt(time) : crossAt(time, chance);
    rollTo(this.ball, ball);
    // Seen from the player: +z is towards the goal.
    const pose = headerPose(time, play, [spot[0] - ball[0], ball[1], spot[2] - ball[2]]);
    this.player.pose(pose);
    this.crosser.pose(strikePose(time + CROSS_TIME));
    this.keeper.pose(keeperPose(time, flight, this.clock));
    const since = flight ? time - flight.arrival : 0;
    const scored = flight?.result === "goal" && since > 0;
    this.goal.bulge(ball, scored ? netGive(since) : 0);
    for (const stand of this.stands) stand.cheer(scored ? since : 0);

    this.guide();
    const z = spot[2] - pose.pelvis[2];
    if (this.replaying) {
      // From the far side, with the player, the ball and the goal in one picture.
      const back = clamp(7 / this.aspect, 7, 9);
      return {
        from: [spot[0] - back, 1.7, spot[2] + back * 0.42],
        at: [spot[0] - 0.2, 1.5, spot[2] - 0.6],
      };
    }
    // First the cross being hit, then round to the goal in time to choose a corner.
    // A phone held upright has no room for both players at once.
    const wide = this.aspect < 1 ? 17 : 8;
    const turned = smooth(time, -CROSS_TIME - 0.25, -CROSS_TIME + 0.55);
    return {
      from: [spot[0] * 0.5 - 1.1, 2.9, Math.max(z, spot[2] - 0.5) + 8.6],
      at: mix([spot[0] + wide, 1.2, spot[2] - 2], [spot[0] * 0.25, 1.2, 0], turned),
    };
  }

  private guide(): void {
    const waiting = !this.play;
    this.target.visible = this.centre.visible = waiting;
    this.ring.visible = this.disc.visible = this.open && this.time > -CROSS_TIME;
    if (!waiting) return;
    const { x, y } = this.aim;
    this.target.position.set(x, y, 0.14);
    this.target.scale.setScalar(spread(this.aim, this.chance));
    this.centre.position.set(x, y, 0.14);
    const good = leapTiming(this.time, this.window);
    this.disc.scale.setScalar(Math.max(0.01, good));
    Object.assign(this.disc.material, { opacity: good === 1 ? 0.95 : 0.4 });
  }
}
