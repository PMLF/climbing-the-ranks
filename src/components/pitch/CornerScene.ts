import { CircleGeometry, type Fog, Group, Mesh, RingGeometry, Vector3 } from "three";
import {
  CORNER_CAST,
  cornerBall,
  cornerKeeper,
  cornerMan,
  DELIVERIES,
  flagOf,
  isOurs,
  LAST_WORD,
  roomOf,
  type Corner,
  type CornerMan,
  type CornerPlay,
  type CornerSkill,
  type Delivery,
} from "@/game/pitch/corner";
import { keeperPose } from "@/game/pitch/keeper";
import { STRIKE_START, strikePose } from "@/game/pitch/strike";
import { clamp, mix, smooth, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import type { Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, buildStand, guideMaterial, netGive, rollTo } from "./scenery";
import { TimedScene, type Pointed, type TimedEvents } from "./TimedScene";

/** Slowed down in the run-up, to have time to look at everybody. */
const LOOKING = 0.62;
const PACE = 0.85;
/** How near a tap has to be to something, as a part of half the height of the picture. */
const NEAR = 0.32;
const RUNNERS = ["short", "near", "far"] as const;

/** A corner, watched from the edge of the box. */
export class CornerScene extends TimedScene<Delivery, CornerPlay> {
  private readonly player: Figure;
  private readonly keeper: Figure;
  private readonly men: ReadonlyMap<CornerMan, { figure: Figure; place: Group }>;
  private readonly flag = new Group();
  private readonly ball = buildBall();
  private readonly goal = buildGoal();
  private readonly marks: Record<(typeof RUNNERS)[number], { ring: Mesh; fill: Mesh }>;
  /** Where they are, in their own coordinates, for the circles to follow. */
  private readonly hips: Record<(typeof RUNNERS)[number], Vec> = {
    short: [0, 0, 0],
    near: [0, 0, 0],
    far: [0, 0, 0],
  };
  private clock = 0;
  protected readonly from = STRIKE_START;
  protected readonly lastCall = LAST_WORD;
  protected override readonly lead = 1.6;
  protected override readonly across = [40, 48] as const;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<Delivery, CornerPlay>,
    private readonly skill: CornerSkill,
    private on: Corner,
    cast: Cast,
  ) {
    super(canvas, cast.fans, 6);
    const { player, number, mate, forward } = cast;
    this.player = new Figure(player, number);
    this.keeper = new Figure(cast.keeper);
    const ours = [9, 4, 11, 5].filter((other) => other !== number);
    const theirs = [5, 6, 2, 3];
    this.men = new Map(
      CORNER_CAST.map((who, i) => {
        const odd = i % 2 === 1;
        const figure = isOurs(who)
          ? new Figure(odd ? mate : { ...mate, skin: player.skin }, ours.shift())
          : new Figure(odd ? forward : { ...forward, hair: player.hair }, theirs.shift());
        const place = new Group();
        place.add(figure.group);
        this.scene.add(place);
        return [who, { figure, place }];
      }),
    );
    const mark = () => {
      const ring = new Mesh(new RingGeometry(0.85, 0.97, 48), guideMaterial(false));
      const fill = new Mesh(new CircleGeometry(0.85, 40), guideMaterial(false));
      for (const flat of [ring, fill]) flat.rotation.x = -Math.PI / 2;
      this.scene.add(ring, fill);
      return { ring, fill };
    };
    this.marks = { short: mark(), near: mark(), far: mark() };
    this.flag.add(this.player.group);
    // The camera looks across the pitch, and there has to be something over there.
    const opposite = buildStand(cast.fans);
    this.stands.push(opposite);
    const air = this.scene.fog as Fog;
    [air.near, air.far] = [50, 120];
    this.scene.add(this.flag, this.keeper.group, this.goal.group, this.ball, opposite.group);
    this.serve(on);
    this.start();
  }

  /** Another one, for practice. */
  serve(on: Corner): void {
    this.on = on;
    const at = flagOf(on);
    this.flag.position.set(at[0], 0, at[2]);
    // Towards the middle of the box.
    this.flag.rotation.y = Math.atan2(-at[0], 6 - at[2]);
    // Behind the run-up, and on the far side.
    for (const [i, side] of [
      [1, on.side],
      [2, -on.side],
    ] as const) {
      const { group } = this.stands[i]!;
      group.position.set(36 * side, 0, 36);
      group.rotation.y = (-Math.PI / 2) * side;
    }
    this.reset();
  }

  protected inputAt(point: Pointed | null, named?: string): Delivery | null {
    if (!point) return DELIVERIES.find((to) => to === named) ?? null;
    let near = { to: null as Delivery | null, off: NEAR };
    for (const to of RUNNERS) {
      const { x, z } = this.marks[to].ring.position;
      for (const y of [0, 1.2]) {
        const seen = new Vector3(x, y, z).project(this.camera);
        const off = Math.hypot((seen.x - point.x) * this.aspect, seen.y - point.y);
        if (off < near.off) near = { to, off };
      }
    }
    if (near.to) return near.to;
    const goal = this.onGoalLine(point);
    return goal && Math.abs(goal.x) < 4.2 && goal.y > -0.2 && goal.y < 3 ? "direct" : null;
  }

  protected settledAt({ settled }: CornerPlay): number {
    return settled;
  }

  protected override pace(): number {
    return this.time < 0 ? LOOKING : PACE;
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const { time, play, on } = this;
    this.player.pose(strikePose(time));
    for (const [who, { figure, place }] of this.men) {
      const { at, turn, pose } = cornerMan(who, time, on, play);
      place.position.set(...at);
      place.rotation.y = turn;
      figure.pose(pose);
      if (who === "mate") this.hips.short = pose.pelvis;
      else if (who === "near" || who === "far") this.hips[who] = pose.pelvis;
    }
    const ball = cornerBall(time, on, play);
    rollTo(this.ball, ball);
    const saves = cornerKeeper(on, play);
    const own = saves ? time - saves.from : -1;
    this.keeper.pose(keeperPose(own, own > 0 ? saves!.save : null, this.clock));
    const scored = play?.ending === "goal" || play?.ending === "assist";
    const since = scored ? time - play.settled + (play.to === "direct" ? 0.3 : 0) : 0;
    this.goal.bulge(ball, since > 0 ? netGive(since) * (play?.to === "direct" ? 0.3 : 1) : 0);
    this.cheer(since);
    this.guide();
    return this.watch(ball);
  }

  private guide(): void {
    const { time, on, skill } = this;
    for (const to of RUNNERS) {
      const { ring, fill } = this.marks[to];
      ring.visible = fill.visible = !this.play;
      const who = to === "short" ? "mate" : to;
      const { place } = this.men.get(who)!;
      const at = place.localToWorld(new Vector3(...this.hips[to]));
      ring.position.set(at.x, 0.012, at.z);
      fill.position.set(at.x, 0.01, at.z);
      const good = clamp(roomOf(on, to, time) / skill.room, 0, 1);
      fill.scale.setScalar(this.open ? Math.max(0.01, good === 1 ? 1 : good * 0.85) : 0.01);
      Object.assign(fill.material, { opacity: good === 1 ? 0.95 : 0.35 });
    }
  }

  private watch(ball: Vec): CameraShot {
    const { time, play, on } = this;
    const { side } = on;
    const upright = this.aspect < 1;
    // Everybody who can be found, from the edge of the box on the far side.
    const box: CameraShot = upright
      ? { from: [-side * 15, 10, 24], at: [side * 7, 0, 5] }
      : { from: [-side * 6, 16, 39], at: [side * 6, 0, 10] };
    if (this.replaying || (play && time > 0)) {
      const near: CameraShot = { from: [-side * 7, 4, 18], at: [ball[0] * 0.4, 1.2, 3] };
      if (play?.to === "short" || play?.ending === "cleared") return box;
      const go = this.replaying || this.still ? 1 : smooth(time, 0.2, 1.1);
      return { from: mix(box.from, near.from, go), at: mix(box.at, near.at, go) };
    }
    return box;
  }
}
