import {
  DoubleSide,
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from "three";
import { GOAL } from "@/game/pitch/ball";
import { BALL_RADIUS } from "@/game/pitch/strike";
import { distance, mix, smooth, type Vec } from "@/game/pitch/vec";
import { createRng } from "@/game/rng";
import { SCENERY } from "./looks";

/** The things around the players: pitch, goal, stand and ball. Metres; goal line at z = 0. */

const flat = (color: string) => new MeshStandardMaterial({ color, roughness: 0.95 });

function ground(width: number, depth: number, x: number, z: number, y: number, color: string) {
  const mesh = new Mesh(new PlaneGeometry(width, depth), flat(color));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}

/** From the middle of the pitch to a touchline, and from the goal line to the halfway line. */
const HALF_WIDTH = 34;
const HALFWAY = 52.5;

function cornerFlag(side: 1 | -1): Group {
  const TALL = 1.5;
  const flag = new Group();
  const pole = new Mesh(new CylinderGeometry(0.02, 0.02, TALL, 8), flat(SCENERY.frame));
  pole.position.y = TALL / 2;
  const cloth = new Mesh(new BoxGeometry(0.4, 0.28, 0.01), flat(SCENERY.flag));
  cloth.position.set(side * 0.2, TALL - 0.14, 0);
  for (const part of [pole, cloth]) part.castShadow = true;
  flag.add(pole, cloth);
  flag.position.set(side * HALF_WIDTH, 0, 0);
  return flag;
}

export function buildPitch(): Group {
  const pitch = new Group();
  const [dark, light] = SCENERY.grass;
  const STRIPE = 5.5;
  for (let i = -2; i < 20; i++) {
    pitch.add(ground(90, STRIPE, 0, (i + 0.5) * STRIPE, 0, i % 2 === 0 ? dark : light));
  }
  const line = (width: number, depth: number, x: number, z: number) =>
    pitch.add(ground(width, depth, x, z, 0.006, SCENERY.line));
  const W = 0.12;
  line(HALF_WIDTH * 2 + W, W, 0, 0);
  for (const [half, depth] of [
    [20.16, 16.5],
    [9.16, 5.5],
  ] as const) {
    line(half * 2 + W, W, 0, depth);
    line(W, depth, -half, depth / 2);
    line(W, depth, half, depth / 2);
  }
  line(HALF_WIDTH * 2, W, 0, HALFWAY);
  for (const side of [-1, 1]) line(W, HALFWAY * 2, side * HALF_WIDTH, HALFWAY);
  const ring = (geometry: RingGeometry, x = 0, z = 11) => {
    const mesh = new Mesh(geometry, flat(SCENERY.line));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.006, z);
    mesh.receiveShadow = true;
    pitch.add(mesh);
  };
  ring(new RingGeometry(0, 0.11, 20));
  ring(new RingGeometry(9.09, 9.21, 64), 0, HALFWAY);
  for (const side of [-1, 1] as const) {
    const inwards = side === 1 ? Math.PI : -Math.PI / 2;
    ring(new RingGeometry(0.94, 1.06, 16, 1, inwards, Math.PI / 2), side * HALF_WIDTH, 0);
    pitch.add(cornerFlag(side));
  }
  // Only the part of the circle outside the penalty area is marked.
  const edge = Math.acos(5.5 / 9.15);
  ring(new RingGeometry(9.09, 9.21, 48, 1, -Math.PI / 2 - edge, edge * 2));
  return pitch;
}

export interface Goal {
  group: Group;
  /** Pushes the net back around a point, by up to `depth` metres. */
  bulge: (at: Vec, depth: number) => void;
}

/** What has to be in the picture for the whole goal to be. */
export const GOAL_CORNERS: readonly Vec[] = [-1, 1].flatMap((side): Vec[] => [
  [side * GOAL.halfWidth, 0, 0],
  [side * GOAL.halfWidth, GOAL.height, 0],
]);

