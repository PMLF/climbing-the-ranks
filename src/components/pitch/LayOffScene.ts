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
import { strikePose } from "@/game/pitch/strike";
import { mix, smooth, type Vec } from "@/game/pitch/vec";
import { riskFor } from "@/game/pitch/open";
import type { Spot } from "@/game/pitch/spot";
import { AimScene, type AimEvents, type Preview } from "./AimScene";
import { Figure } from "./Figure";
import { MateMark } from "./Guide";
import type { Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, netGive, rollTo } from "./scenery";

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
export class LayOffScene extends AimScene<Spot, LaidOff> {
  private readonly people: Record<Man, Figure>;
  private readonly places = {
    player: new Group(),
    mate: new Group(),
    marker: new Group(),
    crosser: new Group(),
    holder: new Group(),
  };
  private readonly keeper: Figure;
  private readonly ball = buildBall();
  private readonly goal = buildGoal();
  private readonly mark = new MateMark(this.scene);
  private clock = 0;
  protected override readonly across = [52, 50] as const;
  protected override readonly tall = [28, 70] as const;
  protected readonly from = LEAD_IN;
  protected override readonly lead = 1.9;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: AimEvents<Spot, LaidOff>,
    private on: LayOff,
    cast: Cast,
  ) {
    super(canvas, cast.fans, 7);
    const others = [9, 7, 11].filter((number) => number !== cast.number);
    this.people = {
      player: new Figure(cast.player, cast.number),
      mate: new Figure({ ...cast.mate, skin: cast.player.skin }, others[0]),
      crosser: new Figure(cast.mate, others[1]),
      marker: new Figure(cast.forward, 5),
      holder: new Figure({ ...cast.forward, skin: cast.mate.skin }, 4),
    };
    this.keeper = new Figure(cast.keeper);
    for (const who of MEN) {
      this.places[who].add(this.people[who].group);
      this.scene.add(this.places[who]);
    }
    this.scene.add(this.keeper.group, this.goal.group, this.ball);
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

  protected stopsAt(): number | null {
    return this.play ? null : this.on.way.holds;
  }

  protected origin(): Vec {
    return this.on.way.chance.spot;
  }

  protected atGoal(): boolean {
    return false;
  }

  /** The angle is not there: this one is for somebody else. */
  protected toGoal(): null {
    return null;
  }

  protected override toGrass(x: number, z: number): Spot {
    return { x, z };
  }

  protected show(spot: Spot): Preview {
    const { on } = this;
    const from = this.origin();
    this.guide.ball(from, [spot.x, 0, spot.z], on.stray, on.by === "head" ? 0.4 : 0);
    const works = getsThere(on, spot);
    return works < 0.1 ? { words: "Nobody there" } : { words: "To him", risk: riskFor(works) };
  }

  protected settledAt(play: LaidOff): number {
    return settledLayOff(play);
  }

  private put(who: Exclude<Man, "crosser">, { at, turn, pose }: Placed): void {
    this.places[who].position.set(...at);
    this.places[who].rotation.y = turn;
    this.people[who].pose(pose);
  }

  protected draw(passed: number): CameraShot {
    this.clock += passed;
    const { time, play, on } = this;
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

    return this.watch();
  }

  private watch(): CameraShot {
    const { time, on } = this;
    const { chance, side, travels } = on.way;
    const { spot } = chance;
    const upright = this.aspect < 1;
    // Everybody in the picture when it stops: the player, whoever is coming, and the spot.
    const seen = [
      spotOn(layingOff(on.way.holds, on, null)),
      spotOn(layOffMan("mate", on.way.holds, on, null)),
      { x: on.at[0], z: on.at[2] },
    ];
    const xs = seen.map(({ x }) => x);
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const middle = (left + right) / 2;
    const near = Math.max(...seen.map(({ z }) => z));
    const back =
      ((right - left) / 2 + 1) / Math.tan((this.across[upright ? 0 : 1] * Math.PI) / 360);
    const closer = this.still ? 0 : smooth(time, 0, on.arrives + 0.3);
    const from = mix(
      [middle, upright ? 9 : 6, near + Math.max(6, back - 2)],
      [middle * 0.8, upright ? 5 : 3.6, on.at[2] + (upright ? 12 : 10)],
      closer,
    );
    const at = mix([middle, 0, upright ? 6 : 4], [middle * 0.6, 1, 1.5], closer);
    // First the cross being hit, then round to the two of them and the goal.
    const turned =
      // Played in from midfield, everybody is in the picture from the start.
      this.still || this.replaying || on.holder
        ? 1
        : smooth(time, -travels - 0.25, -travels + 0.55);
    const wide = upright ? 17 : 9;
    return {
      from,
      at: mix([spot[0] + side * wide, 1.2, spot[2] - 2], at, turned),
    };
  }
}
