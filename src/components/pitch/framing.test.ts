import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { Vec } from "@/game/pitch/vec";
import { framed, keptIn, type CameraShot } from "./framing";

const FOV = 40;
const lensFor = (aspect: number) => {
  const up = Math.tan((FOV * Math.PI) / 360);
  return { right: up * aspect, up };
};

/** Where on the picture a point is, by the camera that draws it: the edges are at 1. */
function seenBy({ from, at }: CameraShot, aspect: number, point: Vec) {
  const camera = new PerspectiveCamera(FOV, aspect);
  camera.position.set(...from);
  camera.lookAt(...at);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  const { x, y, z } = new Vector3(...point).project(camera);
  return { edge: Math.max(Math.abs(x), Math.abs(y)), ahead: z < 1 };
}

const POINTS: Vec[] = [
  [-3.66, 0, 0],
  [3.66, 2.44, 0],
  [9, 3, 6],
  [0, 0, 11],
];

describe.each([0.61, 1, 1.7])("on a screen shaped %d to 1", (aspect) => {
  it.each([
    { turn: 0, down: 0.2 },
    { turn: 1.35, down: 0.2 },
    { turn: -0.4, down: 0.6 },
  ])("has everything in the picture, and is no further away than it takes: %o", (look) => {
    const shot = framed(POINTS, look, lensFor(aspect));
    const seen = POINTS.map((point) => seenBy(shot, aspect, point));
    expect(seen.every(({ ahead }) => ahead)).toBe(true);
    const furthest = Math.max(...seen.map(({ edge }) => edge));
    expect(furthest).toBeLessThanOrEqual(0.861);
    expect(furthest).toBeGreaterThan(0.85);
  });

  const shot: CameraShot = { from: [0, 3, 20], at: [0, 1, 0] };

  it("leaves a picture alone that has the ball in it", () => {
    expect(keptIn(shot, [1, 1, 5], lensFor(aspect))).toEqual(shot);
  });

  it.each<Vec>([
    [15, 1, 5],
    [-20, 1, 18],
    [2, 1, 30],
    [0, 14, 5],
  ])("turns to a ball that would be out of it: %d, %d, %d", (...ball) => {
    const turned = keptIn(shot, ball, lensFor(aspect));
    expect(turned.from).toEqual(shot.from);
    const { edge, ahead } = seenBy(turned, aspect, ball);
    expect(ahead).toBe(true);
    expect(edge).toBeLessThan(0.95);
    expect(edge).toBeGreaterThan(0.75);
  });
});
