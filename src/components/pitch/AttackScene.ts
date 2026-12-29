import { Group } from "three";
import { describeAim, riskOf, type Aim } from "@/game/pitch/aim";
import {
  drift,
  facingUp,
  inRange,
  isOffside,
  leanAt,
  meets,
  nearestTo,
  openBall,
  prospect,
  runnerAt,
  shotAfter,
  shotFrom,
  shotOffGrass,
  type Attack,
  type Decision,
  type OpenPlay,
  type Prospect,
  type Skill,
} from "@/game/pitch/open";
import type { Chaser, Followed } from "@/game/pitch/rebound";
import { ASIDE_OF } from "@/game/pitch/generate";
import { keeperPose } from "@/game/pitch/keeper";
import { WIND_UP } from "@/game/pitch/kick";
import { placeOf, spotOf, toWorld } from "@/game/pitch/runners";
import { swingFor } from "@/game/pitch/steady";
import type { Spot } from "@/game/pitch/spot";
import { mix, smooth, type Vec } from "@/game/pitch/vec";
import type { Preview } from "./AimScene";
import { ReboundScene, type FollowedEvents } from "./ReboundScene";
import { Figure } from "./Figure";
import { MateMark } from "./Guide";
import type { Cast } from "./looks";
import type { CameraShot } from "./framing";
import { netGive, rollTo } from "./scenery";

const LEAD_IN = -0.9;
const WORDS: Readonly<Record<Exclude<Prospect["what"], "shot">, string>> = {
  carry: "Take him on",
  pass: "Pass",
  long: "High pass",
  nobody: "Nobody there",
  offside: "He is offside",
};

