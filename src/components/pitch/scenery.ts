import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from "three";
import { GOAL } from "@/game/pitch/ball";
import { BALL_RADIUS } from "@/game/pitch/strike";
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

export function buildPitch(): Group {
  const pitch = new Group();
  const [dark, light] = SCENERY.grass;
  const STRIPE = 5.5;
  for (let i = -2; i < 9; i++) {
    pitch.add(ground(90, STRIPE, 0, (i + 0.5) * STRIPE, 0, i % 2 === 0 ? dark : light));
  }
  const line = (width: number, depth: number, x: number, z: number) =>
    pitch.add(ground(width, depth, x, z, 0.006, SCENERY.line));
  const W = 0.12;
  line(68, W, 0, 0);
  for (const [half, depth] of [
    [20.16, 16.5],
    [9.16, 5.5],
  ] as const) {
    line(half * 2 + W, W, 0, depth);
    line(W, depth, -half, depth / 2);
    line(W, depth, half, depth / 2);
  }
  const ring = (geometry: RingGeometry) => {
    const mesh = new Mesh(geometry, flat(SCENERY.line));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 0.006, 11);
    mesh.receiveShadow = true;
    pitch.add(mesh);
  };
  ring(new RingGeometry(0, 0.11, 20));
  // Only the part of the circle outside the penalty area is marked.
  const edge = Math.acos(5.5 / 9.15);
  ring(new RingGeometry(9.09, 9.21, 48, 1, -Math.PI / 2 - edge, edge * 2));
  return pitch;
}

export function buildGoal(): Group {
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

  const threads: number[] = [];
  const thread = (...points: [number, number, number][]) => {
    for (let i = 1; i < points.length; i++) threads.push(...points[i - 1]!, ...points[i]!);
  };
  const roof = 0.7;
  const at = (x: number, t: number): [number, number, number] => [
    x,
    height * (1 - t),
    -roof - (depth - roof) * t,
  ];
  const GAP = 0.2;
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
  net.setAttribute("position", new Float32BufferAttribute(threads, 3));
  goal.add(
    new LineSegments(
      net,
      new LineBasicMaterial({ color: SCENERY.net, transparent: true, opacity: 0.55 }),
    ),
  );
  return goal;
}

export function buildStand(): Group {
  const stand = new Group();
  const BOARD = 4;
  for (let i = -10; i < 10; i++) {
    const color = SCENERY.boards[(i + 20) % SCENERY.boards.length]!;
    const board = new Mesh(new BoxGeometry(BOARD - 0.06, 0.9, 0.1), flat(color));
    board.position.set((i + 0.5) * BOARD, 0.45, -5.5);
    stand.add(board);
  }
  const ROWS = 8;
  const places: { x: number; y: number; z: number }[] = [];
  const rng = createRng(12);
  for (let row = 0; row < ROWS; row++) {
    const top = 1.1 + row * 0.62;
    const z = -8 - row * 0.95;
    const terrace = new Mesh(new BoxGeometry(90, top, 0.95), flat(SCENERY.stand));
    terrace.position.set(0, top / 2, z);
    stand.add(terrace);
    for (let x = -42; x < 42; x += 0.72) {
      if (rng.chance(0.86)) places.push({ x: x + rng.next() * 0.2, y: top, z });
    }
  }
  const bodies = new InstancedMesh(
    new BoxGeometry(0.42, 0.62, 0.3),
    flat("#ffffff"),
    places.length,
  );
  const heads = new InstancedMesh(
    new BoxGeometry(0.23, 0.26, 0.23),
    flat("#ffffff"),
    places.length,
  );
  places.forEach(({ x, y, z }, i) => {
    bodies.setMatrixAt(i, new Matrix4().makeTranslation(x, y + 0.31, z));
    heads.setMatrixAt(i, new Matrix4().makeTranslation(x, y + 0.77, z));
    bodies.setColorAt(i, new Color(rng.pick(SCENERY.crowd)));
    heads.setColorAt(i, new Color(rng.pick(SCENERY.faces)));
  });
  stand.add(bodies, heads);
  return stand;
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
