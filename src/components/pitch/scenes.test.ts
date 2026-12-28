import type * as Three from "three";
import { Box3, Mesh, type Object3D, SphereGeometry } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { kit } from "@/game/clubs/kits";
import { wayOfMeeting } from "@/game/pitch/meeting";
import { BALL_RADIUS } from "@/game/pitch/strike";
import { createRng } from "@/game/rng";
import { finishAt, headerAt, layOffAt } from "@/game/shots";
import { LayOffScene } from "./LayOffScene";
import { castFor } from "./looks";
import { MeetingScene } from "./MeetingScene";
import { buildPitch } from "./scenery";

const seen = vi.hoisted(() => ({ scene: null as Object3D | null }));
vi.mock("three", async (original) => ({
  ...(await original<typeof Three>()),
  // There is nothing to draw on here, but the scene is all that matters.
  WebGLRenderer: class {
    shadowMap = {};
    setPixelRatio() {}
    setSize() {}
    dispose() {}
    render(scene: Object3D) {
      seen.scene = scene;
    }
  },
}));

let frame: FrameRequestCallback = () => {};
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("requestAnimationFrame", (next: FrameRequestCallback) => ((frame = next), 1));
  vi.stubGlobal("cancelAnimationFrame", () => {});
});
afterEach(() => vi.unstubAllGlobals());

function ballsInSight(): number {
  let balls = 0;
  seen.scene!.traverseVisible((thing) => {
    if (!(thing instanceof Mesh) || !(thing.geometry instanceof SphereGeometry)) return;
    if (thing.geometry.parameters.radius === BALL_RADIUS) balls++;
  });
  return balls;
}

describe("a ball that is still on its way", () => {
  const cast = castFor(kit("red white solid red"), kit("white blue solid white"), 9, 1);
  const canvas = document.createElement("canvas");
  const at = { right: 2, out: 10 };
  const rng = () => createRng(4);
  const make = {
    header: (events: never) =>
      new MeetingScene(canvas, events, wayOfMeeting(headerAt(at, 2, rng())), cast),
    finish: (events: never) =>
      new MeetingScene(
        canvas,
        events,
        wayOfMeeting(finishAt({ ...at, drops: false }, 2, rng())),
        cast,
      ),
    "lay-off": (events: never) =>
      new LayOffScene(canvas, events, layOffAt({ ...at, by: "foot" }, 2, rng()), cast),
  };

  it.each(Object.entries(make))("is the only one in the picture: %s", (_name, build) => {
    const onHold = vi.fn();
    const scene = build({ onHold } as never);
    for (let i = 1; i < 400 && !scene.aiming; i++) {
      frame(i * 50);
      expect(ballsInSight()).toBe(1);
    }
    frame(30_000);
    expect(onHold).toHaveBeenCalled();
    expect(ballsInSight()).toBe(1);
    scene.dispose();
  });
});

describe("the pitch", () => {
  it("has a line along each side, from the corner past the halfway line, and one across", () => {
    const lines = buildPitch()
      .children.map((mesh) => new Box3().setFromObject(mesh))
      .filter(({ min }) => min.y > 0.001);
    for (const side of [-34, 34]) {
      const along = lines.filter(({ min, max }) => min.x < side && max.x > side && max.z > 60);
      expect(along).toHaveLength(1);
      expect(along[0]!.min.z).toBeLessThanOrEqual(0);
    }
    expect(lines.some(({ min, max }) => min.z < 52.5 && max.z > 52.5 && max.x - min.x > 67)).toBe(
      true,
    );
  });
});
