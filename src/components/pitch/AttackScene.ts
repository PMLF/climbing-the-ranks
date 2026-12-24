import {
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
} from "three";
import { aimAt, aimFromKey, spread, type Aim } from "@/game/pitch/aim";
import {
  attackBall,
  CHOICES,
  inBehind,
  isOffside,
  placeOf,
  poseOf,
  shotFrom,
  spotOf,
  throughTiming,
  type Attack,
  type Choice,
  type Decision,
  type Skill,
} from "@/game/pitch/attack";
import { NAMES, type Break, type Name } from "@/game/pitch/break";
import { keeperPose } from "@/game/pitch/keeper";
import { mix, smooth, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import { SCENERY, type Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, netGive, rollTo } from "./scenery";
import { TimedScene, type Pointed, type TimedEvents } from "./TimedScene";

/** Slowed a little, to have time to look up and choose. */
const PACE = 0.72;
const LEAD_IN = -0.9;
/** How near a tap has to be to someone, as a part of half the height of the picture. */
const NEAR = 0.3;

/** Running at the defence and choosing what to do, watched from behind the player. */
export class AttackScene extends TimedScene<Decision, Attack> {
  private readonly figures: Record<Name, Figure>;
  private readonly lines: Record<Name, Group>;
  private readonly keeper: Figure;
  private readonly ball = buildBall();
  private readonly goal = buildGoal();
  private readonly target: Mesh;
  private readonly centre: Mesh;
  /** Under the player who is free. */
  private readonly free: Mesh;
  /** Where a ball in behind would be met: full when it is time to play it. */
  private readonly space: Mesh;
  private readonly fill: Mesh;
  private clock = 0;
  protected readonly from = LEAD_IN;
  protected lastCall: number;
  protected override readonly across = [50, 50] as const;
  protected override readonly tall = [28, 60] as const;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<Decision, Attack>,
    private readonly skill: Skill,
    private on: Break,
    private aim: Aim,
    /** Called when the arrow keys move the aim. */
    private readonly onAim: (aim: Aim) => void,
    cast: Cast,
  ) {
    super(canvas, cast.fans, 16);
    const number = (other: number, instead: number) => (cast.number === other ? instead : other);
    this.figures = {
      player: new Figure(cast.player, cast.number),
      mate: new Figure(cast.mate, number(11, 8)),
      runner: new Figure({ ...cast.mate, skin: cast.player.skin }, number(7, 10)),
      closer: new Figure(cast.forward, 4),
      last: new Figure({ ...cast.forward, hair: cast.player.hair }, 5),
    };
    const lines = NAMES.map((name) => {
      const line = new Group();
      line.add(this.figures[name].group);
      this.scene.add(line);
      return [name, line] as const;
    });
    this.lines = Object.fromEntries(lines) as Record<Name, Group>;
    this.lastCall = on.lastChoice;
    this.keeper = new Figure(cast.keeper);
    const guide = (over: boolean) =>
      new MeshBasicMaterial({
        color: SCENERY.aim,
        toneMapped: false,
        fog: false,
        side: DoubleSide,
        transparent: true,
        depthTest: !over,
      });
    this.target = new Mesh(new RingGeometry(0.94, 1, 56), guide(true));
    this.centre = new Mesh(new CircleGeometry(0.09, 20), guide(true));
    this.free = new Mesh(new RingGeometry(0.62, 0.72, 48), guide(false));
    this.space = new Mesh(new RingGeometry(1.05, 1.18, 56), guide(false));
    this.fill = new Mesh(new CircleGeometry(1.05, 48), guide(false));
    for (const flat of [this.free, this.space, this.fill]) flat.rotation.x = -Math.PI / 2;
    this.scene.add(
      this.keeper.group,
      this.goal.group,
      this.ball,
      this.target,
      this.centre,
      this.free,
      this.space,
      this.fill,
    );
    this.serve(on);
    this.start();
  }

  /** Another one, for practice. */
  serve(on: Break): void {
    this.on = on;
    this.lastCall = on.lastChoice;
    for (const name of NAMES) {
      const { at, turn } = placeOf(on, name);
      this.lines[name].position.set(...at);
      this.lines[name].rotation.y = turn;
    }
    this.reset();
  }

  override key(name: string): boolean {
    const moved = this.play ? null : aimFromKey(this.aim, name);
    if (!moved) return false;
    this.aim = moved;
    this.onAim(moved);
    return true;
  }

  protected inputAt(point: Pointed | null, named?: string): Decision | null {
    const choice = point ? this.pointedAt(point) : CHOICES.find((one) => one === named);
    return choice ? { choice, aim: this.aim, at: this.time } : null;
  }

  private pointedAt(point: Pointed): Choice | null {
    const away = ([x, y, z]: Vec) => {
      const seen = new Vector3(x, y, z).project(this.camera);
      return Math.hypot((seen.x - point.x) * this.aspect, seen.y - point.y);
    };
    const [mx, , mz] = spotOf(this.on, "mate", this.time);
    const [rx, , rz] = spotOf(this.on, "runner", this.time);
    const pass = away([mx, 1, mz]);
    const through = Math.min(away([rx, 1, rz]), away(inBehind(this.on, this.time)));
    const goal = this.onGoalLine(point);
    if (goal && Math.abs(goal.x) < 4.4 && goal.y > -0.3 && goal.y < 3.4) {
      // The goal is far away and small, so it comes first unless someone is right there.
      if (Math.min(pass, through) > NEAR / 3) {
        this.aim = aimAt(goal);
        this.onAim(this.aim);
        return "shoot";
      }
    }
    if (Math.min(pass, through) > NEAR) return null;
    return pass < through ? "pass" : "through";
  }

  private onGoalLine({ x, y }: Pointed): Aim | null {
    const eye = this.camera.position;
    const ray = new Vector3(x, y, 0.5).unproject(this.camera).sub(eye);
    if (ray.z >= 0) return null;
    const hit = eye.clone().addScaledVector(ray, -eye.z / ray.z);
    return { x: hit.x, y: hit.y };
  }

  protected settledAt({ settled }: Attack): number {
    return settled;
  }

  /** From just before the ball is played. */
  protected override replayFrom({ kick, settled }: Attack): number {
    return (kick?.time ?? settled) - 0.6;
  }

  protected override pace(): number {
    // Once it is chosen there is nothing to wait for.
    return this.play ? 0.9 : PACE;
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const { time, play } = this;
    for (const name of NAMES) this.figures[name].pose(poseOf(this.on, name, time, play));
    const ball = attackBall(this.on, time, play);
    rollTo(this.ball, ball);
    const shot = play?.shot ?? null;
    const since = shot ? time - shot.struck : -1;
    this.keeper.pose(keeperPose(since, since > 0 ? shot!.flight : null, this.clock));
    const inNet = shot?.flight.result === "goal" ? since - shot.flight.arrival : 0;
    this.goal.bulge(ball, inNet > 0 ? netGive(inNet) : 0);
    for (const stand of this.stands) stand.cheer(Math.max(0, inNet));
    this.guide();
    return this.watch(ball);
  }

  private watch(ball: Vec): CameraShot {
    const { time, play } = this;
    const [, , z] = spotOf(this.on, "player", time, play);
    const back = this.aspect < 1 ? 10 : 9;
    const behind: CameraShot = {
      from: [0.2 * this.on.side, 4.4, z + back],
      at: [0.3 * this.on.side, this.aspect < 1 ? 1.9 : 0.9, z - 9],
    };
    if (!play?.kick) return behind;
    // After the pass, the picture goes with the ball.
    const go = smooth(time, play.kick.time, play.kick.time + 1.1);
    const [x, , far] = ball;
    const follow = Math.max(far, 1);
    return {
      from: mix(behind.from, [x * 0.45, 4, Math.max(follow + back + 1, 13)], go),
      at: mix(behind.at, [x * 0.6, 0.8, follow - 7], go),
    };
  }

  private guide(): void {
    const { time, aim, open } = this;
    const waiting = !this.play;
    this.target.visible = this.centre.visible = waiting;
    this.free.visible = waiting;
    this.space.visible = this.fill.visible = waiting && !isOffside(this.on, time);
    if (!waiting) return;
    this.target.position.set(aim.x, aim.y, 0.14);
    this.target.scale.setScalar(
      spread(aim, shotFrom(this.on, Math.max(0, time), this.skill.unsteady)),
    );
    this.centre.position.set(aim.x, aim.y, 0.14);
    const [mx, , mz] = spotOf(this.on, "mate", time);
    this.free.position.set(mx, 0.012, mz);
    const [x, , z] = inBehind(this.on, time);
    this.space.position.set(x, 0.012, z);
    this.fill.position.set(x, 0.01, z);
    const good = throughTiming(this.on, time, this.skill.window);
    this.fill.scale.setScalar(Math.max(0.01, open ? good : 0));
    Object.assign(this.fill.material, { opacity: good === 1 ? 0.95 : 0.35 });
  }
}
