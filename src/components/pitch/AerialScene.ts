import type { Timing } from "@/game/pitch/steady";
import { slowed } from "@/game/pitch/slowed";
import { type Fog, Group } from "three";
import {
  LAST_JUMP,
  highBallAt,
  keeperHands,
  rivalJump,
  settledIn,
  toOwn,
  toPitch,
  turnOf,
  type Aerial,
  type HighBall,
  jumpTiming,
} from "@/game/pitch/aerial";
import type { Skeleton } from "@/game/pitch/body";
import { CROSS_TIME, crossedFrom, headerPose, leapTiming, type Header } from "@/game/pitch/header";
import { keeperPose } from "@/game/pitch/keeper";
import { strikePose } from "@/game/pitch/strike";
import { add, mix, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import { MomentMark } from "./Guide";
import type { Cast } from "./looks";
import { framed, standing, type CameraShot } from "./framing";
import { GOAL } from "@/game/pitch/ball";
import { buildBall, buildGoal, buildStand, netGive, rollTo } from "./scenery";
import { TimedScene, type TimedEvents } from "./TimedScene";

const LEAD_IN = -2.1;
/** The forward comes from the other side of the ball. */
const BEYOND = 0.5;
/** The picture looks along the cross, and a little towards the goal. */
const TURNED = 1.35;

/** A cross into the player's own box, watched from behind the goal. */
export class AerialScene extends TimedScene<number, Aerial> {
  private readonly player: Figure;
  private readonly forward: Figure;
  private readonly crosser: Figure;
  /** In goal, when the player is not the keeper. */
  private readonly keeper: Figure | null;
  protected readonly ball = buildBall();
  private readonly goal = buildGoal();
  private readonly mark = new MomentMark(this.scene, 0.4, this.camera);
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
    this.scene.add(opposite.group, this.run, this.rival, this.wing, this.goal.group, this.ball);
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
    this.standOn(side);
    this.run.rotation.y = turnOf(this.on);
    this.rival.position.set(spot[0], 0, spot[2] + BEYOND);
    const from = crossedFrom({ spot, unsteady: 1 }, side);
    this.wing.position.set(from[0], 0, from[2]);
    this.wing.rotation.y = Math.atan2(spot[0] - from[0], spot[2] - from[2]);
  }

  protected inputAt(): number {
    return this.time;
  }

  protected timingOf(time: number): Timing | null {
    return jumpTiming(time, this.on);
  }

  protected override get byHand(): boolean {
    return this.on.duty !== "head" && this.play !== null && this.play.result !== "lost";
  }

  protected settledAt(play: Aerial): number {
    return settledIn(play);
  }

  protected override pace(): number {
    return this.play ? 0.9 : slowed(leapTiming(this.time, this.on.window));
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
    this.cheer(play?.result === "won" ? time : 0, false);

    if (this.open && time > -CROSS_TIME) this.mark.show(spot, leapTiming(time, on.window));
    else this.mark.hide();

    if (this.replaying) {
      const back = this.aspect < 1 ? 9 : 7;
      return {
        from: [spot[0] - on.side * back, 1.8, spot[2] + back * 0.5],
        at: [spot[0], 1.6, spot[2]],
      };
    }
    // From the other side, along the way the ball comes, so that it is seen from the boot on,
    // with the goal it is all about at the edge of the picture.
    // The player is in it as well, on the way there, and it comes closer as the ball does.
    const { side } = on;
    const before = Math.min(time, 0);
    const runs = toPitch(on, headerPose(before, jump, incoming).pelvis);
    const coming = highBallAt(before, on, null, spot);
    const shot = framed(
      [
        ...standing(spot[0], spot[2]),
        ...standing(runs[0], runs[2]),
        coming,
        [spot[0], 3.4, spot[2] + 1],
        [side * GOAL.halfWidth, GOAL.height, 0],
      ],
      { turn: side * TURNED, down: 0.2 },
      this.lens,
    );
    return this.following(shot, ball, time < (play ? settledIn(play) : Infinity));
  }
}
