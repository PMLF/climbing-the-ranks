import { Group } from "three";
import { describeAim, riskOf, type Aim } from "@/game/pitch/aim";
import type { Header } from "@/game/pitch/header";
import type { Way } from "@/game/pitch/meeting";
import { keeperPose } from "@/game/pitch/keeper";
import type { Flight } from "@/game/pitch/ball";
import type { Chaser } from "@/game/pitch/rebound";
import { swingFor } from "@/game/pitch/steady";
import { strikePose } from "@/game/pitch/strike";
import { clamp, mix, smooth, type Vec } from "@/game/pitch/vec";
import type { Preview } from "./AimScene";
import { ReboundScene, type FollowedEvents } from "./ReboundScene";
import { Figure } from "./Figure";
import type { Cast } from "./looks";
import { hipsOf } from "@/game/pitch/posed";
import { framed, standing, type CameraShot } from "./framing";
import { GOAL_CORNERS, netGive, rollTo } from "./scenery";

/** The first look is at whoever crosses it. */
const LEAD_IN = -2.5;
/** The picture is turned a little towards the wing, which has the ball and the goal closer. */
const TURNED = 0.05;

/** Sending a cross at goal first time, watched from behind the player. */
export class MeetingScene extends ReboundScene<Aim, Header> {
  private readonly player: Figure;
  private readonly crosser: Figure;
  private readonly run = new Group();
  private readonly wing = new Group();
  protected readonly from = LEAD_IN;
  protected override readonly lead = 1.35;
  protected override readonly across = [40, 46] as const;
  protected override readonly tall = [24, 60] as const;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: FollowedEvents<Aim, Header>,
    private way: Way,
    cast: Cast,
  ) {
    super(canvas, cast, 7);
    this.player = new Figure(cast.player, cast.number);
    this.crosser = new Figure(cast.mate, cast.number === 7 ? 11 : 7);
    this.run.add(this.player.group);
    this.wing.add(this.crosser.group);
    this.scene.add(this.run, this.wing);
    this.stand();
    this.begin();
    this.start();
  }

  /** Another cross, for practice. */
  serve(way: Way): void {
    this.way = way;
    this.stand();
    this.begin();
  }

  private stand(): void {
    const { chance, place, servedFrom: from } = this.way;
    const { spot } = chance;
    this.run.position.set(...place.at);
    this.run.rotation.y = place.turn;
    this.wing.position.set(from[0], 0, from[2]);
    this.wing.rotation.y = Math.atan2(spot[0] - from[0], spot[2] - from[2]);
  }

  protected holds(): number | null {
    return this.done ? null : this.way.holds;
  }

  protected ballFrom(): Vec {
    return this.way.chance.spot;
  }

  protected goalOnly(): boolean {
    return true;
  }

  protected shootAt(aim: Aim): Aim {
    return aim;
  }

  protected preview(aim: Aim): Preview {
    const { chance } = this.way;
    this.guide.shot(aim, chance);
    return { words: describeAim(aim), risk: riskOf(aim, chance), swing: swingFor(chance.unsteady) };
  }

  protected doneAt({ flight }: Header): number {
    return flight?.arrival ?? 0.3;
  }

  protected shotOf({ flight }: Header): { flight: Flight; struck: number } | null {
    return flight && { flight, struck: 0 };
  }

  protected chaser(who: Chaser): Figure {
    return who === "player" ? this.player : this.stranger(who);
  }

  protected picture(): CameraShot {
    const { time, done: play, way } = this;
    const { spot } = way.chance;
    const flight = play?.flight ?? null;
    const ball = flight && time > 0 ? flight.positionAt(time) : way.ballAt(time);
    rollTo(this.ball, ball);
    this.wait(way.chance.others, ball);
    this.showMeeting();
    const pose = way.pose(time, play, ball);
    this.player.pose(pose);
    this.crosser.pose(strikePose(time + way.travels));
    this.keeper.pose(keeperPose(time, flight, this.clock));
    const since = flight ? time - flight.arrival : 0;
    const scored = flight?.result === "goal" && since > 0;
    this.goal.bulge(ball, scored ? netGive(since) : 0);
    this.cheer(scored ? since : 0);

    if (this.replaying) {
      // From the far side, with the player, the ball and the goal in one picture.
      const back = clamp(7 / this.aspect, 7, 9);
      return {
        from: [spot[0] - way.side * back, 1.7, spot[2] + back * 0.42],
        at: [spot[0] - way.side * 0.2, spot[1] < 1 ? 1 : 1.5, spot[2] - 0.6],
      };
    }
    // First the cross being hit, then back to see it come with the goal to aim at, and closer
    // again as it is met.
    const [x, , z] = hipsOf(way.place, way.pose(way.holds, null, way.ballAt(way.holds)));
    const held = framed(
      [way.ballAt(way.holds), ...GOAL_CORNERS, ...standing(x, z), ...standing(spot[0], spot[2])],
      { turn: way.side * TURNED, down: 0.17 },
      this.lens,
    );
    if (this.still) return held;
    const close: CameraShot = {
      from: [
        spot[0] * 0.5 - way.side * 1.1,
        2.9,
        Math.max(way.out(time, pose), spot[2] - 0.5) + 8.6,
      ],
      at: [spot[0] * 0.25, 1.2, 0],
    };
    const wide = this.aspect < 1 ? 17 : 8;
    const wing: Vec = [spot[0] + way.side * wide, 1.2, spot[2] - 2];
    const turned = smooth(time, -way.travels - 0.25, way.holds);
    const nearer = smooth(time, way.holds, 0.15);
    const shot = {
      from: mix(held.from, close.from, nearer),
      at: mix(mix(wing, held.at, turned), close.at, nearer),
    };
    return this.following(shot, ball, time < (flight?.arrival ?? Infinity));
  }
}
