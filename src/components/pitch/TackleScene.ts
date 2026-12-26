import { Group, Mesh, MeshBasicMaterial, CircleGeometry, RingGeometry } from "three";
import {
  defenderPose,
  forwardPose,
  lastCall,
  runSoFar,
  SLIDE_TIME,
  tackledBall,
  timing,
  type Duel,
  type Tackle,
} from "@/game/pitch/tackle";
import { mirrored, type Skeleton } from "@/game/pitch/body";
import { BALL_RADIUS } from "@/game/pitch/strike";
import { clamp, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import { SCENERY, type Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal } from "./scenery";
import { TimedScene, type TimedEvents } from "./TimedScene";

/** They come into the picture running, with time to see the first touches. */
const LEAD_IN = -1.6;

/** Draws one tackle, sliding or standing, watched from the touchline. */
export class TackleScene extends TimedScene<number, Tackle> {
  private readonly defender: Figure;
  private readonly forward: Figure;
  private readonly ball = buildBall();
  private readonly ring: Mesh;
  private readonly disc: Mesh;
  protected readonly from = LEAD_IN;
  protected lastCall = 0;
  private readonly run = new Group();

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<number, Tackle>,
    private duel: Duel,
    cast: Cast,
  ) {
    super(canvas, cast.fans, 27);
    this.defender = new Figure(cast.player, cast.number);
    this.forward = new Figure(cast.forward, 9);
    const guide = new MeshBasicMaterial({ color: SCENERY.aim, toneMapped: false });
    this.ring = new Mesh(new RingGeometry(0.44, 0.5, 48), guide);
    this.disc = new Mesh(new CircleGeometry(0.44, 40), guide.clone());
    Object.assign(this.disc.material, { transparent: true, opacity: 0.4 });
    for (const mark of [this.ring, this.disc]) mark.rotation.x = -Math.PI / 2;
    // The players are worked out running towards +z; here the goal is the other way.
    const { run } = this;
    run.rotation.y = Math.PI;
    run.add(this.defender.group, this.forward.group, this.ball, this.ring, this.disc);
    this.scene.add(run, buildGoal().group);
    this.face(duel);
    this.start();
  }

  /** Another forward, for another go. */
  face(duel: Duel): void {
    this.duel = duel;
    this.lastCall = lastCall(duel);
    this.run.position.set(duel.across, 0, duel.out);
    this.standOn(duel.mirrored ? 1 : -1);
    this.reset();
  }

  protected inputAt(): number {
    return this.time;
  }

  protected settledAt({ contact }: Tackle): number {
    return Math.min(contact, this.lastCall + SLIDE_TIME);
  }

  protected draw(): CameraShot {
    const { time, play: tackle, duel } = this;
    const turned = duel.mirrored ? mirrored : (pose: Skeleton) => pose;
    this.defender.pose(turned(defenderPose(time, tackle, duel)));
    this.forward.pose(turned(forwardPose(time, tackle, duel)));
    // The camera is always on the side the slide does not come from.
    const side = duel.mirrored ? -1 : 1;
    const [x, ...rest] = tackledBall(time, tackle, duel);
    const ball: Vec = [x * side, ...rest];
    this.ball.position.set(...ball);
    this.ball.rotation.x = ball[2] / BALL_RADIUS;
    this.ball.rotation.z = -ball[0] / BALL_RADIUS;
    this.guide(ball[0], ball[2]);

    // A little ahead of them, looking back, and far enough away for both on a phone.
    const along = duel.out - runSoFar(time, tackle, duel);
    const back = clamp(6.4 / Math.min(1, this.aspect * 1.25), 6.4, 8.2);
    return {
      from: [duel.across + side * back, 1.9, along - 2.8],
      at: [duel.across - side * 0.5, 0.72, along - 0.85],
    };
  }

  /** Fills up as the moment to slide comes: full, and brighter, is when to go. */
  private guide(x: number, z: number): void {
    this.ring.visible = this.disc.visible = this.open;
    if (!this.open) return;
    const good = timing(this.time, this.duel);
    this.ring.position.set(x, 0.012, z);
    this.disc.position.set(x, 0.01, z);
    this.disc.scale.setScalar(Math.max(0.01, good));
    Object.assign(this.disc.material, { opacity: good === 1 ? 0.95 : 0.35 });
  }
}
