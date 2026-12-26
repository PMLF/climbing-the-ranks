import {
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from "three";
import { shotAt, SPOT, spread, type Aim, type Chance } from "@/game/pitch/aim";
import { fly, type Flight } from "@/game/pitch/ball";
import { keeperPose } from "@/game/pitch/keeper";
import { STRIKE_START, strikePose } from "@/game/pitch/strike";
import { lobbedKeeper } from "@/game/pitch/lob";
import { wallPose } from "@/game/pitch/wall";
import { clamp, mix, smooth, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import { SCENERY, type Cast } from "./looks";
import { PitchView, type CameraShot } from "./PitchView";
import { buildBall, buildGoal, netGive, rollTo, type Goal } from "./scenery";

/** Everything the screen can ask of the scene. Times are in seconds; the strike is at 0. */
export interface ShotEvents {
  /** The ball has reached the goal, the keeper, or gone past. */
  onResult: (flight: Flight) => void;
  /** Everything has come to rest. */
  onEnd: () => void;
}

/** Where a shot is watched from. Aiming is always from behind the ball. */
export type View = "behind" | "striker" | "keeper";

const SLOW = 0.25;
/** After the ball arrives: how long until the result is announced, and until it is over. */
const RESULT_DELAY = 0.12;
const REST = 2.1;
const DOTS = 26;
const IDLE_SWAY = 0.09;

/** Draws one shot: shooter, keeper, and ball. */
export class ShotScene extends PitchView {
  private readonly shooter: Figure;
  private readonly keeper: Figure;
  private readonly wall: readonly Figure[];
  private readonly ball = buildBall();
  private readonly goal: Goal = buildGoal();
  private readonly dots: InstancedMesh;
  private readonly ring: Mesh;
  private readonly centre: Mesh;

  private clock = 0;
  private time = STRIKE_START;
  private flight: Flight | null = null;
  /** The same shot, from where the keeper stands. */
  private faced: Flight | null = null;
  private playing = false;
  private announced = false;

  view: View = "behind";
  slow = false;

  /** Throws when the browser cannot draw in 3D. */
  constructor(
    canvas: HTMLCanvasElement,
    private readonly events: ShotEvents,
    private readonly chance: Chance,
    cast: Cast,
  ) {
    super(canvas, cast.fans, 9.5);
    this.shooter = new Figure(cast.player, cast.number);
    this.keeper = new Figure(cast.keeper);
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

    const aim = new MeshBasicMaterial({ color: SCENERY.aim, toneMapped: false, fog: false });
    this.dots = new InstancedMesh(new SphereGeometry(1, 10, 8), aim, DOTS);
    this.dots.frustumCulled = false;
    this.ring = new Mesh(new RingGeometry(0.94, 1, 56), aim);
    this.centre = new Mesh(new RingGeometry(0, 0.07, 20), aim);
    this.scene.add(
      this.goal.group,
      this.shooter.group,
      this.keeper.group,
      ...this.wall.map(({ group }) => group),
      this.ball,
      this.dots,
      this.ring,
      this.centre,
    );

    this.start();
  }

  /** Shows where the shot would go, or hides it. */
  setAim(aim: Aim | null): void {
    for (const thing of [this.dots, this.ring, this.centre]) thing.visible = aim !== null;
    if (!aim) return;
    const flight = fly(shotAt(aim, this.chance));
    const matrix = new Matrix4();
    for (let i = 0; i < DOTS; i++) {
      const at = flight.positionAt((flight.arrival * (i + 1.4)) / (DOTS + 1.4));
      // Slightly bigger further away, so the far end stays visible on a phone.
      const size = 0.028 + 0.0022 * (this.chance.spot[2] - at[2]);
      this.dots.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(...at));
    }
    this.dots.instanceMatrix.needsUpdate = true;
    this.ring.position.set(aim.x, aim.y, 0.14);
    this.ring.scale.setScalar(spread(aim, this.chance));
    this.centre.position.set(aim.x, aim.y, 0.14);
  }

  /** The spot on the goal line under a point of the canvas (-1 to 1 each way). */
  aimUnder(x: number, y: number): Aim | null {
    const hit = this.onGoalLine({ x, y });
    return hit && hit.y >= -1 ? hit : null;
  }

  /** Plays a shot from the start; also used to watch it again. */
  play(flight: Flight): void {
    this.reset();
    this.flight = flight;
    const [x, y, z] = flight.crossing;
    this.faced = { ...flight, crossing: [x - this.keeper.group.position.x, y, z] };
    this.playing = true;
    this.setAim(null);
  }

  /** Back to waiting for the next shot. */
  reset(): void {
    this.flight = null;
    this.faced = null;
    this.playing = false;
    this.announced = false;
    this.time = STRIKE_START;
    this.ball.position.set(...this.chance.spot);
    this.ball.rotation.set(0, 0, 0);
  }

  protected step(passed: number): CameraShot {
    if (!this.still || this.playing) this.clock += passed;
    if (this.playing) this.advance(passed * (this.slow ? SLOW : 1));
    return this.draw();
  }

  private advance(passed: number): void {
    const { arrival } = this.flight!;
    this.time += passed;
    if (!this.announced && this.time > arrival + RESULT_DELAY) {
      this.announced = true;
      this.events.onResult(this.flight!);
    }
    if (this.time > arrival + REST) {
      this.playing = false;
      this.events.onEnd();
    }
  }

  private draw(): CameraShot {
    const { time, flight, clock } = this;
    // Before the run-up: a slight sway, so nobody stands like a statue.
    const sway = flight || this.still ? 0 : ((1 - Math.cos(clock * 2.2)) / 2) * IDLE_SWAY;
    this.shooter.pose(strikePose(time + sway));
    // A ball that hits the wall never gets as far as the keeper.
    const { stands } = this.chance;
    this.keeper.pose(
      stands
        ? lobbedKeeper(time, stands, flight, clock)
        : keeperPose(time, flight?.result === "blocked" ? null : this.faced, clock),
    );

    const ball = flight && time > 0 ? flight.positionAt(time) : this.chance.spot;
    rollTo(this.ball, ball);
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

  /** Further back and looking lower on narrow screens, so the goal and the shooter both fit. */
  private cameraFor(time: number, ball: Vec): CameraShot {
    if (this.flight && this.view !== "behind") return this.closeCamera(ball);
    // Comes forward with the run-up, then follows the ball in to see the save or the goal.
    const run = this.flight && !this.still ? smooth(time, STRIKE_START + 0.4, 0.1) : 0;
    // A ball that hits the wall never gets there, so the camera stays to see it come back.
    const follows = this.flight && this.flight.result !== "blocked" && !this.still;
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

  /** Level with one of the players, to see how they move. */
  private closeCamera(ball: Vec): CameraShot {
    const back = clamp(1.3 / this.aspect, 1, 1.7);
    if (this.view === "striker") {
      // Runs along the touchline side by side with the player.
      const hips = strikePose(this.time).pelvis;
      const at = this.shooter.group.localToWorld(new Vector3(...hips));
      const z = at.z - 0.35;
      return { from: [at.x + 6.6 * back, 1.35, z], at: [at.x, 0.95, z] };
    }
    const x = clamp(ball[0] * 0.35, -1.4, 1.4);
    return { from: [x + 1.6, 1.6, 8.6 * back], at: [x, 1.1, 0] };
  }
}
