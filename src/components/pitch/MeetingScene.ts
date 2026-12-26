import { CircleGeometry, Group, Mesh, RingGeometry } from "three";
import { aimAt, aimFromKey, spread, type Aim } from "@/game/pitch/aim";
import type { Header, Leap } from "@/game/pitch/header";
import type { Way } from "@/game/pitch/meeting";
import { keeperPose } from "@/game/pitch/keeper";
import { strikePose } from "@/game/pitch/strike";
import { clamp, mix, smooth } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import type { Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, guideMaterial, netGive, rollTo } from "./scenery";
import { TimedScene, type Pointed, type TimedEvents } from "./TimedScene";

/** Slowed a little, to have time to choose a corner and a moment. */
const PACE = 0.7;
/** The first look is at whoever crosses it. */
const LEAD_IN = -2.5;

/** Sending a cross at goal first time, watched from behind the player. */
export class MeetingScene extends TimedScene<Leap, Header> {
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
  private guideSize = 1;
  private clock = 0;
  protected readonly from = LEAD_IN;
  protected lastCall: number;
  protected override readonly lead = 1.35;
  protected override readonly across = [36, 46] as const;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<Leap, Header>,
    private way: Way,
    private aim: Aim,
    /** Called when the arrow keys move the aim. */
    private readonly onAim: (aim: Aim) => void,
    cast: Cast,
  ) {
    super(canvas, cast.fans, 7);
    this.lastCall = way.lastCall;
    this.player = new Figure(cast.player, cast.number);
    this.crosser = new Figure(cast.mate, cast.number === 7 ? 11 : 7);
    this.keeper = new Figure(cast.keeper);
    this.run.add(this.player.group);
    this.wing.add(this.crosser.group);
    this.ring = new Mesh(new RingGeometry(0.33, 0.38, 48), guideMaterial(true));
    this.disc = new Mesh(new CircleGeometry(0.33, 40), guideMaterial(true));
    this.target = new Mesh(new RingGeometry(0.94, 1, 56), guideMaterial(true));
    this.centre = new Mesh(new CircleGeometry(0.07, 20), guideMaterial(true));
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
  serve(way: Way): void {
    this.way = way;
    this.lastCall = way.lastCall;
    this.stand();
    this.reset();
  }

  private stand(): void {
    const { chance, place, servedFrom: from } = this.way;
    const { spot } = chance;
    this.run.position.set(...place.at);
    this.run.rotation.y = place.turn;
    this.wing.position.set(from[0], 0, from[2]);
    this.wing.rotation.y = Math.atan2(spot[0] - from[0], spot[2] - from[2]);
    // In the air it faces the camera; for a ball at the feet it lies on the grass.
    const low = spot[1] < 1;
    for (const mark of [this.ring, this.disc]) {
      mark.position.set(spot[0], low ? 0.012 : spot[1], spot[2]);
      mark.rotation.x = low ? -Math.PI / 2 : 0;
      Object.assign(mark.material, { depthTest: low });
    }
    this.ring.scale.setScalar(low ? 1.9 : 1);
    this.guideSize = low ? 1.9 : 1;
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

  protected settledAt({ flight }: Header): number {
    return flight?.arrival ?? 0.3;
  }

  protected override pace(): number {
    return PACE;
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const { time, play, way } = this;
    const { spot } = way.chance;
    const flight = play?.flight ?? null;
    const ball = flight && time > 0 ? flight.positionAt(time) : way.ballAt(time);
    rollTo(this.ball, ball);
    const pose = way.pose(time, play, ball);
    this.player.pose(pose);
    this.crosser.pose(strikePose(time + way.travels));
    this.keeper.pose(keeperPose(time, flight, this.clock));
    const since = flight ? time - flight.arrival : 0;
    const scored = flight?.result === "goal" && since > 0;
    this.goal.bulge(ball, scored ? netGive(since) : 0);
    this.cheer(scored ? since : 0);

    this.guide();
    const z = way.out(time, pose);
    if (this.replaying) {
      // From the far side, with the player, the ball and the goal in one picture.
      const back = clamp(7 / this.aspect, 7, 9);
      return {
        from: [spot[0] - way.side * back, 1.7, spot[2] + back * 0.42],
        at: [spot[0] - way.side * 0.2, spot[1] < 1 ? 1 : 1.5, spot[2] - 0.6],
      };
    }
    // First the cross being hit, then round to the goal in time to choose a corner.
    // A phone held upright has no room for both players at once.
    const wide = this.aspect < 1 ? 17 : 8;
    const turned = this.still ? 1 : smooth(time, -way.travels - 0.25, -way.travels + 0.55);
    return {
      from: [spot[0] * 0.5 - way.side * 1.1, 2.9, Math.max(z, spot[2] - 0.5) + 8.6],
      at: mix([spot[0] + way.side * wide, 1.2, spot[2] - 2], [spot[0] * 0.25, 1.2, 0], turned),
    };
  }

  private guide(): void {
    const waiting = !this.play;
    this.target.visible = this.centre.visible = waiting;
    this.ring.visible = this.disc.visible = this.open && this.time > -this.way.travels;
    if (!waiting) return;
    const { x, y } = this.aim;
    this.target.position.set(x, y, 0.14);
    this.target.scale.setScalar(spread(this.aim, this.way.chance));
    this.centre.position.set(x, y, 0.14);
    const good = this.way.timing(this.time);
    this.disc.scale.setScalar(Math.max(0.01, good) * this.guideSize);
    Object.assign(this.disc.material, { opacity: good === 1 ? 0.95 : 0.4 });
  }
}
