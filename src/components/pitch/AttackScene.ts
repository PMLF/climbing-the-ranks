import { CircleGeometry, Group, Mesh, RingGeometry, Vector3 } from "three";
import type { Risk } from "@/game/dice";
import { aimAt, aimFromKey, spread, type Aim } from "@/game/pitch/aim";
import {
  isOffside,
  lastCall,
  openBall,
  runnerAt,
  shotFrom,
  targetOf,
  timing,
  type Attack,
  type Decision,
  type OpenPlay,
  type Skill,
} from "@/game/pitch/open";
import { keeperPose } from "@/game/pitch/keeper";
import { WIND_UP } from "@/game/pitch/kick";
import { placeOf, spotOf } from "@/game/pitch/runners";
import { mix, smooth, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import type { Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, guideMaterial, netGive, rollTo } from "./scenery";
import { TimedScene, type Pointed, type TimedEvents } from "./TimedScene";

/** Slowed a little, to have time to look up and choose. */
const PACE = 0.72;
const LEAD_IN = -0.9;
/** How near a tap has to be to something, as a part of half the height of the picture. */
const NEAR = 0.3;
const RISKS: readonly Risk[] = ["safe", "balanced", "risky"];

/** On the grass where a pass would be met, or where to run: full when it is on. */
interface Mark {
  ring: Mesh;
  fill: Mesh;
}

/** Open play with the ball at the player's feet, watched from behind. */
export class AttackScene extends TimedScene<Decision, Attack> {
  private figures = new Map<string, { figure: Figure; place: Group }>();
  private readonly keeper: Figure;
  private readonly ball = buildBall();
  private readonly goal = buildGoal();
  private readonly target: Mesh;
  private readonly centre: Mesh;
  private readonly marks: Record<Risk, Mark>;
  private clock = 0;
  protected readonly from = LEAD_IN;
  protected lastCall = 0;
  protected override readonly across = [50, 50] as const;
  protected override readonly tall = [28, 60] as const;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<Decision, Attack>,
    private readonly skill: Skill,
    private on: OpenPlay,
    private aim: Aim,
    /** Called when the arrow keys move the aim. */
    private readonly onAim: (aim: Aim) => void,
    private readonly cast: Cast,
  ) {
    super(canvas, cast.fans, 16);
    this.keeper = new Figure(cast.keeper);
    this.target = new Mesh(new RingGeometry(0.94, 1, 56), guideMaterial(true));
    this.centre = new Mesh(new CircleGeometry(0.09, 20), guideMaterial(true));
    const mark = (): Mark => {
      const ring = new Mesh(new RingGeometry(0.85, 0.97, 48), guideMaterial(false));
      const fill = new Mesh(new CircleGeometry(0.85, 40), guideMaterial(false));
      for (const flat of [ring, fill]) {
        flat.rotation.x = -Math.PI / 2;
        this.scene.add(flat);
      }
      return { ring, fill };
    };
    this.marks = { safe: mark(), balanced: mark(), risky: mark() };
    this.scene.add(this.keeper.group, this.goal.group, this.ball, this.target, this.centre);
    this.serve(on);
    this.start();
  }

  /** Another one, for practice. */
  serve(on: OpenPlay): void {
    this.on = on;
    this.lastCall = lastCall(on, this.skill);
    for (const { figure, place } of this.figures.values()) {
      this.scene.remove(place);
      figure.dispose();
    }
    const { player, number, mate, forward } = this.cast;
    // Shirt numbers nobody else has, and faces that are not all the same.
    const ours = [8, 11, 7, 10].filter((other) => other !== number);
    const theirs = [4, 5, 6, 3, 2, 8];
    this.figures = new Map(
      Object.entries(on.runners).map(([name, runner], i) => {
        const odd = i % 2 === 1;
        const figure =
          name === "player"
            ? new Figure(player, number)
            : runner.ours
              ? new Figure(odd ? mate : { ...mate, skin: player.skin }, ours.shift())
              : new Figure(odd ? forward : { ...forward, hair: player.hair }, theirs.shift());
        const place = new Group();
        place.add(figure.group);
        this.scene.add(place);
        return [name, { figure, place }];
      }),
    );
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
    const choice = point ? this.pointedAt(point) : RISKS.find((risk) => risk === named);
    return choice ? { choice, aim: this.aim, at: this.time } : null;
  }

  /** What a tap is nearest to: someone to pass to, the ground to run into, or the goal. */
  private pointedAt(point: Pointed): Risk | null {
    const away = ([x, y, z]: Vec) => {
      const seen = new Vector3(x, y, z).project(this.camera);
      return Math.hypot((seen.x - point.x) * this.aspect, seen.y - point.y);
    };
    let near = { risk: null as Risk | null, off: NEAR };
    for (const risk of RISKS) {
      const act = this.on.acts[risk];
      const mark = targetOf(this.on, risk, Math.max(0, this.time));
      if (!mark) continue;
      let off = away(mark);
      if (act.kind === "pass") {
        const [x, , z] = spotOf(this.on.runners[act.to]!.line, this.time);
        off = Math.min(off, away([x, 1, z]));
      }
      if (off < near.off) near = { risk, off };
    }
    const shot = RISKS.find((risk) => this.on.acts[risk].kind === "shoot");
    const goal = this.onGoalLine(point);
    // The goal is far away and small, so it comes first unless something is right there.
    if (goal && Math.abs(goal.x) < 4.4 && goal.y > -0.3 && goal.y < 3.4 && near.off > NEAR / 3) {
      this.aim = aimAt(goal);
      this.onAim(this.aim);
      // Where there is no shot to take now, this only moves the aim.
      return shot ?? null;
    }
    return near.risk;
  }

  protected settledAt({ settled }: Attack): number {
    return settled;
  }

  /** From just before the ball is played. */
  protected override replayFrom({ kick, carry, settled }: Attack): number {
    return (carry?.from ?? kick?.time ?? settled) - 0.6;
  }

  protected override pace(): number {
    // Once it is chosen there is nothing to wait for.
    return this.play ? 0.9 : PACE;
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const { time, play } = this;
    for (const [name, { figure, place }] of this.figures) {
      const { line, pose } = runnerAt(this.on, name, time, play);
      const { at, turn } = placeOf(line);
      place.position.set(...at);
      place.rotation.y = turn;
      figure.pose(pose);
    }
    const ball = openBall(this.on, time, play);
    rollTo(this.ball, ball);
    const shot = play?.shot ?? null;
    const since = shot ? time - shot.struck : -1;
    this.keeper.pose(keeperPose(since, since > 0 ? shot!.flight : null, this.clock));
    const inNet = shot?.flight.result === "goal" ? since - shot.flight.arrival : 0;
    this.goal.bulge(ball, inNet > 0 ? netGive(inNet) : 0);
    this.cheer(inNet);
    this.guide();
    return this.watch(ball);
  }

  private watch(ball: Vec): CameraShot {
    const { time, play } = this;
    const [px, , z] = spotOf(this.on.runners.player!.line, Math.min(time, play?.settled ?? time));
    // Upright on a phone it looks down from higher, which shows more grass and less sky.
    const upright = this.aspect < 1;
    const back = upright ? 8.5 : 9;
    const behind: CameraShot = {
      from: [px * 0.75, upright ? 7.2 : 4.4, z + back],
      at: [px * 0.62, upright ? 0 : 0.9, z - (upright ? 7 : 9)],
    };
    const moves = play?.pass?.leaves ?? play?.shot?.struck;
    if (moves === undefined) return behind;
    // After that, the picture goes with the ball.
    const go = smooth(time, moves, moves + 1.1);
    const [x, , far] = ball;
    const follow = Math.max(far, 1);
    return {
      from: mix(behind.from, [x * 0.45, upright ? 6 : 4, Math.max(follow + back + 1, 13)], go),
      at: mix(behind.at, [x * 0.6, 0.8, follow - 7], go),
    };
  }

  private guide(): void {
    const { aim, on } = this;
    const waiting = !this.play;
    const time = Math.max(0, this.time);
    const shoots = Object.values(on.acts).some(
      (act) => act.kind === "shoot" || (act.kind === "carry" && act.shoot),
    );
    this.target.visible = this.centre.visible = waiting && shoots;
    for (const risk of RISKS) {
      const { ring, fill } = this.marks[risk];
      const act = on.acts[risk];
      const spot = waiting ? targetOf(on, risk, time) : null;
      const off = act.kind === "pass" && isOffside(on, act.to, time + WIND_UP);
      ring.visible = fill.visible = spot !== null && !off;
      if (!spot) continue;
      ring.position.set(spot[0], 0.012, spot[2]);
      fill.position.set(spot[0], 0.01, spot[2]);
      const good = timing(on, risk, time, this.skill);
      fill.scale.setScalar(Math.max(0.01, this.open ? good : 0));
      Object.assign(fill.material, { opacity: good === 1 ? 0.95 : 0.35 });
    }
    if (!waiting) return;
    this.target.position.set(aim.x, aim.y, 0.14);
    this.target.scale.setScalar(spread(aim, shotFrom(on, time, this.skill.unsteady)));
    this.centre.position.set(aim.x, aim.y, 0.14);
  }
}
