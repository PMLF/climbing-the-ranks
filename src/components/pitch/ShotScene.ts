import { Vector3 } from "three";
import { describeAim, riskOf, shotAt, SPOT, type Aim, type Chance } from "@/game/pitch/aim";
import { swingFor } from "@/game/pitch/steady";
import { resultOf, type Flight } from "@/game/pitch/ball";
import { keeperPose } from "@/game/pitch/keeper";
import { STRIKE_START, strikePose } from "@/game/pitch/strike";
import { lobbedKeeper } from "@/game/pitch/lob";
import { wallPose } from "@/game/pitch/wall";
import type { Chaser } from "@/game/pitch/rebound";
import { clamp, mix, smooth, type Vec } from "@/game/pitch/vec";
import type { Preview } from "./AimScene";
import { ReboundScene, type FollowedEvents } from "./ReboundScene";
import { Figure } from "./Figure";
import { SCENERY, type Cast } from "./looks";
import type { CameraShot } from "./PitchView";
import { netGive, rollTo } from "./scenery";

const IDLE_SWAY = 0.09;

/** A shot at a ball that waits: shooter, keeper, and ball. */
export class ShotScene extends ReboundScene<Aim, Flight> {
  private readonly shooter: Figure;
  private readonly wall: readonly Figure[];
  /** The same shot, from where the keeper stands. */
  private faced: Flight | null = null;
  protected readonly from = STRIKE_START;
  protected override readonly lead = 1.6;

  /** Throws when the browser cannot draw in 3D. */
  constructor(
    canvas: HTMLCanvasElement,
    protected readonly events: FollowedEvents<Aim, Flight>,
    private readonly chance: Chance,
    cast: Cast,
  ) {
    super(canvas, cast, 9.5);
    this.shooter = new Figure(cast.player, cast.number);
    this.keeper.group.position.x = chance.wall?.keeper ?? 0;
    const { spot } = chance;
    // The strike is worked out with the ball at the origin, shooting towards +z.
    this.shooter.group.position.set(spot[0], 0, spot[2]);
    this.shooter.group.rotation.y = Math.PI + Math.atan2(spot[0], spot[2]);

    this.wall = (chance.wall?.men ?? []).map(([x, , z], i) => {
      const skin = SCENERY.faces[(i + 1) % SCENERY.faces.length]!;
      const man = new Figure({ ...cast.forward, skin });
      man.group.position.set(x, 0, z);
      man.group.rotation.y = Math.atan2(spot[0] - x, spot[2] - z);
      return man;
    });

    this.scene.add(this.shooter.group, ...this.wall.map(({ group }) => group));
    this.begin();
    this.start();
  }

  protected holds(): number | null {
    return this.done ? null : STRIKE_START;
  }

  protected ballFrom(): Vec {
    return this.chance.spot;
  }

  protected goalOnly(): boolean {
    return true;
  }

  protected shootAt(aim: Aim): Aim {
    return aim;
  }

  protected preview(aim: Aim): Preview {
    this.guide.shot(aim, this.chance);
    const blocked = resultOf(shotAt(aim, this.chance)) === "blocked";
    return {
      words: blocked ? "Into the wall" : describeAim(aim),
      risk: riskOf(aim, this.chance),
      swing: swingFor(this.chance.unsteady),
    };
  }

  protected doneAt({ arrival }: Flight): number {
    return arrival;
  }

  protected shotOf(flight: Flight): { flight: Flight; struck: number } {
    return { flight, struck: 0 };
  }

  protected chaser(who: Chaser): Figure {
    return who === "player" ? this.shooter : this.stranger(who);
  }

  protected picture(): CameraShot {
    const { time, clock } = this;
    const flight = this.done;
    if (!flight) this.faced = null;
    else if (!this.faced) {
      const [x, y, z] = flight.crossing;
      this.faced = { ...flight, crossing: [x - this.keeper.group.position.x, y, z] };
    }
    this.shooter.pose(strikePose(time + this.sway()));
    // A ball that hits the wall never gets as far as the keeper.
    const { stands } = this.chance;
    this.keeper.pose(
      stands
        ? lobbedKeeper(time, stands, flight, clock)
        : keeperPose(time, flight?.result === "blocked" ? null : this.faced, clock),
    );

    const ball = flight && time > 0 ? flight.positionAt(time) : this.chance.spot;
    rollTo(this.ball, ball);
    this.wait(this.chance.others, ball);
    for (const man of this.wall) {
      const seen = man.group.worldToLocal(new Vector3(...ball));
      man.pose(wallPose(flight ? time : STRIKE_START, seen.toArray()));
    }

    const since = flight ? time - flight.arrival : -1;
    const scored = flight?.result === "goal" && since > 0;
    this.goal.bulge(ball, scored ? netGive(since) : 0);
    this.cheer(scored ? since : 0);
    return this.cameraFor(time, ball);
  }

  /** Before the run-up: a slight sway, so nobody stands like a statue. */
  private sway(): number {
    if (this.done || this.still) return 0;
    return ((1 - Math.cos((performance.now() / 1000) * 2.2)) / 2) * IDLE_SWAY;
  }

  /** Further back and looking lower on narrow screens, so the goal and the shooter both fit. */
  private cameraFor(time: number, ball: Vec): CameraShot {
    const flight = this.done;
    // Comes forward with the run-up, then follows the ball in to see the save or the goal.
    const run = flight && !this.still ? smooth(time, STRIKE_START + 0.4, 0.1) : 0;
    // A ball that hits the wall never gets there, so the camera stays to see it come back.
    const follows = flight && flight.result !== "blocked" && !this.still;
    // A lob is watched from where it was struck until it comes down.
    const lobbed = this.chance.stands !== undefined;
    const near = follows ? (lobbed ? smooth(time, 0.9, 2.5) : smooth(time, 0.05, 1.5)) : 0;
    const narrow = clamp((1.25 - this.aspect) / 0.7, 0, 1);
    const waiting: Vec = [-0.2 - 0.2 * narrow, 3.2 + 0.4 * narrow, 31.5 + 1.5 * narrow];
    const striking: Vec = [1 - 0.5 * narrow, 2.9 + 0.5 * narrow, 29 + narrow];
    // From close in the player would be standing in the way, so it goes past to one side.
    const aside = this.chance.spot[2] < 14 ? 3.2 : 0.5;
    const scoring: Vec = [aside, 2.1, 12.5 + 3 * narrow];
    // Up to the ball as well, but never so far that the goal is lost from the picture.
    const up = lobbed && follows ? Math.max(0, ball[1] - 1) * 0.3 : 0;
    const at = mix(this.around([0, 0.6 - 0.4 * narrow, 6]), [0, 1.25 + 0.7 * narrow, 0], near);
    return {
      from: mix(this.around(mix(waiting, striking, run)), scoring, near),
      at: [at[0], at[1] + up, at[2]],
    };
  }

  /** The cameras are placed for the practice spot; this carries them to the spot in use. */
  private around(point: Vec): Vec {
    const { spot } = this.chance;
    const turn = Math.atan2(spot[0], spot[2]) - Math.atan2(SPOT[0], SPOT[2]);
    const [right, out] = [point[0] - SPOT[0], point[2] - SPOT[2]];
    return [
      spot[0] + right * Math.cos(turn) + out * Math.sin(turn),
      point[1],
      spot[2] - right * Math.sin(turn) + out * Math.cos(turn),
    ];
  }
}
