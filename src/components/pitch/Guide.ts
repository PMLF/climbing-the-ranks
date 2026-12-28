import {
  type Camera,
  CircleGeometry,
  ConeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  type MeshBasicMaterial,
  type Object3D,
  RingGeometry,
  type Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
} from "three";
import { shotAt, spread, upright, type Aim, type Chance } from "@/game/pitch/aim";
import { fly } from "@/game/pitch/ball";
import { widened, type Swing } from "@/game/pitch/steady";
import type { Vec } from "@/game/pitch/vec";
import { SCENERY } from "./looks";
import { guideMaterial } from "./scenery";

const DOTS = 26;

/** The way of the ball, and the one circle it will come down in. */
export class Guide {
  private readonly group = new Group();
  private readonly dots = new InstancedMesh(
    new SphereGeometry(1, 10, 8),
    guideMaterial(true),
    DOTS,
  );
  private readonly ring = new Mesh(new RingGeometry(0.92, 1, 56), guideMaterial(true));
  private readonly centre = new Mesh(new CircleGeometry(0.09, 20), guideMaterial(true));
  /** The circle when it is neither small nor big, across and up. */
  private size: readonly [number, number] = [1, 1];

  constructor(scene: Scene) {
    this.dots.frustumCulled = false;
    this.group.add(this.dots, this.ring, this.centre);
    this.hide();
    scene.add(this.group);
  }

  hide(): void {
    this.group.visible = false;
  }

  /** A shot at goal. The circle is where the way ends: at the wall, if that is as far as it gets. */
  shot(aim: Aim, chance: Chance): void {
    const flight = fly(shotAt(aim, chance));
    this.along((part) => flight.positionAt(flight.arrival * part), chance.spot[2]);
    const { spot, wall } = chance;
    if (flight.result === "blocked" && wall) {
      const at = flight.positionAt(flight.arrival);
      const part = (spot[2] - at[2]) / spot[2];
      return this.circle([at[0], at[1], at[2] + 0.3], spread(aim, chance) * part, false);
    }
    this.circle([aim.x, aim.y, 0.14], spread(aim, chance), false, upright(chance));
  }

  /** A ball to a spot on the grass, which rises this much on the way. */
  ball(from: Vec, to: Vec, stray: number, rise: number): void {
    this.along(
      (part) => [
        from[0] + (to[0] - from[0]) * part,
        from[1] + (0.1 - from[1]) * part + rise * 4 * part * (1 - part),
        from[2] + (to[2] - from[2]) * part,
      ],
      from[2],
    );
    this.circle([to[0], 0.03, to[2]], Math.max(0.45, stray), true);
  }

  /** Opens and closes the circle, which changes colour when it is small enough. */
  breathe(loose: number, { ripe }: Pick<Swing, "ripe">): void {
    const [across, up] = this.size;
    const radius = widened(across, loose);
    const now = loose <= ripe;
    this.ring.scale.set(radius, radius * up, 1);
    for (const mark of [this.ring, this.centre]) {
      (mark.material as MeshBasicMaterial).color.set(now ? SCENERY.now : SCENERY.aim);
    }
  }

  private along(at: (part: number) => Vec, from: number): void {
    const matrix = new Matrix4();
    for (let i = 0; i < DOTS; i++) {
      const spot = at((i + 1.4) / (DOTS + 1.4));
      // Slightly bigger further away, so the far end stays visible on a phone.
      const size = 0.034 + 0.0024 * Math.max(0, from - spot[2]);
      this.dots.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(...spot));
    }
    this.dots.instanceMatrix.needsUpdate = true;
    this.group.visible = true;
  }

  private circle(at: Vec, radius: number, flat: boolean, tall = 1): void {
    for (const mark of [this.ring, this.centre]) {
      mark.position.set(...at);
      mark.rotation.x = flat ? -Math.PI / 2 : 0;
    }
    this.size = [radius, tall];
    this.centre.scale.setScalar(flat ? 2 : 1);
  }
}

/** One circle that fills up as the right moment comes, and changes colour when it is there. */
export class MomentMark {
  private readonly ring: Mesh;
  private readonly disc: Mesh;

  /** Drawn over the players and facing this camera, or without one lying on the grass. */
  constructor(
    scene: Object3D,
    private readonly size: number,
    private readonly camera: Camera | null,
  ) {
    this.ring = new Mesh(new RingGeometry(0.88, 1, 48), guideMaterial(camera !== null));
    this.disc = new Mesh(new CircleGeometry(0.88, 40), guideMaterial(camera !== null));
    scene.add(this.ring, this.disc);
    this.hide();
  }

  hide(): void {
    this.ring.visible = this.disc.visible = false;
  }

  /** `good` is 1 when it is time to go. */
  show([x, y, z]: Vec, good: number): void {
    const now = good === 1;
    this.ring.visible = this.disc.visible = true;
    for (const mark of [this.ring, this.disc]) {
      mark.position.set(x, this.camera ? y : 0.012, z);
      if (this.camera) mark.quaternion.copy(this.camera.quaternion);
      else mark.rotation.x = -Math.PI / 2;
      (mark.material as MeshBasicMaterial).color.set(now ? SCENERY.now : SCENERY.aim);
    }
    this.ring.scale.setScalar(this.size * (now ? 1.18 : 1));
    this.disc.scale.setScalar(this.size * (now ? 1.18 : Math.max(0.01, good)));
    Object.assign(this.disc.material, { opacity: now ? 0.95 : 0.4 });
  }
}

const ARROW = { wide: 0.09, head: 0.3, long: 0.62 };

/** Over a team-mate who can be found, and on the grass where he is going. */
export class MateMark {
  private readonly over = new Mesh(new ConeGeometry(0.17, 0.3, 4), guideMaterial(true));
  private readonly way = new Mesh(undefined, guideMaterial(false));

  constructor(scene: Scene) {
    this.over.rotation.x = Math.PI;
    this.way.rotation.x = -Math.PI / 2;
    Object.assign(this.way.material, { opacity: 0.55 });
    scene.add(this.over, this.way);
    this.hide();
  }

  hide(): void {
    this.over.visible = this.way.visible = false;
  }

  /**
   * `head` is over his head, and `to` where he will be when the ball could get there. Somebody
   * who will not have any room is only hinted at.
   */
  show(head: Vec, feet: Vec, to: { x: number; z: number }, free = true): void {
    for (const [mark, strong] of [
      [this.over, 1],
      [this.way, 0.55],
    ] as const) {
      Object.assign(mark.material, { opacity: strong * (free ? 1 : 0.3) });
    }
    this.over.visible = true;
    this.over.position.set(head[0], head[1] + 0.55, head[2]);
    const [dx, dz] = [to.x - feet[0], to.z - feet[2]];
    const far = Math.hypot(dx, dz);
    this.way.visible = far > ARROW.long * 1.6;
    if (!this.way.visible) return;
    this.way.geometry.dispose();
    this.way.geometry = arrow(far);
    this.way.position.set(feet[0], 0.015, feet[2]);
    this.way.rotation.z = Math.atan2(-dx, -dz);
  }
}

/** Lying along +y, from a little ahead of his feet. */
function arrow(far: number): ShapeGeometry {
  const { wide, head, long } = ARROW;
  const shape = new Shape();
  shape.moveTo(-wide, 0.5);
  shape.lineTo(-wide, far - long);
  shape.lineTo(-head, far - long);
  shape.lineTo(0, far);
  shape.lineTo(head, far - long);
  shape.lineTo(wide, far - long);
  shape.lineTo(wide, 0.5);
  return new ShapeGeometry(shape);
}
