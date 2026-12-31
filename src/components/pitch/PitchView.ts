import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  InstancedMesh,
  type Mesh,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Aim } from "@/game/pitch/aim";
import { clamp, type Vec } from "@/game/pitch/vec";
import { cheerNow } from "../sound";
import { Film, type Sign } from "./Film";
import { keptIn, type CameraShot, type Lens } from "./framing";
import { SCENERY } from "./looks";
import { buildPitch, buildStand, type Stand } from "./scenery";

/** Longest step between two frames, so a hidden tab does not skip the action. */
const LONGEST_FRAME = 0.1;

/**
 * The stadium at night, drawn over and over. Each thing that can be played adds its own
 * players and says what happens in a frame. Owns the canvas until `dispose`.
 */
export abstract class PitchView {
  protected readonly scene = new Scene();
  protected readonly camera = new PerspectiveCamera(30, 1, 0.1, 120);
  /** The one behind the goal comes first. */
  protected readonly stands: Stand[];
  protected aspect = 1;
  /** For those who ask their device for less motion: a quiet crowd, and no sweeping camera. */
  protected readonly still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** How wide the picture is, in degrees: on a phone held upright, and otherwise. */
  protected readonly across: readonly [number, number] = [33, 44];
  /** The least and most of it from top to bottom, whatever the shape of the screen. */
  protected readonly tall: readonly [number, number] = [24, 46];
  private readonly renderer: WebGLRenderer;
  private readonly resizer: ResizeObserver;
  private frame = 0;
  /** The crowd has cheered, or this is being watched again. */
  protected quiet = false;
  /** The video being made of it. */
  protected filming: Film | null = null;
  private followed: Vec = [0, 0, 0];
  private last = 0;

  /**
   * Throws when the browser cannot draw in 3D. `centre` is how far out the light falls.
   */
  constructor(
    protected readonly canvas: HTMLCanvasElement,
    fans: readonly string[],
    centre: number,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.scene.background = new Color(SCENERY.sky);
    this.scene.fog = new Fog(SCENERY.sky, 34, 95);
    this.light(centre);

    const [behindGoal, side] = [buildStand(fans), buildStand(fans)];
    this.stands = [behindGoal, side];
    this.standOn(-1);
    this.scene.add(buildPitch(), behindGoal.group, side.group);
    this.resizer = new ResizeObserver(() => this.resize());
  }

  /** There is one stand along the sides, wherever the camera looks: 1 is on the right. */
  protected standOn(side: 1 | -1): void {
    const { group } = this.stands[1]!;
    group.position.set(31 * side, 0, 36);
    group.rotation.y = (-Math.PI / 2) * side;
  }

  /** Called at the end of a constructor, once there is something to draw. */
  protected start(): void {
    this.resizer.observe(this.canvas);
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Moves everything on by `passed` seconds and returns where to watch from. */
  protected abstract step(passed: number): CameraShot;

  private readonly tick = (now: number): void => {
    this.frame = requestAnimationFrame(this.tick);
    const passed = Math.min(LONGEST_FRAME, this.last ? (now - this.last) / 1000 : 0);
    this.last = now;
    const { from, at } = this.step(passed);
    this.camera.position.set(...from);
    this.camera.lookAt(...at);
    this.renderer.render(this.scene, this.camera);
    // Right after drawing it, while it can still be copied.
    if (!this.filming) return;
    this.filming.add(this.settled);
    if (!this.over) return;
    this.filming.finish();
    this.filming = null;
  };

  /** What came of it can be told. */
  protected abstract get settled(): boolean;
  /** There is nothing more to see. */
  protected abstract get over(): boolean;
  abstract replay(): void;

  /** Shows it again and makes a video of it, with the crowd. Null if that cannot be done. */
  async film(sign: Sign): Promise<Blob | null> {
    this.replay();
    try {
      this.filming = new Film(this.canvas, sign);
    } catch {
      return null;
    }
    this.quiet = false;
    return this.filming.made;
  }

  /** Gives up the video. */
  protected cut(): void {
    this.filming?.stop();
    this.filming = null;
  }

  /** What the picture has room for, on this screen. */
  protected get lens(): Lens {
    const up = Math.tan((this.camera.fov * Math.PI) / 360);
    return { right: up * this.aspect, up };
  }

  /**
   * The same picture, turned if it has to be to keep the ball in it. Once it does not matter any
   * more where the ball goes, it stays with where that was, rather than jump back.
   */
  protected following(shot: CameraShot, ball: Vec, matters: boolean): CameraShot {
    if (matters) this.followed = ball;
    return this.still ? shot : keptIn(shot, this.followed, this.lens);
  }

  /** `since` is how long ago there was something to cheer; before that it is negative. */
  protected cheer(since: number, goal = true): void {
    if (goal && since > 0 && !this.quiet) {
      this.quiet = true;
      cheerNow();
    }
    for (const stand of this.stands) stand.cheer(this.still ? 0 : Math.max(0, since));
  }

  /**
   * The point above the goal line, or a line `out` metres in front of it, under a point of the
   * picture (-1 to 1 each way), if any.
   */
  protected onGoalLine({ x, y }: { x: number; y: number }, out = 0): Aim | null {
    const eye = this.camera.position;
    const ray = new Vector3(x, y, 0.5).unproject(this.camera).sub(eye);
    const far = (out - eye.z) / ray.z;
    if (!(far > 0) || !Number.isFinite(far)) return null;
    const hit = eye.clone().addScaledVector(ray, far);
    return { x: hit.x, y: hit.y };
  }

  private light(centre: number): void {
    this.scene.add(new HemisphereLight(SCENERY.skyLight, SCENERY.groundLight, 1.5));
    const lamp = new DirectionalLight(SCENERY.light, 2.7);
    lamp.position.set(-9, 20, centre + 10.5);
    lamp.target.position.set(0, 0, centre);
    lamp.castShadow = true;
    Object.assign(lamp.shadow.camera, { left: -12, right: 12, top: 13, bottom: -13, far: 50 });
    lamp.shadow.mapSize.set(2048, 2048);
    lamp.shadow.normalBias = 0.03;
    // From behind the goal, to lift the players off the background.
    const rim = new DirectionalLight(SCENERY.skyLight, 0.9);
    rim.position.set(12, 14, -14);
    this.scene.add(lamp, lamp.target, rim);
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (width === 0 || height === 0) return;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.setSize(width, height, false);
    this.aspect = width / height;
    this.camera.aspect = this.aspect;
    // Wide enough for the whole goal on a phone, without going fish-eyed on a desktop.
    const across = this.across[this.aspect < 1 ? 0 : 1] * (Math.PI / 180);
    const up = 2 * Math.atan(Math.tan(across / 2) / this.aspect);
    this.camera.fov = clamp((up * 180) / Math.PI, ...this.tall);
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.cut();
    cancelAnimationFrame(this.frame);
    this.resizer.disconnect();
    this.scene.traverse(release);
    this.renderer.dispose();
  }
}

function release(thing: Object3D): void {
  if (thing instanceof InstancedMesh) thing.dispose();
  const { geometry, material } = thing as Partial<Mesh>;
  geometry?.dispose();
  for (const one of Array.isArray(material) ? material : [material]) one?.dispose();
}
