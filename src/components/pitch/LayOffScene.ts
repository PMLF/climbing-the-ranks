import { Group, Vector3 } from "three";
import type { Placed } from "@/game/pitch/corner";
import { keeperPose } from "@/game/pitch/keeper";
import {
  getsThere,
  layingOff,
  layOffBall,
  layOffMan,
  settledLayOff,
  type LaidOff,
  type LayOff,
} from "@/game/pitch/layoff";
import type { Flight } from "@/game/pitch/ball";
import type { Chaser } from "@/game/pitch/rebound";
import { strikePose } from "@/game/pitch/strike";
import { mix, smooth, type Vec } from "@/game/pitch/vec";
import { riskFor } from "@/game/pitch/open";
import { swingFor } from "@/game/pitch/steady";
import type { Spot } from "@/game/pitch/spot";
import type { Preview } from "./AimScene";
import { ReboundScene, type FollowedEvents } from "./ReboundScene";
import { Figure } from "./Figure";
import { MateMark } from "./Guide";
import type { Cast } from "./looks";
import { framed, standing, type CameraShot } from "./framing";
import { netGive, rollTo } from "./scenery";

/** The first look is at whoever plays it in. */
const LEAD_IN = -2.5;

const MEN = ["player", "mate", "marker", "crosser", "holder"] as const;
type Man = (typeof MEN)[number];

/** Where somebody is on the grass. */
function spotOn({ at, turn, pose }: Placed): Spot {
  const [x, , z] = pose.pelvis;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  return { x: at[0] + x * cos + z * sin, z: at[2] - x * sin + z * cos };
}

/** Sending a cross on to a team-mate, watched from behind the two of them. */
export class LayOffScene extends ReboundScene<Spot, LaidOff> {
  private readonly people: Record<Man, Figure>;
  private readonly places = {
    player: new Group(),
    mate: new Group(),
    marker: new Group(),
    crosser: new Group(),
    holder: new Group(),
  };
  private readonly mark = new MateMark(this.scene);
  protected override readonly across = [52, 50] as const;
  protected override readonly tall = [28, 70] as const;
  protected readonly from = LEAD_IN;
  protected override readonly lead = 1.9;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: FollowedEvents<Spot, LaidOff>,
    private on: LayOff,
    cast: Cast,
  ) {
    super(canvas, cast, 7);
    const others = [9, 7, 11].filter((number) => number !== cast.number);
    this.people = {
      player: new Figure(cast.player, cast.number),
      mate: new Figure({ ...cast.mate, skin: cast.player.skin }, others[0]),
      crosser: new Figure(cast.mate, others[1]),
      marker: new Figure(cast.forward, 5),
      holder: new Figure({ ...cast.forward, skin: cast.mate.skin }, 4),
    };
    for (const who of MEN) {
      this.places[who].add(this.people[who].group);
      this.scene.add(this.places[who]);
    }
    this.serve(on);
    this.start();
  }

  /** Another one, for practice. */
  serve(on: LayOff): void {
    this.on = on;
    this.places.holder.visible = on.holder !== null;
    const { chance, servedFrom: from } = on.way;
    const { spot } = chance;
    this.places.crosser.position.set(from[0], 0, from[2]);
    this.places.crosser.rotation.y = Math.atan2(spot[0] - from[0], spot[2] - from[2]);
    this.begin();
  }

  protected holds(): number | null {
    return this.done ? null : this.on.way.holds;
  }

  protected ballFrom(): Vec {
    return this.on.way.chance.spot;
  }

  protected goalOnly(): boolean {
    return false;
  }

  /** The angle is not there: this one is for somebody else. */
  protected shootAt(): null {
    return null;
  }

  protected override sendTo(spot: Spot): Spot {
    return spot;
  }

  protected preview(spot: Spot): Preview {
    const { on } = this;
    const from = this.ballFrom();
    this.guide.ball(from, [spot.x, 0, spot.z], on.stray, on.by === "head" ? 0.4 : 0);
    const works = getsThere(on, spot);
    const swing = swingFor(1.3 * on.stray);
    return works < 0.1
      ? { words: "Nobody there", swing }
      : { words: "To him", risk: riskFor(works), swing };
  }

  protected doneAt(play: LaidOff): number {
    return settledLayOff(play);
  }

  protected shotOf({ flight, arrives }: LaidOff): { flight: Flight; struck: number } | null {
    return flight && { flight, struck: arrives };
  }

  protected chaser(who: Chaser): Figure {
    return this.people[who];
  }

  private put(who: Exclude<Man, "crosser">, { at, turn, pose }: Placed): void {
    this.places[who].position.set(...at);
    this.places[who].rotation.y = turn;
    this.people[who].pose(pose);
  }

  protected picture(): CameraShot {
    const { time, done: play, on } = this;
    this.put("player", layingOff(time, on, play));
    const mate = layOffMan("mate", time, on, play);
    this.put("mate", mate);
    if (this.aiming) {
      const { group } = this.people.mate;
      group.updateWorldMatrix(true, false);
      const seen = (at: Vec) => group.localToWorld(new Vector3(...at)).toArray();
      const [x, , z] = seen(mate.pose.pelvis);
      this.mark.show(seen(mate.pose.head), [x, 0, z], { x: on.at[0], z: on.at[2] });
    } else this.mark.hide();
    this.put("marker", layOffMan("marker", time, on, play));
    if (on.holder) this.put("holder", layOffMan("holder", time, on, play));
    this.people.crosser.pose(strikePose(time + on.way.travels));
    const ball = layOffBall(time, on, play);
    rollTo(this.ball, ball);
    this.showMeeting();
    const flight = play?.flight ?? null;
    const struck = time - (play?.arrives ?? on.arrives);
    this.keeper.pose(keeperPose(struck, struck > 0 ? flight : null, this.clock));
    const inNet = flight?.result === "goal" ? struck - flight.arrival : 0;
    this.goal.bulge(ball, inNet > 0 ? netGive(inNet) : 0);
    this.cheer(inNet);

    return this.watch(ball);
  }

  private watch(ball: Vec): CameraShot {
    const { time, done: play, on } = this;
    const { chance, side, travels, holds, ballAt } = on.way;
    const { spot } = chance;
    const upright = this.aspect < 1;
    // Everybody in the picture when it stops, and the ball on its way to them.
    const seen = [
      spotOn(layingOff(holds, on, null)),
      spotOn(layOffMan("mate", holds, on, null)),
      { x: on.at[0], z: on.at[2] },
    ];
    const held = framed(
      [ballAt(holds), ...seen.flatMap(({ x, z }) => standing(x, z))],
      { turn: 0, down: upright ? 0.5 : 0.38 },
      this.lens,
    );
    const middle = held.from[0];
    const closer = this.still ? 0 : smooth(time, 0, on.arrives + 0.3);
    const from = mix(
      held.from,
      [middle * 0.8, upright ? 5 : 3.6, on.at[2] + (upright ? 12 : 10)],
      closer,
    );
    const at = mix(held.at, [middle * 0.6, 1, 1.5], closer);
    // First the cross being hit, then round to the two of them.
    const turned =
      // Played in from midfield, everybody is in the picture from the start.
      this.still || this.replaying || on.holder ? 1 : smooth(time, -travels - 0.25, holds);
    const wide = upright ? 17 : 9;
    const shot = { from, at: mix([spot[0] + side * wide, 1.2, spot[2] - 2], at, turned) };
    const settled = play ? this.doneAt(play) : Infinity;
    return this.following(shot, ball, time < settled);
  }
}
