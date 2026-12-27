import { type Fog, Group, Vector3 } from "three";
import {
  CORNER_CAST,
  cornerBall,
  cornerKeeper,
  cornerMan,
  cornerProspect,
  flagOf,
  isOurs,
  LAST_WORD,
  meetsCorner,
  type Corner,
  type CornerMan,
  type CornerPlay,
  type CornerSkill,
  type Delivery,
} from "@/game/pitch/corner";
import { keeperPose } from "@/game/pitch/keeper";
import { STRIKE_START, strikePose } from "@/game/pitch/strike";
import type { Spot } from "@/game/pitch/spot";
import { mix, smooth, type Vec } from "@/game/pitch/vec";
import { AimScene, type AimEvents, type Preview } from "./AimScene";
import { Figure } from "./Figure";
import { MateMark } from "./Guide";
import type { Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, buildStand, netGive, rollTo } from "./scenery";

const WORDS: Readonly<Record<Delivery, string>> = {
  short: "Short",
  near: "Near post",
  far: "Far post",
  direct: "Straight at goal",
};

/** A corner, aimed from behind the flag and watched from the edge of the box. */
export class CornerScene extends AimScene<Spot, CornerPlay> {
  private readonly player: Figure;
  private readonly keeper: Figure;
  private readonly men: ReadonlyMap<CornerMan, { figure: Figure; place: Group }>;
  private readonly flag = new Group();
  private readonly ball = buildBall();
  private readonly goal = buildGoal();
  private readonly marks: Record<"short" | "near" | "far", MateMark>;
  private clock = 0;
  protected readonly from = STRIKE_START;
  protected override readonly lead = 1.6;
  protected override readonly across = [40, 48] as const;
  /** A bit past the far post. */
  protected override readonly reach = 42;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: AimEvents<Spot, CornerPlay>,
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
    const mark = () => new MateMark(this.scene);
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
    this.begin();
  }

  protected stopsAt(): number | null {
    return this.play ? null : LAST_WORD;
  }

  protected origin(): Vec {
    return flagOf(this.on);
  }

  protected atGoal(): boolean {
    return false;
  }

  /** Seen from the side, the goal is part of the grass in front of it. */
  protected toGoal(): null {
    return null;
  }

  protected override toGrass(x: number, z: number): Spot {
    return { x, z };
  }

  protected show(spot: Spot): Preview {
    const { to, stray, risk } = cornerProspect(this.on, spot, this.skill);
    this.guide.ball(this.origin(), [spot.x, 0, spot.z], stray, to === "short" ? 0 : 4.5);
    return to === null ? { words: "Nobody there" } : { words: WORDS[to], risk };
  }

  protected settledAt({ settled }: CornerPlay): number {
    return settled;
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
      const to = who === "mate" ? "short" : who;
      if (to !== "short" && to !== "near" && to !== "far") continue;
      if (!this.aiming) {
        this.marks[to].hide();
        continue;
      }
      place.updateWorldMatrix(true, false);
      const seen = (spot: Vec) => place.localToWorld(new Vector3(...spot)).toArray();
      const [x, , z] = seen(pose.pelvis);
      this.marks[to].show(seen(pose.head), [x, 0, z], meetsCorner(on, to));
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
    return this.watch(ball);
  }

  private watch(ball: Vec): CameraShot {
    const { time, play, on } = this;
    const { side } = on;
    const upright = this.aspect < 1;
    // Everybody who can be found, from the edge of the box on the far side.
    const box: CameraShot = upright
      ? { from: [-side * 15, 10, 24], at: [side * 7, 0, 5] }
      : { from: [-side * 6, 16, 39], at: [side * 6, 0, 10] };
    // High up behind whoever takes it, to see who is coming and where the space is. The ball is
    // far enough from the bottom of the picture for a finger to pull it back.
    const flag: CameraShot = upright
      ? { from: [side * 52, 16, -1], at: [side * 24, 0, 5] }
      : { from: [side * 58, 15, -3], at: [side * 22, 0, 6] };
    const away = this.replaying || (play !== null && time > 0);
    // While it is aimed, the picture is taken from up in this stand.
    this.stands[1]!.group.visible = away;
    if (away) {
      const near: CameraShot = { from: [-side * 7, 4, 18], at: [ball[0] * 0.4, 1.2, 3] };
      if (play?.to === "short" || play?.ending === "cleared") return box;
      const go = this.replaying || this.still ? 1 : smooth(time, 0.2, 1.1);
      return { from: mix(box.from, near.from, go), at: mix(box.at, near.at, go) };
    }
    return flag;
  }
}