/** Open play with the ball at the player's feet, watched from behind. */
export class AttackScene extends ReboundScene<Decision, Attack> {
  private figures = new Map<string, { figure: Figure; place: Group }>();
  private mates = new Map<string, MateMark>();
  /** How the player went past the defender, while there is a shot left to aim. */
  private started: Decision | null = null;
  /** Which way the defender in front of the player leans, from -1 to 1. */
  private leans = 0;
  protected readonly from = LEAD_IN;
  protected override readonly across = [50, 50] as const;
  protected override readonly tall = [28, 60] as const;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: FollowedEvents<Decision, Attack>,
    private readonly skill: Skill,
    private on: OpenPlay,
    private readonly cast: Cast,
  ) {
    super(canvas, cast, 16);
    this.serve(on);
    this.start();
  }

  /** Another one, for practice. */
  serve(on: OpenPlay): void {
    this.on = on;
    for (const { figure, place } of this.figures.values()) {
      this.scene.remove(place);
      figure.dispose();
    }
    for (const mark of this.mates.values()) mark.hide();
    this.mates = new Map(
      Object.entries(on.runners)
        .filter(([name, { ours }]) => ours && name !== "player")
        .map(([name]) => [name, new MateMark(this.scene)]),
    );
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
    this.begin();
  }

  override reset(): void {
    super.reset();
    this.started = null;
  }

  protected holds(): number | null {
    return this.done ? this.done.onward : this.on.holds;
  }

  protected ballFrom(): Vec {
    return this.ball.position.toArray();
  }

  /** Past the defender there is only the shot left. */
  protected goalOnly(): boolean {
    return this.done !== null;
  }

  protected shootAt(aim: Aim): Decision | null {
    if (this.started) return { ...this.started, then: aim };
    return inRange(this.on) ? { target: { goal: aim } } : null;
  }

  protected override sendTo(grass: Spot): Decision {
    return { target: { grass } };
  }

  protected preview({ target, then }: Decision): Preview {
    const { on, skill } = this;
    const carry = this.done?.carry;
    const low = !then && "grass" in target ? shotOffGrass(on, target.grass, skill) : null;
    const aim = then ?? ("goal" in target ? target.goal : low?.aim);
    if (aim) {
      const chance = low?.chance ?? (carry ? shotAfter(on, carry, skill) : shotFrom(on, skill));
      this.guide.shot(aim, chance);
      return {
        words: `Shot · ${describeAim(aim)}`,
        risk: riskOf(aim, chance),
        swing: swingFor(chance.unsteady),
      };
    }
    const { grass } = target as Extract<typeof target, { grass: unknown }>;
    const { what, risk, swing = swingFor(1.6 * skill.stray) } = prospect(on, target, skill);
    const from = this.ballFrom();
    const far = Math.hypot(grass.x - from[0], grass.z - from[2]);
    const [stray, rise] = what === "carry" ? [0.6, 0] : [drift(on, grass, skill), 0];
    this.guide.ball(from, [grass.x, 0, grass.z], stray, what === "long" ? 0.8 + 0.13 * far : rise);
    return what === "nobody" || what === "offside"
      ? { words: WORDS[what], swing }
      : { words: WORDS[what as "pass"], risk, swing };
  }

  override release(): boolean {
    const made = super.release();
    // Past him, and the shot is still to come.
    if (made && this.holds() !== null) this.started = this.released!.first;
    return made;
  }

  protected doneAt({ settled }: Attack): number {
    return settled;
  }

  /** From just before the ball is played. */
  protected override replayFrom({ play: { kick, carry, settled } }: Followed<Attack>): number {
    return (carry?.from ?? kick?.time ?? settled) - 0.6;
  }

  protected shotOf({ shot }: Attack): Attack["shot"] {
    return shot;
  }

  protected chaser(who: Chaser): Figure | null {
    const name = who === "player" ? who : nearestTo(this.on, this.done!, who === "mate");
    return name === null ? null : this.figures.get(name)!.figure;
  }

  protected picture(): CameraShot {
    const { time, done: play } = this;
    if (this.aiming && !play) this.leans = leanAt(this.swung) * smooth(this.swung, 0, 0.4);
    for (const [name, { figure, place }] of this.figures) {
      const { line, pose } = runnerAt(this.on, name, time, play);
      const { at, turn } = placeOf(line);
      place.position.set(...at);
      place.rotation.y = turn;
      figure.pose(name === "closer" ? facingUp(this.on, time, this.leans, pose) : pose);
      const mark = this.mates.get(name);
      if (!mark) continue;
      // Whoever is offside cannot be found, and is not pointed out.
      const off = isOffside(this.on, name, this.on.holds + WIND_UP);
      if (!this.aiming || play || off) mark.hide();
      else mark.show(toWorld(line, pose.head), spotOf(line, time), meets(this.on, name));
    }
    const ball = openBall(this.on, time, play);
    rollTo(this.ball, ball);
    const shot = play?.shot ?? null;
    const since = shot ? time - shot.struck : -1;
    this.keeper.pose(keeperPose(since, since > 0 ? shot!.flight : null, this.clock));
    const inNet = shot?.flight.result === "goal" ? since - shot.flight.arrival : 0;
    this.goal.bulge(ball, inNet > 0 ? netGive(inNet) : 0);
    this.cheer(inNet);
    return this.watch(ball);
  }

  private watch(ball: Vec): CameraShot {
    const { time, done: play } = this;
    const [px, , z] = spotOf(this.on.runners.player!.line, Math.min(time, play?.settled ?? time));
    // Upright on a phone it looks down from higher, which shows more grass and less sky.
    const upright = this.aspect < 1;
    const back = upright ? 10 : 9.5;
    const behind: CameraShot = {
      from: [px * ASIDE_OF, upright ? 7.2 : 4.4, z + back],
      at: [px * 0.78, upright ? 0 : 0.9, z - (upright ? 7 : 9)],
    };
    const moves = play?.pass?.leaves ?? play?.shot?.struck;
    if (moves === undefined) return behind;
    // After that, the picture goes with the ball.
    const go = smooth(time, moves, moves + 1.1);
    const [x, , far] = ball;
    const follow = Math.max(far, 1);
    const shot = {
      from: mix(behind.from, [x * 0.45, upright ? 6 : 4, Math.max(follow + back + 1, 13)], go),
      at: mix(behind.at, [x * 0.6, 0.8, follow - 7], go),
    };
    return this.following(shot, ball, time < play!.settled);
  }
}
