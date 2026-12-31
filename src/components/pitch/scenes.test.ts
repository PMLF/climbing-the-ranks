import type * as Three from "three";
import { Box3, type Camera, Mesh, type Object3D, Raycaster, SphereGeometry, Vector3 } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { kit } from "@/game/clubs/kits";
import { decideAerial, highBall } from "@/game/pitch/aerial";
import { BEST } from "@/game/pitch/header";
import { layItOff } from "@/game/pitch/layoff";
import { meet, wayOfMeeting, type Meeting } from "@/game/pitch/meeting";
import { swingFor } from "@/game/pitch/steady";
import { bestStop, stopBall, stopOf, stoppedPose } from "@/game/pitch/stop";
import { BALL_RADIUS } from "@/game/pitch/strike";
import { MOMENTS, type LayOffHow } from "@/game/moments";
import { createRng, type Rng } from "@/game/rng";
import { finishAt, headerAt, layOffAt } from "@/game/shots";
import type { Prize } from "@/game/honours";
import { AerialScene } from "./AerialScene";
import { CelebrationScene } from "./CelebrationScene";
import type { Figure } from "./Figure";
import { LayOffScene } from "./LayOffScene";
import { castFor } from "./looks";
import { MeetingScene } from "./MeetingScene";
import { buildPitch } from "./scenery";
import { StopScene } from "./StopScene";

const seen = vi.hoisted(() => ({ scene: null as Object3D | null, camera: null as Camera | null }));
vi.mock("three", async (original) => ({
  ...(await original<typeof Three>()),
  // There is nothing to draw on here, but the scene is all that matters.
  WebGLRenderer: class {
    shadowMap = {};
    setPixelRatio() {}
    setSize() {}
    dispose() {}
    render(scene: Object3D, camera: Camera) {
      camera.updateMatrixWorld();
      Object.assign(seen, { scene, camera });
    }
  },
}));

const heard = vi.hoisted(() => [] as string[]);
vi.mock("../sound", () => ({
  hear: (name: string) => heard.push(name),
  react: (name: string) => heard.push(name),
  cheerNow: () => heard.push("goal"),
}));

const films = vi.hoisted(() => [] as { settled: boolean[] }[]);
vi.mock("./Film", () => ({
  Film: class {
    /** Whether the result was shown, each time that changed. */
    settled: boolean[] = [];
    private done!: (video: Blob | null) => void;
    made = new Promise<Blob | null>((done) => (this.done = done));
    constructor() {
      films.push(this);
    }
    add(settled: boolean) {
      if (this.settled.at(-1) !== settled) this.settled.push(settled);
    }
    finish = () => this.done(new Blob());
    stop = () => this.done(null);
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
    // It waits for the player with the ball at the foot or the head, and not on its way.
    expect(Reflect.get(scene, "time")).toBe(0);
    scene.dispose();
  });
});

