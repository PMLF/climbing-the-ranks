import { Group, Mesh, MeshBasicMaterial, CircleGeometry, RingGeometry } from "three";
import {
  defenderPose,
  forwardPose,
  LAST_CALL,
  runSoFar,
  SLIDE_TIME,
  tackledBall,
  timing,
  type Tackle,
} from "@/game/pitch/tackle";
import { BALL_RADIUS } from "@/game/pitch/strike";
import { clamp } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import { SCENERY, type Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal } from "./scenery";
import { TimedScene, type TimedEvents } from "./TimedScene";

/** They come into the picture running, with time to see the first touches. */
const LEAD_IN = -1.6;
/** Where the forward is at time 0, and the line he runs along. */
const [LINE, FROM_GOAL] = [2, 38];

/** Draws one sliding tackle, watched from the touchline. */
export class TackleScene extends TimedScene<number, Tackle> {
  private readonly defender: Figure;
  private readonly forward: Figure;
  private readonly ball = buildBall();
  private readonly ring: Mesh;
  private readonly disc: Mesh;
  protected readonly from = LEAD_IN;
  protected readonly lastCall = LAST_CALL;

  /** `window` is how many seconds of each touch are good enough to win the ball. */
  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<number, Tackle>,
    private readonly window: number,
    cast: Cast,
  ) {
    super(canvas, cast.fans, FROM_GOAL - 11);
    this.defender = new Figure(cast.player, cast.number);
    this.forward = new Figure(cast.forward, 9);
    const guide = new MeshBasicMaterial({ color: SCENERY.aim, toneMapped: false });
    this.ring = new Mesh(new RingGeometry(0.44, 0.5, 48), guide);
    this.disc = new Mesh(new CircleGeometry(0.44, 40), guide.clone());
    Object.assign(this.disc.material, { transparent: true, opacity: 0.4 });
    for (const mark of [this.ring, this.disc]) mark.rotation.x = -Math.PI / 2;
    // The players are worked out running towards +z; here the goal is the other way.
    const run = new Group();
    run.rotation.y = Math.PI;
    run.position.set(LINE, 0, FROM_GOAL);
    run.add(this.defender.group, this.forward.group, this.ball, this.ring, this.disc);
    this.scene.add(run, buildGoal().group);
    this.reset();
    this.start();
  }

  protected inputAt(): number {
    return this.time;
  }

  protected settledAt({ contact }: Tackle): number {
    return Math.min(contact, LAST_CALL + SLIDE_TIME);
  }

  protected draw(): CameraShot {
    const { time, play: tackle } = this;
    this.defender.pose(defenderPose(time, tackle));
    this.forward.pose(forwardPose(time, tackle));
    const ball = tackledBall(time, tackle);
    this.ball.position.set(...ball);
    this.ball.rotation.x = ball[2] / BALL_RADIUS;
    this.ball.rotation.z = -ball[0] / BALL_RADIUS;
    this.guide(ball[0], ball[2]);

    // A little ahead of them, looking back, and far enough away for both on a phone.
    const along = FROM_GOAL - runSoFar(time, tackle);
    const back = clamp(6.4 / Math.min(1, this.aspect * 1.25), 6.4, 8.2);
    return {
      from: [LINE + back, 1.9, along - 2.8],
      at: [LINE - 0.5, 0.72, along - 0.85],
    };
  }

  /** Fills up as the moment to slide comes: full, and brighter, is when to go. */
  private guide(x: number, z: number): void {
    this.ring.visible = this.disc.visible = this.open;
    if (!this.open) return;
    const good = timing(this.time, this.window);
    this.ring.position.set(x, 0.012, z);
    this.disc.position.set(x, 0.01, z);
    this.disc.scale.setScalar(Math.max(0.01, good));
    Object.assign(this.disc.material, { opacity: good === 1 ? 0.95 : 0.35 });
  }
}
