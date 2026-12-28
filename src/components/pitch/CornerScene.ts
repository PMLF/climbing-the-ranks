import { type Fog, Group, Vector3 } from "three";
import {
  CORNER_CAST,
  comesBack,
  cornerBall,
  cornerChaser,
  cornerKeeper,
  cornerMan,
  cornerProspect,
  flagOf,
  isOurs,
  LAST_WORD,
  isFree,
  meetsCorner,
  takerAt,
  type Corner,
  type CornerMan,
  type CornerPlay,
  type CornerSkill,
  type Delivery,
} from "@/game/pitch/corner";
import { swingFor } from "@/game/pitch/steady";
import type { Flight } from "@/game/pitch/ball";
import { keeperPose } from "@/game/pitch/keeper";
import type { Chaser } from "@/game/pitch/rebound";
import { STRIKE_START, strikePose } from "@/game/pitch/strike";
import type { Spot } from "@/game/pitch/spot";
import { mix, smooth, type Vec } from "@/game/pitch/vec";
import type { Preview } from "./AimScene";
import { Figure } from "./Figure";
import { MateMark } from "./Guide";
import type { Cast } from "./looks";
import type { CameraShot } from "./framing";
import { ReboundScene, type FollowedEvents } from "./ReboundScene";
import { buildStand, netGive, rollTo } from "./scenery";

const WORDS: Readonly<Record<Delivery, string>> = {
  short: "Short",
  near: "Near post",
  far: "Far post",
  direct: "Straight at goal",
};

/** A corner, aimed from behind the flag and watched from the edge of the box. */
export class CornerScene extends ReboundScene<Spot, CornerPlay> {
  private readonly player: Figure;
  private readonly men: ReadonlyMap<CornerMan, { figure: Figure; place: Group }>;
  private readonly flag = new Group();
  private readonly marks: Record<"short" | "near" | "far", MateMark>;
  protected readonly from = STRIKE_START;
  protected override readonly lead = 1.6;
  protected override readonly across = [40, 48] as const;
  /** A bit past the far post. */
  protected override readonly reach = 42;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: FollowedEvents<Spot, CornerPlay>,
    private readonly skill: CornerSkill,
    private on: Corner,
    cast: Cast,
  ) {
    super(canvas, cast, 6);
    const { player, number, mate, forward } = cast;
    this.player = new Figure(player, number);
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
    this.scene.add(this.flag, opposite.group);
    this.serve(on);
    this.start();
  }

  /** Another one, for practice. */
  serve(on: Corner): void {
    this.on = on;
    const { at, turn } = takerAt(on);
    this.flag.position.set(...at);
    this.flag.rotation.y = turn;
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

  protected holds(): number | null {
    return this.done ? null : LAST_WORD;
  }

  protected ballFrom(): Vec {
    return flagOf(this.on);
  }

  protected goalOnly(): boolean {
    return false;
  }

  /** Seen from the side, the goal is part of the grass in front of it. */
  protected shootAt(): null {
    return null;
  }

  protected override sendTo(spot: Spot): Spot {
    return spot;
  }

  protected preview(spot: Spot): Preview {
    const { to, stray, risk } = cornerProspect(this.on, spot, this.skill);
    this.guide.ball(this.ballFrom(), [spot.x, 0, spot.z], stray, to === "short" ? 0 : 4.5);
    const swing = swingFor(this.skill.stray);
    return to === null ? { words: "Nobody there", swing } : { words: WORDS[to], risk, swing };
  }

  protected doneAt({ settled }: CornerPlay): number {
    return settled;
  }

  protected shotOf(play: CornerPlay): { flight: Flight; struck: number } | null {
    return comesBack(this.on, play);
  }

  protected chaser(who: Chaser): Figure | null {
    const man = this.done && cornerChaser(who, this.done);
    return man ? this.men.get(man)!.figure : this.player;
  }

  protected picture(): CameraShot {
    const { time, on, done: play } = this;
    this.player.pose(strikePose(time));
    for (const [who, { figure, place }] of this.men) {
      const { at, turn, pose } = cornerMan(who, time, on, play);
      place.position.set(...at);
      place.rotation.y = turn;
      figure.pose(pose);
      const to = who === "mate" ? "short" : who;
      if (to !== "short" && to !== "near" && to !== "far") continue;
      if (play || !this.aiming) {
        this.marks[to].hide();
        continue;
      }
      place.updateWorldMatrix(true, false);
      const seen = (spot: Vec) => place.localToWorld(new Vector3(...spot)).toArray();
      const [x, , z] = seen(pose.pelvis);
      this.marks[to].show(
        seen(pose.head),
        [x, 0, z],
        meetsCorner(on, to),
        isFree(on, to, this.skill),
      );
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
    const { time, on, done: play } = this;
    const { side } = on;
    const upright = this.aspect < 1;
    // Everybody who can be found, from the edge of the box on the far side.
    const box: CameraShot = upright
      ? { from: [-side * 15, 11, 26], at: [side * 4.5, 0, 5] }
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
      const stays = play?.to === "short" || play?.ending === "cleared";
      const go = stays ? 0 : this.replaying || this.still ? 1 : smooth(time, 0.2, 1.1);
      const shot = { from: mix(box.from, near.from, go), at: mix(box.at, near.at, go) };
      return this.following(shot, ball, time < (play?.settled ?? Infinity));
    }
    return flag;
  }
}