describe("the ball", () => {
  const cast = castFor(kit("red white solid red"), kit("white blue solid white"), 9, 1);
  const SCREENS = { "a phone": [366, 600], "a small phone": [340, 400], "a desktop": [1000, 600] };
  type Dealt = { events: { onDecide: (input: never) => unknown }; build: Build };
  type Build = (canvas: HTMLCanvasElement, events: never) => Played;
  /** What all of them have in common, as far as this goes. */
  type Played = { aiming?: boolean; begin(): void; dispose(): void } & Partial<
    Pick<MeetingScene, "pull" | "release">
  >;
  const meeting = (on: Meeting, rng: Rng): Dealt => {
    const way = wayOfMeeting(on);
    return {
      events: { onDecide: (tried) => meet(way, tried, rng) },
      build: (canvas, events) => new MeetingScene(canvas, events, way, cast),
    };
  };
  const layOff = (how: LayOffHow, rng: Rng): Dealt => {
    const on = layOffAt({ right: rng.next() * 5 - 2.5, out: 9, ...how }, 4, rng);
    return {
      events: { onDecide: (tried) => layItOff(tried, on, rng) },
      build: (canvas, events) => new LayOffScene(canvas, events, on, cast),
    };
  };
  const right = (rng: Rng) => rng.next() * 3 - 1.5;
  const DEAL: Record<string, (rng: Rng) => Dealt> = {
    header: (rng) => meeting(headerAt({ right: right(rng), out: 7.5 }, 3, rng), rng),
    finish: (rng) =>
      meeting(
        finishAt({ right: right(rng), out: 10 + rng.next() * 7, drops: rng.chance(0.4) }, 4, rng),
        rng,
      ),
    "lay-off with the head": (rng) => layOff({ by: "head" }, rng),
    "lay-off with the foot": (rng) => layOff({ by: "foot" }, rng),
    "lay-off with a man at his back": (rng) => layOff({ by: "foot", held: true }, rng),
    "high ball": (rng) => {
      const spot = { right: right(rng), out: 5 + rng.next() * 3 };
      const on = highBall(
        rng.pick(["head", "catch"] as const),
        spot,
        rng.chance(0.5) ? 1 : -1,
        0.2,
      );
      return {
        events: { onDecide: (at) => decideAerial(at, on, rng) },
        build: (canvas, events) => new AerialScene(canvas, events, on, cast),
      };
    },
  };

  /** Whoever it is about, in the scene. */
  const FIGURES = ["player", "forward"];
  it.each(
    [...Object.keys(DEAL), "stop"].flatMap((what) =>
      Object.entries(SCREENS).map(([screen, size]) => ({ what, screen, size })),
    ),
  )("comes with the player in the picture from the start: $what on $screen", ({ what, size }) => {
    const [width, height] = size;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const rng = createRng(seed * 77);
      const canvas = document.createElement("canvas");
      Object.defineProperties(canvas, {
        clientWidth: { value: width },
        clientHeight: { value: height },
      });
      const events = { onHold() {}, onEnd() {}, onDecide: () => null, onResult() {} };
      const style = (["stand", "throw", "nick", "stay", "round", "front"] as const)[seed - 1]!;
      const spot = { right: right(rng), out: seed > 3 ? 21 : 12 };
      const scene: Played =
        what === "stop"
          ? new StopScene(canvas, events, stopOf(style, spot, seed % 2 ? 1 : -1, 0.17, rng), cast)
          : DEAL[what]!(rng).build(canvas, events as never);
      if (scene.aiming === undefined) scene.begin();
      const time = () => Reflect.get(scene, "time") as number;
      for (let i = 1; i < 200 && !scene.aiming && time() < -0.1; i++) {
        frame(i * 50);
        seen.scene!.updateMatrixWorld(true);
        for (const name of what === "stop" ? FIGURES : ["player"]) {
          const figure =
            (Reflect.get(scene, name) as Figure | undefined) ??
            (Reflect.get(scene, "people") as Record<string, Figure>)[name]!;
          const box = new Box3().setFromObject(figure.group);
          const { x, y, z } = box.getCenter(new Vector3()).project(seen.camera!);
          expect(z).toBeLessThan(1);
          expect(Math.max(Math.abs(x), Math.abs(y)), `${name} at ${time()}`).toBeLessThan(0.95);
        }
      }
      scene.dispose();
    }
  });

  /** Plays it to the end, and says how near the edge of the picture the ball ever was. */
  function furthest({ events, build }: Dealt, [width, height]: number[]): number {
    const canvas = document.createElement("canvas");
    Object.defineProperties(canvas, {
      clientWidth: { value: width },
      clientHeight: { value: height },
    });
    let settled = false;
    const onResult = () => (settled = true);
    const scene = build(canvas, { onHold() {}, onEnd() {}, ...events, onResult } as never);
    if (scene.aiming === undefined) scene.begin();
    let edge = 0;
    for (let i = 1; i < 300 && !settled; i++) {
      frame(i * 60);
      const play = Reflect.get(scene, "play") as { loose?: unknown } | null;
      const time = Reflect.get(scene, "time") as number;
      // What comes off the keeper or the post, or goes over the bar, is another matter.
      if (play && (play.loose || time > 0.3)) break;
      const ball = Reflect.get(scene, "ball") as Object3D;
      const { x, y, z } = ball.getWorldPosition(new Vector3()).project(seen.camera!);
      edge = Math.max(edge, z < 1 ? Math.max(Math.abs(x), Math.abs(y)) : Infinity);
      if (scene.aiming && scene.pull!({ right: 0.05, down: 0.12 })) scene.release!();
    }
    scene.dispose();
    return edge;
  }

  it.each(
    Object.keys(DEAL).flatMap((what) =>
      Object.entries(SCREENS).map(([screen, size]) => ({ what, screen, size })),
    ),
  )("is in the picture from the boot to the player: $what on $screen", ({ what, size }) => {
    for (const seed of [1, 2, 3, 4]) {
      expect(furthest(DEAL[what]!(createRng(seed * 77)), size)).toBeLessThan(0.97);
    }
  });
});