export function buildGoal(): Goal {
  const goal = new Group();
  const frame = flat(SCENERY.frame);
  const { halfWidth, height, depth, post } = GOAL;
  const bar = (width: number, tall: number, x: number, y: number) => {
    const mesh = new Mesh(new BoxGeometry(width, tall, post * 2), frame);
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    goal.add(mesh);
  };
  bar(post * 2, height + post * 2, -halfWidth - post, height / 2 + post);
  bar(post * 2, height + post * 2, halfWidth + post, height / 2 + post);
  bar(halfWidth * 2, post * 2, 0, height + post);

  const GAP = 0.2;
  const threads: number[] = [];
  // In short pieces, so that the net can give where the ball hits it.
  const thread = (...points: Vec[]) => {
    for (let i = 1; i < points.length; i++) {
      const [from, to] = [points[i - 1]!, points[i]!];
      const pieces = Math.max(1, Math.round(distance(from, to) / GAP));
      for (let piece = 0; piece < pieces; piece++) {
        threads.push(...mix(from, to, piece / pieces), ...mix(from, to, (piece + 1) / pieces));
      }
    }
  };
  const roof = 0.7;
  const at = (x: number, t: number): Vec => [x, height * (1 - t), -roof - (depth - roof) * t];
  const columns = Math.round((halfWidth * 2) / GAP);
  const rows = Math.round(height / GAP);
  for (let i = 0; i <= columns; i++) {
    const x = -halfWidth + (i / columns) * halfWidth * 2;
    thread([x, height, 0], at(x, 0), at(x, 1));
  }
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const left = at(-halfWidth, t);
    const right = at(halfWidth, t);
    thread([-halfWidth, left[1], 0], left, right, [halfWidth, right[1], 0]);
  }
  for (let z = GAP; z < roof; z += GAP) {
    thread([-halfWidth, 0, -z], [-halfWidth, height, -z], [halfWidth, height, -z]);
    thread([halfWidth, height, -z], [halfWidth, 0, -z]);
  }
  const net = new BufferGeometry();
  const positions = new Float32BufferAttribute(threads, 3);
  net.setAttribute("position", positions);
  const mesh = new LineSegments(
    net,
    new LineBasicMaterial({ color: SCENERY.net, transparent: true, opacity: 0.55 }),
  );
  mesh.frustumCulled = false;
  goal.add(mesh);

  let slack = true;
  const bulge = (at: Vec, push: number) => {
    if (push === 0 && slack) return;
    slack = push === 0;
    for (let i = 0; i < positions.count; i++) {
      const [x, y, z] = [threads[i * 3]!, threads[i * 3 + 1]!, threads[i * 3 + 2]!];
      const near = Math.exp(-((x - at[0]) ** 2 + (y - at[1]) ** 2 + (z - at[2]) ** 2) / 0.6);
      // The net is tied to the frame, so it gives more the further back it is.
      const free = Math.min(1, -z / roof);
      positions.setZ(i, z - push * near * free);
    }
    positions.needsUpdate = true;
  };
  return { group: goal, bulge };
}

/** The roof over the stand, its posts and a row of floodlights along the front. */
function roof(top: number, back: number): Mesh[] {
  const dark = new MeshBasicMaterial({ color: SCENERY.roof });
  const lit = new MeshBasicMaterial({ color: SCENERY.lamp, fog: false });
  const box = (material: Material, size: Vec, at: Vec) => {
    const mesh = new Mesh(new BoxGeometry(...size), material);
    mesh.position.set(...at);
    return mesh;
  };
  const under = top + 3.1;
  const parts = [
    box(dark, [96, top + 4, 0.4], [0, (top + 4) / 2, back - 0.6]),
    box(dark, [96, 0.5, 9], [0, under + 0.25, back + 4]),
    box(dark, [96, 0.9, 0.3], [0, under + 0.35, back + 8.6]),
  ];
  for (let x = -40; x <= 40; x += 16) {
    parts.push(box(dark, [0.28, under, 0.28], [x, under / 2, back + 3]));
  }
  for (let x = -42; x <= 42; x += 3) {
    parts.push(box(lit, [1.5, 0.3, 0.1], [x, under + 0.35, back + 8.8]));
  }
  return parts;
}

export interface Stand {
  group: Group;
  /** The crowd jumping, `since` seconds after a goal; 0 for sitting down. */
  cheer: (since: number) => void;
}

/** The crowd jumps in this many groups, each a little out of step with the others. */
const CROWD_GROUPS = 4;

