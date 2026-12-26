import { CircleGeometry, Group, Mesh, RingGeometry } from "three";
import type { Placed } from "@/game/pitch/corner";
import { keeperPose } from "@/game/pitch/keeper";
import {
  layingOff,
  layOffBall,
  layOffMan,
  settledLayOff,
  type LaidOff,
  type LayOff,
} from "@/game/pitch/layoff";
import { strikePose } from "@/game/pitch/strike";
import { mix, smooth } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import type { Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { buildBall, buildGoal, guideMaterial, netGive, rollTo } from "./scenery";
import { TimedScene, type TimedEvents } from "./TimedScene";

/** Slowed a little, to have time to see who is coming. */
const PACE = 0.72;
/** The first look is at whoever plays it in. */
const LEAD_IN = -2.5;

const MEN = ["player", "mate", "marker", "crosser", "holder"] as const;
type Man = (typeof MEN)[number];

/** Sending a cross on to a team-mate, watched from behind the two of them. */
export class LayOffScene extends TimedScene<number, LaidOff> {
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
  /** Where the ball can be met: the disc fills the ring when it is time to go. */
  private readonly ring = new Mesh(new RingGeometry(0.33, 0.38, 48), guideMaterial(true));
  private readonly disc = new Mesh(new CircleGeometry(0.33, 40), guideMaterial(true));
  /** Where the team-mate will be. */
  private readonly spot = new Mesh(new RingGeometry(0.44, 0.5, 48), guideMaterial(false));
  private clock = 0;
  private size = 1;
  protected readonly from = LEAD_IN;
  protected lastCall = 0;
  protected override readonly lead = 1.9;
  protected override readonly across = [40, 48] as const;

  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: TimedEvents<number, LaidOff>,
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
    this.spot.rotation.x = -Math.PI / 2;
    this.scene.add(this.keeper.group, this.goal.group, this.ball, this.ring, this.disc, this.spot);
    this.serve(on);
    this.start();
  }

  /** Another one, for practice. */
  serve(on: LayOff): void {
    this.on = on;
    this.lastCall = on.way.lastCall;
    this.places.holder.visible = on.holder !== null;
    const { chance, servedFrom: from } = on.way;
    const { spot } = chance;
    this.places.crosser.position.set(from[0], 0, from[2]);
    this.places.crosser.rotation.y = Math.atan2(spot[0] - from[0], spot[2] - from[2]);
    // In the air it faces the camera; for a ball at the feet it lies on the grass.
    const low = on.by === "foot";
    for (const mark of [this.ring, this.disc]) {
      mark.position.set(spot[0], low ? 0.012 : spot[1], spot[2]);
      mark.rotation.x = low ? -Math.PI / 2 : 0;
      Object.assign(mark.material, { depthTest: low });
    }
    this.size = low ? 1.9 : 1;
    this.ring.scale.setScalar(this.size);
    this.spot.position.set(on.at[0], 0.012, on.at[2]);
    this.reset();
  }

  protected inputAt(): number {
    return this.time;
  }

  protected settledAt(play: LaidOff): number {
    return settledLayOff(play, this.on);
  }

  protected override pace(): number {
    return PACE;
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
    this.put("mate", layOffMan("mate", time, on, play));
    this.put("marker", layOffMan("marker", time, on, play));
    if (on.holder) this.put("holder", layOffMan("holder", time, on, play));
    this.people.crosser.pose(strikePose(time + on.way.travels));
    const ball = layOffBall(time, on, play);
    rollTo(this.ball, ball);
    const flight = play?.flight ?? null;
    const struck = time - on.arrives;
    this.keeper.pose(keeperPose(struck, struck > 0 ? flight : null, this.clock));
    const inNet = flight?.result === "goal" ? struck - flight.arrival : 0;
    this.goal.bulge(ball, inNet > 0 ? netGive(inNet) : 0);
    this.cheer(inNet);

    this.spot.visible = this.ring.visible = this.disc.visible = this.open && time > -on.way.travels;
    const good = on.way.timing(time);
    this.disc.scale.setScalar(Math.max(0.01, good) * this.size);
    Object.assign(this.disc.material, { opacity: good === 1 ? 0.95 : 0.4 });
    return this.watch();
  }

  private watch(): CameraShot {
    const { time, on } = this;
    const { chance, side, travels } = on.way;
    const { spot } = chance;
    const upright = this.aspect < 1;
    const middle = (spot[0] + on.at[0]) / 2;
    const near = Math.max(spot[2], on.at[2]);
    // Far enough back to see both of them coming, and closer once it has been played.
    const closer = this.still ? 0 : smooth(time, 0, on.arrives + 0.3);
    const from = mix(
      [middle, upright ? 8.5 : 6.6, near + 16],
      [middle * 0.8, upright ? 5 : 3.6, near + (upright ? 12 : 10)],
      closer,
    );
    const at = mix([middle, 0, near - 1.5], [middle * 0.6, 1, 1.5], closer);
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
