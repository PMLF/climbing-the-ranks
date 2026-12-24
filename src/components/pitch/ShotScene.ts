import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  RingGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { shotAt, SPOT, spread, type Aim, type Chance } from "@/game/pitch/aim";
import { fly, type Flight } from "@/game/pitch/ball";
import { keeperPose } from "@/game/pitch/keeper";
import { BALL_RADIUS, STRIKE_START, strikePose } from "@/game/pitch/strike";
import { clamp, distance, mix, smooth, type Vec } from "@/game/pitch/vec";
import { Figure } from "./Figure";
import { SCENERY, type Cast } from "./looks";
import { buildBall, buildGoal, buildPitch, buildStand, type Goal, type Stand } from "./scenery";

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
/** Longest step between two frames, so a hidden tab does not skip the shot. */
const LONGEST_FRAME = 0.1;
const DOTS = 26;
const IDLE_SWAY = 0.09;

interface CameraShot {
  from: Vec;
  at: Vec;
}

/** Draws one shot: shooter, keeper, ball and stadium. Owns the canvas until `dispose`. */
export class ShotScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 120);
  private readonly shooter: Figure;
  private readonly keeper: Figure;
  private readonly ball = buildBall();
  private readonly goal: Goal = buildGoal();
  private readonly stand: Stand;
  private readonly sideStand: Stand;
  private readonly dots: InstancedMesh;
  private readonly ring: Mesh;
  private readonly centre: Mesh;
  private readonly resizer: ResizeObserver;

  private frame = 0;
  private last = 0;
  private clock = 0;
  private time = STRIKE_START;
  private flight: Flight | null = null;
  private playing = false;
  private announced = false;
  private lastBall: Vec;
  private aspect = 1;

  view: View = "behind";
  slow = false;

  /** Throws when the browser cannot draw in 3D. `still` keeps the camera and idling quiet. */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly events: ShotEvents,
    private readonly still: boolean,
    private readonly chance: Chance,
    cast: Cast,
  ) {
    this.shooter = new Figure(cast.player, cast.number);
    this.keeper = new Figure(cast.keeper);
    this.stand = buildStand(cast.fans);
    this.sideStand = buildStand(cast.fans);
    const { spot } = chance;
    this.lastBall = spot;
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    const { scene } = this;
    scene.background = new Color(SCENERY.sky);
    scene.fog = new Fog(SCENERY.sky, 34, 95);
    this.light();
    // The strike is worked out with the ball at the origin, shooting towards +z.
    this.shooter.group.position.set(spot[0], 0, spot[2]);
    this.shooter.group.rotation.y = Math.PI + Math.atan2(spot[0], spot[2]);

    // Along the touchline, facing the pitch.
    this.sideStand.group.position.set(-31, 0, 36);
    this.sideStand.group.rotation.y = Math.PI / 2;

    const aim = new MeshBasicMaterial({ color: SCENERY.aim, toneMapped: false, fog: false });
    this.dots = new InstancedMesh(new SphereGeometry(1, 10, 8), aim, DOTS);
    this.dots.frustumCulled = false;
    this.ring = new Mesh(new RingGeometry(0.94, 1, 56), aim);
    this.centre = new Mesh(new RingGeometry(0, 0.07, 20), aim);
    scene.add(
      buildPitch(),
      this.goal.group,
      this.stand.group,
      this.sideStand.group,
      this.shooter.group,
      this.keeper.group,
      this.ball,
      this.dots,
      this.ring,
      this.centre,
    );

    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(canvas);
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
  }

  private light(): void {
    this.scene.add(new HemisphereLight(SCENERY.skyLight, SCENERY.groundLight, 1.5));
    const lamp = new DirectionalLight(SCENERY.light, 2.7);
    lamp.position.set(-9, 20, 20);
    lamp.target.position.set(0, 0, 9.5);
    lamp.castShadow = true;
    Object.assign(lamp.shadow.camera, { left: -12, right: 12, top: 13, bottom: -13, far: 50 });
    lamp.shadow.mapSize.set(2048, 2048);
    lamp.shadow.normalBias = 0.03;
    // From behind the goal, to lift the players off the background.
    const rim = new DirectionalLight(SCENERY.skyLight, 0.9);
    rim.position.set(12, 14, -14);
    this.scene.add(lamp, lamp.target, rim);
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
    const ray = new Vector3(x, y, 0.5).unproject(this.camera).sub(this.camera.position);
    if (ray.z >= 0) return null;
    const hit = this.camera.position.clone().addScaledVector(ray, -this.camera.position.z / ray.z);
    return hit.y < -1 ? null : { x: hit.x, y: hit.y };
  }

  /** Plays a shot from the start; also used to watch it again. */
  play(flight: Flight): void {
    this.reset();
    this.flight = flight;
    this.playing = true;
    this.setAim(null);
  }

  /** Back to waiting for the next shot. */
  reset(): void {
    this.flight = null;
    this.playing = false;
    this.announced = false;
    this.time = STRIKE_START;
    this.lastBall = this.chance.spot;
    this.ball.rotation.set(0, 0, 0);
  }

  private readonly tick = (now: number): void => {
    this.frame = requestAnimationFrame(this.tick);
    const passed = Math.min(LONGEST_FRAME, this.last ? (now - this.last) / 1000 : 0);
    this.last = now;
    if (!this.still || this.playing) this.clock += passed;
    if (this.playing) this.advance(passed * (this.slow ? SLOW : 1));
    this.draw();
  };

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

  private draw(): void {
    const { time, flight, clock } = this;
    // Before the run-up: a slight sway, so nobody stands like a statue.
    const sway = flight || this.still ? 0 : ((1 - Math.cos(clock * 2.2)) / 2) * IDLE_SWAY;
    this.shooter.pose(strikePose(time + sway));
    this.keeper.pose(keeperPose(time, flight, clock));

    const ball = flight && time > 0 ? flight.positionAt(time) : this.chance.spot;
    this.roll(ball);
    this.ball.position.set(...ball);

    const since = flight ? time - flight.arrival : -1;
    const scored = flight?.result === "goal" && since > 0;
    this.goal.bulge(ball, scored ? netGive(since) : 0);
    for (const stand of [this.stand, this.sideStand]) {
      stand.cheer(scored && !this.still ? since : 0);
    }

    const { from, at } = this.cameraFor(time, ball);
    this.camera.position.set(...from);
    this.camera.lookAt(...at);
    this.renderer.render(this.scene, this.camera);
  }

  private roll(ball: Vec): void {
    const moved = distance(ball, this.lastBall);
    if (moved > 0) {
      const along = new Vector3(...ball).sub(new Vector3(...this.lastBall)).normalize();
      const axis = new Vector3(0, 1, 0).cross(along);
      const grounded = ball[1] < BALL_RADIUS + 0.01;
      // In the air a struck ball turns slowly; on the grass it rolls.
      if (axis.lengthSq() > 0.001) {
        const turn = (moved / BALL_RADIUS) * (grounded ? 1 : 0.09);
        this.ball.rotateOnWorldAxis(axis.normalize(), turn);
      }
    }
    this.lastBall = ball;
  }

  /** Further back and looking lower on narrow screens, so the goal and the shooter both fit. */
  private cameraFor(time: number, ball: Vec): CameraShot {
    if (this.flight && this.view !== "behind") return this.closeCamera(ball);
    // Comes forward with the run-up, then follows the ball in to see the save or the goal.
    const run = this.flight && !this.still ? smooth(time, STRIKE_START + 0.4, 0.1) : 0;
    const near = this.flight && !this.still ? smooth(time, 0.05, 1.5) : 0;
    const narrow = clamp((1.25 - this.aspect) / 0.7, 0, 1);
    const waiting: Vec = [-0.2 - 0.2 * narrow, 3.2 + 0.4 * narrow, 31.5 + 1.5 * narrow];
    const striking: Vec = [1 - 0.5 * narrow, 2.9 + 0.5 * narrow, 29 + narrow];
    const scoring: Vec = [0.5, 2.1, 12.5 + 3 * narrow];
    return {
      from: mix(this.around(mix(waiting, striking, run)), scoring, near),
      at: mix(this.around([0, 0.6 - 0.4 * narrow, 6]), [0, 1.25 + 0.7 * narrow, 0], near),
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

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (width === 0 || height === 0) return;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.setSize(width, height, false);
    this.aspect = width / height;
    this.camera.aspect = this.aspect;
    // Wide enough for the whole goal on a phone, without going fish-eyed on a desktop.
    const across = (this.aspect < 1 ? 33 : 44) * (Math.PI / 180);
    const up = 2 * Math.atan(Math.tan(across / 2) / this.aspect);
    this.camera.fov = clamp((up * 180) / Math.PI, 24, 46);
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.resizer.disconnect();
    this.scene.traverse(release);
    this.renderer.dispose();
  }
}

/** How far the net is pushed back after a goal: hit, then swinging to rest. */
const netGive = (since: number): number =>
  0.42 * smooth(since, 0, 0.12) * Math.exp(-since * 1.8) * (0.75 + 0.25 * Math.cos(since * 14));

function release(thing: Object3D): void {
  if (thing instanceof InstancedMesh) thing.dispose();
  const { geometry, material } = thing as Partial<Mesh>;
  geometry?.dispose();
  for (const one of Array.isArray(material) ? material : [material]) one?.dispose();
}