export function buildStand(fans: readonly string[]): Stand {
  const stand = new Group();
  const BOARD = 4;
  // At practice nobody is watching, and the boards are blank.
  const boards = [fans[0], SCENERY.boards[0], fans[1], SCENERY.boards[1]].map(
    (color) => color ?? SCENERY.boards[0],
  );
  for (let i = -10; i < 10; i++) {
    const color = boards[(i + 20) % boards.length]!;
    const board = new Mesh(new BoxGeometry(BOARD - 0.06, 0.9, 0.1), flat(color));
    board.position.set((i + 0.5) * BOARD, 0.45, -5.5);
    stand.add(board);
  }
  const ROWS = 12;
  const places: { x: number; y: number; z: number }[] = [];
  const rng = createRng(12);
  for (let row = 0; row < ROWS; row++) {
    const top = 1.1 + row * 0.62;
    const z = -8 - row * 0.95;
    const terrace = new Mesh(new BoxGeometry(90, top, 0.95), flat(SCENERY.stand));
    terrace.position.set(0, top / 2, z);
    stand.add(terrace);
    for (let x = -42; x < 42; x += 0.72) {
      if (rng.chance(0.86) && fans.length > 0) places.push({ x: x + rng.next() * 0.2, y: top, z });
    }
  }
  stand.add(...roof(1.1 + ROWS * 0.62, -8 - ROWS * 0.95));
  const body = new BoxGeometry(0.42, 0.62, 0.3);
  const head = new BoxGeometry(0.23, 0.26, 0.23);
  const cloth = flat("#ffffff");
  const crowd = Array.from({ length: CROWD_GROUPS }, (_, index) => {
    const group = new Group();
    const own = places.filter((_place, i) => i % CROWD_GROUPS === index);
    const bodies = new InstancedMesh(body, cloth, own.length);
    const heads = new InstancedMesh(head, cloth, own.length);
    own.forEach(({ x, y, z }, i) => {
      bodies.setMatrixAt(i, new Matrix4().makeTranslation(x, y + 0.31, z));
      heads.setMatrixAt(i, new Matrix4().makeTranslation(x, y + 0.77, z));
      bodies.setColorAt(i, new Color(rng.pick(fans)));
      heads.setColorAt(i, new Color(rng.pick(SCENERY.faces)));
    });
    group.add(bodies, heads);
    stand.add(group);
    return group;
  });
  const cheer = (since: number) => {
    crowd.forEach((group, i) => {
      const started = since - 0.12 - i * 0.07;
      group.position.y = started > 0 ? Math.abs(Math.sin(started * (7 + i * 0.4))) * 0.32 : 0;
    });
  };
  return { group: stand, cheer };
}

/** A white ball with the twelve dark patches of a classic football. */
export function buildBall(): Mesh {
  const geometry = new SphereGeometry(BALL_RADIUS, 40, 28);
  const golden = (1 + Math.sqrt(5)) / 2;
  const centres: Vector3[] = [];
  for (const a of [-1, 1]) {
    for (const b of [-golden, golden]) {
      for (const [x, y, z] of [
        [0, a, b],
        [a, b, 0],
        [b, 0, a],
      ] as const) {
        centres.push(new Vector3(x, y, z).normalize());
      }
    }
  }
  const at = geometry.getAttribute("position");
  const white = new Color(SCENERY.ball);
  const dark = new Color(SCENERY.ballPatch);
  const colors: number[] = [];
  for (let i = 0; i < at.count; i++) {
    const point = new Vector3().fromBufferAttribute(at, i).normalize();
    colors.push(...(centres.some((c) => c.dot(point) > 0.93) ? dark : white).toArray());
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const ball = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
  ball.castShadow = true;
  return ball;
}

/** How far the net is pushed back after a goal: hit, then swinging to rest. */
export const netGive = (since: number): number =>
  0.42 * smooth(since, 0, 0.12) * Math.exp(-since * 1.8) * (0.75 + 0.25 * Math.cos(since * 14));

/** Moves a ball, turning it as it goes: rolling on the grass, slowly in the air. */
export function rollTo(ball: Mesh, to: Vec): void {
  const next = new Vector3(...to);
  const along = next.clone().sub(ball.position);
  const moved = along.length();
  const axis = new Vector3(0, 1, 0).cross(along.normalize());
  if (moved > 0 && axis.lengthSq() > 0.001) {
    const grounded = to[1] < BALL_RADIUS + 0.01;
    ball.rotateOnWorldAxis(axis.normalize(), (moved / BALL_RADIUS) * (grounded ? 1 : 0.09));
  }
  ball.position.copy(next);
}

/** For the rings and discs that show where and when. `over` draws them over the players. */
export const guideMaterial = (over: boolean): MeshBasicMaterial =>
  new MeshBasicMaterial({
    color: SCENERY.aim,
    toneMapped: false,
    fog: false,
    side: DoubleSide,
    transparent: true,
    depthTest: !over,
  });