describe("a forward about to shoot", () => {
  it.each(["stand", "throw"] as const)("is in sight on a phone from his feint on: %s", (style) => {
    const canvas = document.createElement("canvas");
    Object.defineProperties(canvas, {
      clientWidth: { value: 366 },
      clientHeight: { value: 600 },
    });
    const cast = castFor(kit("red white solid red"), kit("white blue solid white"), 5, 1);
    for (const side of [1, -1] as const) {
      for (const right of [-4, 0, 4]) {
        const on = {
          ...stopOf(style, { right, out: 13 }, side, 0.17, createRng(right + 9)),
          feints: true,
        };
        let time = -Infinity;
        const onDecide = vi.fn(() => ((time = Infinity), null));
        const scene = new StopScene(canvas, { onDecide } as never, on, cast);
        scene.begin();
        for (let i = 1; i < 200 && time < 0; i++) {
          frame(i * 50);
          time = Reflect.get(scene, "time") as number;
          if (time < bestStop(on) - 0.8 || time > bestStop(on) + 0.1) continue;
          const [x, , z] = stoppedPose(time, on, null).at;
          const hips = new Vector3(...stoppedPose(time, on, null).pose.pelvis);
          const { turn } = stoppedPose(time, on, null);
          hips.applyAxisAngle(new Vector3(0, 1, 0), turn).add(new Vector3(x, 0, z));
          for (const point of [hips, new Vector3(...stopBall(time, on, null))]) {
            const { x: across, y: up } = point.project(seen.camera!);
            expect(Math.abs(across)).toBeLessThan(0.98);
            expect(Math.abs(up)).toBeLessThan(0.9);
          }
        }
        expect(time).toBeGreaterThan(bestStop(on));
        scene.dispose();
      }
    }
  });
});

describe("a ball to meet first time", () => {
  const cast = castFor(kit("red white solid red"), kit("white blue solid white"), 9, 1);

  /** How much of the goal the player stands in front of, from 0 to 1. */
  function hidden(figure: Figure): number {
    seen.scene!.updateMatrixWorld(true);
    const eye = seen.camera!.position;
    let [behind, all] = [0, 0];
    for (let x = -3.5; x < 3.6; x += 0.35) {
      for (let y = 0.15; y < 2.44; y += 0.3) {
        const ray = new Vector3(x, y, 0).sub(eye);
        const caster = new Raycaster(eye, ray.clone().normalize(), 0, ray.length());
        caster.camera = seen.camera!;
        all += 1;
        behind += Number(caster.intersectObject(figure.group, true).length > 0);
      }
    }
    return behind / all;
  }

  const options = MOMENTS.flatMap(({ options }) => options);
  it.each([
    ["a phone", 366, 600],
    ["a small phone", 340, 400],
    ["a desktop", 1000, 600],
  ])("is aimed with the goal in sight, and not the player's back: %s", (_name, width, height) => {
    for (const [i, { header, finish }] of options.entries()) {
      if (!header && !finish) continue;
      const rng = createRng(i);
      const canvas = document.createElement("canvas");
      Object.defineProperties(canvas, {
        clientWidth: { value: width },
        clientHeight: { value: height },
      });
      const on = header ? headerAt(header, 2, rng) : finishAt(finish!, 2, rng);
      const scene = new MeetingScene(canvas, { onHold() {} } as never, wayOfMeeting(on), cast);
      for (let at = 1; at < 200 && !scene.aiming; at++) frame(at * 50);
      frame(30_000);
      expect(scene.aiming).toBe(true);
      expect(hidden(Reflect.get(scene, "player") as Figure)).toBeLessThan(0.13);
      scene.dispose();
    }
  });
});

