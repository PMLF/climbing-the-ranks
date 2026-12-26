import { CircleGeometry, type Fog, Group, Mesh, RingGeometry } from "three";
import {
  highBallAt,
  keeperHands,
  rivalJump,
  settledIn,
  toOwn,
  toPitch,
  turnOf,
  type Aerial,
  type HighBall,
} from "@/game/pitch/aerial";
import type { Skeleton } from "@/game/pitch/body";
import {
  CROSS_TIME,
  crossedFrom,
  headerPose,
  LAST_JUMP,
  leapTiming,
  type Header,
} from "@/game/pitch/header";
import { keeperPose } from "@/game/pitch/keeper";
import { strikePose } from "@/game/pitch/strike";
import { add, mix, smooth, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import type { Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, buildStand, guideMaterial, netGive, rollTo } from "./scenery";
import { TimedScene, type TimedEvents } from "./TimedScene";

const PACE = 0.7;
const LEAD_IN = -2.5;
/** The forward comes from the other side of the ball. */
const BEYOND = 0.5;

/** A cross into the player's own box, watched from behind the goal. */
export class AerialScene extends TimedScene<number, Aerial> {
  private readonly player: Figure;
  private readonly forward: Figure;
  private readonly crosser: Figure;
  /** In goal, when the player is not the keeper. */
  private readonly keeper: Figure | null;
  private readonly ball = buildBall();
  private readonly goal = buildGoal();
  private readonly ring: Mesh;
  private readonly disc: Mesh;
  private readonly run = new Group();
  private readonly rival = new Group();
  private readonly wing = new Group();
  private clock = 0;
  protected readonly from = LEAD_IN;
  protected readonly lastCall = LAST_JUMP;
  protected override readonly lead = 1.35;
  protected override readonly across = [36, 46] as const;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<number, Aerial>,
    private on: HighBall,
    cast: Cast,
  ) {
    super(canvas, cast.fans, 7);
    // Seen from behind the goal, so there is a stand at the other end too.
    const opposite = buildStand(cast.fans);
    opposite.group.position.set(0, 0, 58);
    opposite.group.rotation.y = Math.PI;
    this.stands[0]!.group.visible = false;
    this.stands.push(opposite);
    const air = this.scene.fog as Fog;
    [air.near, air.far] = [62, 130];
    const keeps = on.duty !== "head";
    this.player = new Figure(keeps ? cast.goalie : cast.player, cast.number);
    this.forward = new Figure(cast.forward, 9);
    this.crosser = new Figure({ ...cast.forward, hair: cast.player.hair }, 7);
    this.keeper = keeps ? null : new Figure(cast.goalie, 1);
    this.run.add(this.player.group);
    this.rival.add(this.forward.group);
    this.rival.rotation.y = Math.PI;
    this.wing.add(this.crosser.group);
    this.ring = new Mesh(new RingGeometry(0.33, 0.38, 48), guideMaterial(true));
    this.disc = new Mesh(new CircleGeometry(0.33, 40), guideMaterial(true));
    this.scene.add(
      opposite.group,
      this.run,
      this.rival,
      this.wing,
      this.goal.group,
      this.ball,
      this.ring,
      this.disc,
    );
    if (this.keeper) this.scene.add(this.keeper.group);
    this.stand();
    this.reset();
    this.start();
  }

  /** Another one, for practice. */
  serve(on: HighBall): void {
    this.on = on;
    this.stand();
    this.reset();
  }

  private stand(): void {
    const { spot, side } = this.on;
    this.run.position.set(spot[0], 0, spot[2]);
    this.run.rotation.y = turnOf(this.on);
    this.rival.position.set(spot[0], 0, spot[2] + BEYOND);
    const from = crossedFrom({ spot, unsteady: 1 }, side);
    this.wing.position.set(from[0], 0, from[2]);
    this.wing.rotation.y = Math.atan2(spot[0] - from[0], spot[2] - from[2]);
    this.ring.position.set(...spot);
    this.disc.position.set(...spot);
  }

  protected inputAt(): number {
    return this.time;
  }

  protected settledAt(play: Aerial): number {
    return settledIn(play);
  }

  protected override pace(): number {
    return PACE;
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const { time, play, on } = this;
    const { spot, duty } = on;
    const met = play && play.result !== "lost";
    const jump: Header | null = play && {
      at: play.at,
      met: met ? "cleanly" : "missed",
      flight: null,
    };
    const incoming = toOwn(on, highBallAt(Math.min(time, 0), on, null, spot));
    const held = duty === "catch" && play?.result === "won";
    let pose: Skeleton = headerPose(
      time,
      jump,
      incoming,
      duty === "head" ? undefined : (now, chest) => keeperHands(now, chest, incoming, duty, held),
    );
    const [left, right] = pose.hands;
    const between = toPitch(on, add(mix(left, right, 0.5), [0, 0.04, 0.1]));
    const ball = highBallAt(time, on, play, between);
    if (!held) pose = duty === "head" ? headerPose(time, jump, toOwn(on, ball)) : pose;
    this.player.pose(pose);
    rollTo(this.ball, ball);
    const seen: Vec = [spot[0] - ball[0], ball[1], spot[2] + BEYOND - ball[2]];
    this.forward.pose(headerPose(time, play && rivalJump(play), seen));
    this.crosser.pose(strikePose(time + CROSS_TIME));
    const flight = play?.against ?? null;
    this.keeper?.pose(keeperPose(time, null, this.clock));
    const since = flight ? time - flight.arrival : 0;
    this.goal.bulge(ball, flight?.result === "goal" && since > 0 ? netGive(since) : 0);
    this.cheer(play?.result === "won" ? time : 0);

    this.ring.visible = this.disc.visible = this.open && time > -CROSS_TIME;
    const good = leapTiming(time, on.window);
    this.disc.scale.setScalar(Math.max(0.01, good));
    Object.assign(this.disc.material, { opacity: good === 1 ? 0.95 : 0.4 });

    if (this.replaying) {
      const back = this.aspect < 1 ? 9 : 7;
      return {
        from: [spot[0] - on.side * back, 1.8, spot[2] + back * 0.5],
        at: [spot[0], 1.6, spot[2]],
      };
    }
    // First the cross being hit, then where it is going.
    const turned = this.still ? 1 : smooth(time, -CROSS_TIME - 0.25, -CROSS_TIME + 0.55);
    return {
      // Over the bar, so that it is never in the way.
      from: [spot[0] * 0.5, 4.8, -3.9],
      at: mix([on.side * 15, 1, 4], [spot[0], 1.5, spot[2]], turned),
    };
  }
}
