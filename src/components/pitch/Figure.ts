import { readableOn } from "../colors";
import {
  BoxGeometry,
  CanvasTexture,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BONES, type Skeleton } from "@/game/pitch/body";
import type { KitPattern } from "@/game/clubs/kits";
import type { Vec } from "@/game/pitch/vec";

/** Also the numbers on a training vest. */
const EYES = "#1b1512";

export interface Look {
  shirt: string;
  trim: string;
  shorts: string;
  socks: string;
  /** The second colour of socks with hoops. */
  sockHoops?: string;
  skin: string;
  hair: string;
  boots: string;
  /** How the shirt uses its second colour. Without one it has a stripe across the chest. */
  pattern?: KitPattern;
  /** Goalkeepers wear long sleeves and gloves. */
  gloves?: string;
  /** The colour of a training vest worn over the shirt. */
  bib?: string;
}

/** Makes the top wider than the bottom, for a chest above a waist. */
function taper(geometry: BufferGeometry, amount: number, height: number): BufferGeometry {
  const at = geometry.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const factor = 1 + (amount * at.getY(i)) / (height / 2);
    at.setXYZ(i, at.getX(i) * factor, at.getY(i), at.getZ(i) * factor);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const box = (width: number, height: number, depth: number, radius: number) =>
  new RoundedBoxGeometry(width, height, depth, 3, radius);

/** Something drawn once onto a small square picture. */
function picture(draw: (pen: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext("2d");
  if (pen) draw(pen);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The parts of a shirt in its second colour, as x, y, width and height out of 128. */
const PATCHES: Partial<Record<KitPattern, [number, number, number, number][]>> = {
  stripes: [12, 44, 76, 108].map((x) => [x, 0, 16, 128]),
  hoops: [12, 44, 76, 108].map((y) => [0, y, 128, 16]),
  halves: [[64, 0, 64, 128]],
  quarters: [
    [64, 0, 64, 64],
    [0, 64, 64, 64],
  ],
  centre: [[46, 0, 36, 128]],
  band: [[0, 44, 128, 26]],
};

const shirtPicture = (look: Look) =>
  picture((pen) => {
    pen.fillStyle = look.shirt;
    pen.fillRect(0, 0, 128, 128);
    pen.fillStyle = look.trim;
    for (const patch of PATCHES[look.pattern!] ?? []) pen.fillRect(...patch);
    if (look.pattern === "sash") {
      pen.moveTo(0, 0);
      pen.lineTo(34, 0);
      pen.lineTo(128, 94);
      pen.lineTo(128, 128);
      pen.fill();
    }
  });

const sockPicture = (socks: string, hoops: string) =>
  picture((pen) => {
    pen.fillStyle = socks;
    pen.fillRect(0, 0, 128, 128);
    pen.fillStyle = hoops;
    for (const y of [16, 48, 80, 112]) pen.fillRect(0, y, 128, 16);
  });

/** A shirt number, on a plain patch where the shirt has a pattern. */
const numberPicture = (number: number, color: string, behind: string | null) =>
  picture((pen) => {
    // Centred by what is drawn, not by the line of text it would stand on, and as big as fits.
    const text = String(number);
    pen.font = "800 100px system-ui, sans-serif";
    const drawn = pen.measureText(text);
    const [left, right] = [drawn.actualBoundingBoxLeft, drawn.actualBoundingBoxRight];
    const [above, below] = [drawn.actualBoundingBoxAscent, drawn.actualBoundingBoxDescent];
    const size = Math.min(116 / (left + right), 86 / (above + below));
    if (behind) {
      const [width, height] = [(left + right) * size + 12, (above + below) * size + 16];
      pen.fillStyle = behind;
      pen.fillRect(64 - width / 2, 64 - height / 2, width, height);
    }
    pen.translate(64, 64);
    pen.scale(size, size);
    pen.fillStyle = color;
    pen.fillText(text, (left - right) / 2, (above - below) / 2);
  });

/** A footballer built from rounded blocks and posed joint by joint. */
export class Figure {
  readonly group = new Group();
  private readonly geometries = new Set<BufferGeometry>();
  private readonly materials: MeshStandardMaterial[] = [];
  private readonly parts: Record<string, Mesh> = {};
  private readonly pictures: CanvasTexture[] = [];

  constructor(look: Look, number?: number) {
    const material = (color: string) => {
      const made = new MeshStandardMaterial({ color, roughness: 0.82 });
      this.materials.push(made);
      return made;
    };
    const shirt = material(look.shirt);
    const trim = material(look.trim);
    const shorts = material(look.shorts);
    const socks = material(look.sockHoops ? "#ffffff" : look.socks);
    if (look.sockHoops) {
      socks.map = sockPicture(look.socks, look.sockHoops);
      this.pictures.push(socks.map as CanvasTexture);
    }
    const skin = material(look.skin);
    const hair = material(look.hair);
    const boots = material(look.boots);
    const eyes = material(EYES);
    const hands = look.gloves ? material(look.gloves) : skin;

    const { pattern } = look;
    const patterned = pattern !== undefined && (pattern in PATCHES || pattern === "sash");
    const torso = patterned ? material("#ffffff") : shirt;
    if (patterned) {
      torso.map = shirtPicture(look);
      this.pictures.push(torso.map as CanvasTexture);
    }
    this.part("torso", taper(box(0.44, 0.58, 0.26, 0.09), 0.12, 0.58), torso);
    // A vest hangs loose, so it is a little bigger than the shirt and hides its stripe.
    if (look.bib)
      this.part("bib", taper(box(0.485, 0.5, 0.305, 0.09), 0.1, 0.5), material(look.bib));
    else if (!pattern) this.part("band", taper(box(0.485, 0.085, 0.2, 0.04), 0.02, 0.085), trim);
    this.part("hips", box(0.39, 0.25, 0.26, 0.08), shorts);
    this.part("neck", box(0.13, 0.2, 0.13, 0.05), skin);
    this.part("head", box(0.27, 0.32, 0.29, 0.085), skin);
    this.part("hair", box(0.294, 0.18, 0.296, 0.075), hair);
    if (number !== undefined) {
      const print = material("#ffffff");
      const map = look.bib
        ? numberPicture(number, EYES, null)
        : numberPicture(number, readableOn(look.shirt), patterned ? look.shirt : null);
      this.pictures.push(map);
      Object.assign(print, { map, transparent: true });
      this.part("number", new PlaneGeometry(0.32, 0.32), print);
      this.parts.number!.castShadow = false;
    }
    const eye = new BoxGeometry(0.026, 0.04, 0.014);
    const upperArm = box(0.115, BONES.upperArm + 0.08, 0.115, 0.05);
    const sleeve = box(0.155, BONES.upperArm * 0.74 + 0.05, 0.155, 0.06);
    const foreArm = box(0.095, BONES.foreArm + 0.05, 0.095, 0.045);
    const hand = look.gloves ? box(0.14, 0.16, 0.1, 0.045) : box(0.1, 0.12, 0.09, 0.043);
    const thigh = box(0.155, BONES.thigh + 0.08, 0.155, 0.065);
    const shortsLeg = box(0.2, BONES.thigh * 0.62 + 0.06, 0.21, 0.07);
    const knee = new SphereGeometry(0.074, 14, 10);
    const shin = box(0.125, BONES.shin * 0.82, 0.13, 0.055);
    const boot = box(0.105, 0.09, 0.26, 0.04);
    for (const side of ["L", "R"]) {
      this.part(`eye${side}`, eye, eyes);
      this.part(`upperArm${side}`, upperArm, look.gloves ? shirt : skin);
      const contrast = pattern === "sleeves" || (pattern === "halves" && side === "L");
      this.part(`sleeve${side}`, sleeve, contrast ? trim : shirt);
      this.part(`foreArm${side}`, foreArm, look.gloves ? shirt : skin);
      this.part(`hand${side}`, hand, hands);
      this.part(`thigh${side}`, thigh, skin);
      this.part(`shorts${side}`, shortsLeg, shorts);
      this.part(`knee${side}`, knee, skin);
      this.part(`shin${side}`, shin, socks);
      this.part(`boot${side}`, boot, boots);
    }
  }

  private part(name: string, geometry: BufferGeometry, material: MeshStandardMaterial): void {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    this.geometries.add(geometry);
    this.parts[name] = mesh;
    this.group.add(mesh);
  }

  /** Puts a part at `centre` with its height along `y` and its front towards `front`. */
  private set(name: string, centre: Vector3, y: Vector3, front: Vector3): void {
    const up = y.clone().normalize();
    const x = new Vector3().crossVectors(up, front).normalize();
    const z = new Vector3().crossVectors(x, up);
    const mesh = this.parts[name]!;
    mesh.matrix.copy(new Matrix4().makeBasis(x, up, z)).setPosition(centre);
    mesh.matrixWorldNeedsUpdate = true;
  }

  /** How it stands now. */
  posed: Skeleton | null = null;

  pose(skeleton: Skeleton): void {
    this.posed = skeleton;
    const v = (p: Vec) => new Vector3(p[0], p[1], p[2]);
    const between = (a: Vector3, b: Vector3, t: number) => a.clone().lerp(b, t);
    const pelvis = v(skeleton.pelvis);
    const chest = v(skeleton.chest);
    const up = v(skeleton.up);
    const chestFront = up.clone().cross(v(skeleton.chestRight));
    const hipFront = new Vector3(0, 1, 0).cross(v(skeleton.hipRight)).normalize();

    this.set("torso", between(pelvis, chest, 0.6), up, chestFront);
    if (this.parts.bib) this.set("bib", between(pelvis, chest, 0.6), up, chestFront);
    // Across the front only: the back is for the number.
    if (this.parts.band) {
      const front = between(pelvis, chest, 0.78).addScaledVector(chestFront, 0.045);
      this.set("band", front, up, chestFront);
    }
    if (this.parts.number) {
      const back = between(pelvis, chest, 0.62).addScaledVector(
        chestFront,
        this.parts.bib ? -0.158 : -0.136,
      );
      this.set("number", back, up, chestFront.clone().negate());
    }
    this.set("hips", pelvis, v(skeleton.hipRight).cross(hipFront).negate(), hipFront);
    const head = v(skeleton.head);
    const neck = v(skeleton.neck);
    this.set("neck", between(neck, chest, 0.35), up, chestFront);
    const look = v(skeleton.look);
    const headUp = up.clone().lerp(new Vector3(0, 1, 0), 0.5);
    const headX = headUp.clone().cross(look).normalize();
    const headY = look.clone().cross(headX);
    const onHead = (x: number, y: number, z: number) =>
      head.clone().addScaledVector(headX, x).addScaledVector(headY, y).addScaledVector(look, z);
    this.set("head", head, headY, look);
    this.set("hair", onHead(0, 0.085, -0.022), headY, look);
    this.set("eyeL", onHead(0.055, 0.005, 0.143), headY, look);
    this.set("eyeR", onHead(-0.055, 0.005, 0.143), headY, look);

    (["L", "R"] as const).forEach((side, i) => {
      const index = i as 0 | 1;
      const shoulder = v(skeleton.shoulders[index]);
      const elbow = v(skeleton.elbows[index]);
      const hand = v(skeleton.hands[index]);
      const upper = elbow.clone().sub(shoulder);
      const fore = hand.clone().sub(elbow);
      this.set(`upperArm${side}`, between(shoulder, elbow, 0.5), upper, chestFront);
      this.set(`sleeve${side}`, between(shoulder, elbow, 0.34), upper, chestFront);
      this.set(`foreArm${side}`, between(elbow, hand, 0.5), fore, up);
      this.set(`hand${side}`, between(elbow, hand, 1.08), fore, up);

      const hip = v(skeleton.hips[index]);
      const knee = v(skeleton.knees[index]);
      const ankle = v(skeleton.ankles[index]);
      const toe = v(skeleton.toes[index]);
      const thigh = knee.clone().sub(hip);
      const shin = ankle.clone().sub(knee);
      const front = hipFront.clone().addScaledVector(toe, 0.6);
      this.set(`thigh${side}`, between(hip, knee, 0.5), thigh, front);
      this.set(`shorts${side}`, between(hip, knee, 0.31), thigh, front);
      this.set(`knee${side}`, knee, thigh, front);
      this.set(`shin${side}`, between(knee, ankle, 0.56), shin, toe);
      const sole = shin.clone().normalize();
      const down = sole.addScaledVector(toe, -sole.dot(toe)).normalize();
      this.set(
        `boot${side}`,
        ankle.clone().addScaledVector(toe, 0.055).addScaledVector(down, 0.035),
        down.negate(),
        toe,
      );
    });
  }

  dispose(): void {
    this.geometries.forEach((geometry) => geometry.dispose());
    this.pictures.forEach((made) => made.dispose());
    this.materials.forEach((material) => material.dispose());
  }
}