describe("letting go", () => {
  it("takes how open the circle is at that moment, and says how good it was", () => {
    const canvas = document.createElement("canvas");
    const cast = castFor(kit("red white solid red"), kit("white blue solid white"), 9, 1);
    const way = wayOfMeeting(headerAt({ right: 2, out: 10 }, 2, createRng(4)));
    /** Holds it for this part of the way from one small circle to the next. */
    const after = (part: number) => {
      const onDecide = vi.fn<(input: { first: { loose?: number } }) => null>(() => null);
      const events = { onHold: () => {}, onDecide } as never;
      const scene = new MeetingScene(canvas, events, way, cast);
      let now = 0;
      const pass = () => frame((now += 50));
      while (!scene.aiming) pass();
      expect(scene.pull({ right: 0.2, down: 0.1 })).not.toBeNull();
      const { period } = swingFor(way.chance.unsteady);
      for (let i = 0; i < Math.round((part * period) / 0.05); i++) pass();
      scene.release();
      const { loose } = onDecide.mock.calls[0]![0].first;
      const { timing } = scene;
      scene.dispose();
      return { loose: loose!, timing: timing! };
    };
    const [early, good, late] = [after(0.2), after(0.5), after(0.8)];
    expect(good.loose).toBeLessThan(0.15);
    expect(good.timing.good).toBe(true);
    expect(early.loose).toBeGreaterThan(0.5);
    expect(early.timing).toMatchObject({ good: false });
    expect(early.timing.off).toBeLessThan(0);
    expect(late.timing.off).toBeGreaterThan(0);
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

describe("what is heard", () => {
  const cast = castFor(kit("red white solid red"), kit("white blue solid white"), 9, 1);

  /** Plays shots until one ends like this, and gives back its sounds and those of the replay. */
  function listen<Made>(
    result: string,
    repeat: (scene: MeetingScene) => Made = (scene) => scene.replay() as Made,
    atTheEnd: (ball: Vector3, camera: Camera) => void = () => {},
  ): { first: string[]; again: string[]; made: Made } {
    for (let seed = 1; seed < 200; seed++) {
      const rng = createRng(seed);
      const way = wayOfMeeting(finishAt({ right: 0, out: 12, drops: false }, 4, rng));
      let done = false;
      let ends = "";
      const events = {
        onHold() {},
        onEnd: () => (done = true),
        onResult() {},
        onDecide: (tried: never) => {
          const met = meet(way, tried, rng);
          ends = met?.loose ? "loose" : (met?.play.flight?.result ?? "");
          return met;
        },
      };
      heard.length = 0;
      const scene = new MeetingScene(document.createElement("canvas"), events as never, way, cast);
      scene.begin?.();
      let now = 0;
      const run = () => {
        for (let i = 0; i < 1500 && !done; i++) {
          frame((now += 16));
          if (scene.aiming && scene.pull({ right: (seed % 9) / 20 - 0.2, down: 0.12 })) {
            scene.release();
          }
        }
      };
      run();
      const first = [...heard];
      if (ends === result) {
        heard.length = 0;
        done = false;
        const made = repeat(scene);
        run();
        atTheEnd((Reflect.get(scene, "ball") as Object3D).position, seen.camera!);
        scene.dispose();
        return { first, again: [...heard], made };
      }
      scene.dispose();
    }
    throw new Error(`Never ${result}`);
  }

  it("is a kick and then the crowd, which does not cheer again when it is watched again", () => {
    const { first, again } = listen("goal");
    expect(first).toContain("kick");
    expect(first.filter((name) => name === "goal")).toHaveLength(1);
    expect(first).not.toContain("ooh");
    expect(again).toContain("kick");
    expect(again).not.toContain("goal");
  });

  it("has the crowd again when a video is made of it", async () => {
    const { again, made } = listen("goal", (scene) => scene.film({ caption: "", result: "Goal" }));
    expect(again.filter((name) => name === "goal")).toHaveLength(1);
    expect(await made).toBeInstanceOf(Blob);
    expect(films.at(-1)!.settled).toEqual([false, true]);
  });

  it("makes no video of what is left half way", async () => {
    const { made } = listen("goal", (scene) => {
      const film = scene.film({ caption: "", result: "Goal" });
      scene.reset();
      return film;
    });
    expect(await made).toBeNull();
  });

  it("shows in a replay where the ball ends up", () => {
    listen(
      "goal",
      (scene) => scene.replay(),
      (ball, camera) => {
        const at = ball.clone().project(camera);
        expect(Math.max(Math.abs(at.x), Math.abs(at.y))).toBeLessThan(1);
      },
    );
  });

  it("is a groan when it goes wide", () => {
    const { first } = listen("off target");
    expect(first.filter((name) => name === "ooh")).toHaveLength(1);
    expect(first).not.toContain("goal");
    expect(first).not.toContain("post");
  });

  it("is a kick and then gloves when the keeper stops it", () => {
    const { first, again } = listen("saved");
    expect(first.filter((name) => name === "kick" || name === "save")).toEqual(["kick", "save"]);
    expect(again).toEqual(["kick", "save"]);
  });

  it.each([
    ["catch", "save"],
    ["punch", "save"],
    ["head", "kick"],
  ] as const)("is the right sound for a high ball won: %s", (duty, sound) => {
    const on = highBall(duty, { right: 0, out: 6 }, 1, 0.2);
    let end = Infinity;
    const events = {
      onDecide: () => decideAerial(BEST, on, createRng(1)),
      onResult: () => (end = 0),
      onEnd() {},
    };
    heard.length = 0;
    const scene = new AerialScene(document.createElement("canvas"), events, on, cast);
    scene.begin();
    for (let i = 1; i < 900 && end > 0; i++) {
      frame(i * 16);
      if ((Reflect.get(scene, "time") as number) >= BEST) scene.act(null);
    }
    scene.dispose();
    expect(heard.filter((name) => name === "kick" || name === "save").at(-1)).toBe(sound);
  });
});

describe("what is won", () => {
  const cast = castFor(kit("red white solid red"), kit("red white solid red"), 9, 0);
  const SCREENS = { "a phone": [366, 560], "a small phone": [340, 340], "a desktop": [1000, 520] };
  const PRIZES: Prize[] = ["trophy", "promotion", "ball", "boot"];
  const cases = Object.entries(SCREENS).flatMap(([name, size]) =>
    PRIZES.flatMap((prize) =>
      [true, false].map((leads) => [prize, leads, name, size as [number, number]] as const),
    ),
  );

  it.each(cases)("is in the picture with the player: %s, leads %s, %s", (prize, leads, _, size) => {
    const canvas = document.createElement("canvas");
    Object.defineProperties(canvas, {
      clientWidth: { value: size[0] },
      clientHeight: { value: size[1] },
    });
    const scene = new CelebrationScene(canvas, prize, leads, cast, () => {});
    const player = (Reflect.get(scene, "player") as Figure).group;
    const won = Reflect.get(scene, "prize") as Object3D;
    for (let i = 1; i < 100; i++) {
      frame(i * 100);
      for (const thing of [player, won]) {
        const { min, max } = new Box3().setFromObject(thing);
        for (const y of [min.y, max.y]) {
          const at = new Vector3((min.x + max.x) / 2, y, (min.z + max.z) / 2).project(seen.camera!);
          expect(Math.abs(at.x), `at ${i / 10}`).toBeLessThan(1);
          expect(Math.abs(at.y), `at ${i / 10}`).toBeLessThan(1.02);
        }
      }
    }
    scene.dispose();
  });

  it("is made into a video from the start, which ends though the party goes on", async () => {
    const ended = vi.fn();
    const scene = new CelebrationScene(
      document.createElement("canvas"),
      "trophy",
      true,
      cast,
      ended,
    );
    let now = 0;
    const go = (seconds: number) => {
      for (const until = now + seconds * 1000; now < until;) frame((now += 100));
    };
    go(12);
    expect(ended).not.toHaveBeenCalled();
    const video = scene.film({ caption: "", result: "" });
    go(8);
    expect(ended).not.toHaveBeenCalled();
    go(2);
    expect(await video).toBeInstanceOf(Blob);
    expect(films.at(-1)!.settled).toEqual([false, true]);
    expect(ended).toHaveBeenCalledOnce();

    const left = scene.film({ caption: "", result: "" });
    go(1);
    scene.dispose();
    expect(await left).toBeNull();
  });
});
