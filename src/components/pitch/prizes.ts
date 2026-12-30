import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
} from "three";
import { PRIZES } from "./looks";

/** What is lifted. Each stands on its own underside, facing +z. Nobody's real prizes. */

const metal = (color: string = PRIZES.gold) =>
  new MeshStandardMaterial({ color, emissive: PRIZES.glow, metalness: 0.45, roughness: 0.26 });
const plain = (color: string) => new MeshStandardMaterial({ color, roughness: 0.6 });

function put(
  group: Group,
  geometry: BufferGeometry,
  material: MeshStandardMaterial,
  [x, y, z]: readonly [number, number, number] = [0, 0, 0],
): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

/** A tall cup with two handles, and ribbons in the colours of the club. */
export function buildCup(colors: readonly [string, string]): Group {
  const cup = new Group();
  put(cup, new CylinderGeometry(0.1, 0.115, 0.12, 28), plain(PRIZES.wood), [0, 0.06, 0]);
  const side = [
    [0, 0.12],
    [0.085, 0.12],
    [0.075, 0.15],
    [0.03, 0.19],
    [0.028, 0.25],
    [0.05, 0.27],
    [0.12, 0.34],
    [0.155, 0.44],
    [0.16, 0.56],
    [0.18, 0.62],
    [0.165, 0.62],
    [0.14, 0.5],
    [0, 0.36],
  ].map(([x, y]) => new Vector2(x, y));
  put(cup, new LatheGeometry(side, 36), metal());
  const handle = new TorusGeometry(0.085, 0.014, 10, 24, Math.PI * 1.25);
  for (const way of [-1, 1] as const) {
    const mesh = put(cup, handle, metal(), [way * 0.165, 0.46, 0]);
    mesh.rotation.set(0, way === 1 ? 0 : Math.PI, -Math.PI * 0.62);
    const ribbon = put(cup, new BoxGeometry(0.035, 0.3, 0.008), plain(colors[way === 1 ? 0 : 1]), [
      way * 0.235,
      0.33,
      0.02,
    ]);
    ribbon.rotation.z = way * 0.12;
  }
  return cup;
}

const foot = (group: Group) => {
  put(group, new CylinderGeometry(0.115, 0.13, 0.1, 28), plain(PRIZES.wood), [0, 0.05, 0]);
  put(group, new CylinderGeometry(0.06, 0.1, 0.05, 28), metal(PRIZES.dark), [0, 0.125, 0]);
};

/** The best player in the world gets a ball of gold. */
export function buildGoldenBall(): Group {
  const prize = new Group();
  foot(prize);
  put(prize, new IcosahedronGeometry(0.165, 5), metal(), [0, 0.3, 0]);
  // The patches of a ball, just proud of it.
  const golden = (1 + Math.sqrt(5)) / 2;
  const patch = new CylinderGeometry(0.052, 0.056, 0.012, 5);
  for (const a of [-1, 1]) {
    for (const b of [-golden, golden]) {
      for (const at of [new Vector2(a, b)]) {
        for (const [x, y, z] of [
          [0, at.x, at.y],
          [at.x, at.y, 0],
          [at.y, 0, at.x],
        ] as const) {
          const far = 0.162 / Math.hypot(x, y, z);
          const mesh = put(prize, patch, metal(PRIZES.dark), [x * far, 0.3 + y * far, z * far]);
          mesh.lookAt(x * 9, 0.3 + y * 9, z * 9);
          mesh.rotateX(Math.PI / 2);
        }
      }
    }
  }
  return prize;
}

/** The one who scored the most gets a boot of gold. */
export function buildGoldenBoot(): Group {
  const prize = new Group();
  foot(prize);
  const outline = new Shape();
  outline.moveTo(-0.15, 0.03);
  outline.lineTo(0.1, 0.03);
  outline.bezierCurveTo(0.19, 0.03, 0.2, 0.085, 0.15, 0.105);
  outline.bezierCurveTo(0.08, 0.13, 0.03, 0.16, -0.01, 0.225);
  outline.bezierCurveTo(-0.05, 0.2, -0.1, 0.2, -0.145, 0.235);
  outline.bezierCurveTo(-0.17, 0.17, -0.17, 0.09, -0.15, 0.03);
  const upper = new ExtrudeGeometry(outline, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSize: 0.022,
    bevelThickness: 0.028,
    bevelSegments: 5,
    curveSegments: 14,
  });
  upper.translate(0, 0.17, -0.025);
  put(prize, upper, metal());
  put(prize, new BoxGeometry(0.33, 0.018, 0.1), metal(PRIZES.dark), [0.012, 0.186, 0]);
  const stud = new CylinderGeometry(0.011, 0.015, 0.03, 10);
  for (const [x, z] of [
    [-0.11, 0.03],
    [-0.11, -0.03],
    [0.06, 0.035],
    [0.06, -0.035],
    [0.12, 0.02],
    [0.12, -0.02],
  ] as const)
    put(prize, stud, metal(PRIZES.dark), [x, 0.165, z]);
  // Laces across the front of it.
  for (let i = 0; i < 4; i++) {
    const lace = put(prize, new BoxGeometry(0.008, 0.012, 0.085), metal(PRIZES.dark), [
      0.018 + i * 0.026,
      0.378 - i * 0.021,
      0,
    ]);
    lace.rotation.z = -0.7;
  }
  return prize;
}

/** Steps for a team: the first is for those who lift the trophy. */
export const STEP = 0.24;
export function buildSteps(): Group {
  const steps = new Group();
  for (const [i, [width, deep, z]] of (
    [
      [6, 1.3, 0],
      [6, 0.8, -1.05],
      [6, 0.8, -1.85],
    ] as const
  ).entries()) {
    const tall = STEP * (i + 1);
    const step = put(steps, new BoxGeometry(width, tall, deep), plain(PRIZES.steps), [
      0,
      tall / 2,
      z,
    ]);
    step.receiveShadow = true;
    const edge = new BoxGeometry(width + 0.02, 0.05, 0.03);
    put(steps, edge, metal(PRIZES.dark), [0, tall - 0.025, z + deep / 2]);
  }
  return steps;
}

/** Something for a prize to wait on, thin enough to see who stands behind it. */
export function buildPlinth(tall: number): Group {
  const plinth = new Group();
  put(plinth, new CylinderGeometry(0.17, 0.19, 0.05, 28), plain(PRIZES.stand), [0, 0.025, 0]);
  put(plinth, new CylinderGeometry(0.028, 0.028, tall, 14), metal(PRIZES.dark), [0, tall / 2, 0]);
  put(plinth, new CylinderGeometry(0.17, 0.15, 0.04, 28), plain(PRIZES.stand), [0, tall - 0.02, 0]);
  return plinth;
}

/** A scarf in two colours, held tight. */
export function buildScarf([one, two]: readonly [string, string]): Group {
  const scarf = new Group();
  const PARTS = 9;
  const width = 1 / PARTS;
  for (let i = 0; i < PARTS; i++) {
    const cloth = new BoxGeometry(width, 0.22, 0.02);
    put(scarf, cloth, plain(i % 2 ? two : one), [(i - (PARTS - 1) / 2) * width, 0, 0]);
  }
  return scarf;
}
