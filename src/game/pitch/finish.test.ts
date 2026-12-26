import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { BONES, type Skeleton } from "./body";
import {
  BEST_SWING,
  decideFinish,
  finisherPose,
  LAST_SWING,
  serve,
  servedFrom,
  SERVICE_TIME,
  serviceAt,
  swingTiming,
  type Service,
} from "./finish";
import { toWorld } from "./runners";
import { distance, type Vec } from "./vec";

const WINDOW = 0.24;
const AIM = { x: -2.2, y: 0.8 };
const SERVICES: readonly Service[] = Array.from({ length: 24 }, (_, i) => {
  const rng = createRng(i + 1);
  return serve({ right: rng.next() * 5 - 2.5, out: 7 + rng.next() * 9 }, 1.8, {
    side: i % 2 ? 1 : -1,
    drops: i % 3 === 0,
    heading: rng.next() * 24 - 12,
    phase: rng.next(),
  });
});
const swing = (service: Service, off: number) =>
  decideFinish({ at: BEST_SWING + off, aim: AIM }, WINDOW, service, createRng(4));

describe("a ball to hit first time", () => {
  it("comes from the side to where it can be met, without a jump", () => {
    for (const service of SERVICES) {
      expect(distance(serviceAt(-SERVICE_TIME - 1, service), servedFrom(service))).toBeLessThan(
        0.01,
      );
      expect(distance(serviceAt(0, service), service.chance.spot)).toBeLessThan(0.01);
      let last = serviceAt(-SERVICE_TIME, service);
      for (let time = -SERVICE_TIME; time < 2; time += 1 / 60) {
        const at = serviceAt(time, service);
        expect(distance(at, last) * 60).toBeLessThan(19);
        last = at;
      }
    }
  });

  it("is met cleanly in the window, badly just outside it and missed further away", () => {
    for (const service of SERVICES) {
      for (const side of [-1, 1]) {
        expect(swing(service, side * 0.1).met).toBe("cleanly");
        expect(swing(service, side * 0.18).met).toBe("badly");
        expect(swing(service, side * 0.3).met).toBe("missed");
      }
      expect(decideFinish(null, WINDOW, service, createRng(1)).at).toBeNull();
      const late = { at: LAST_SWING + 0.01, aim: AIM };
      expect(decideFinish(late, WINDOW, service, createRng(1)).at).toBeNull();
    }
  });

  it("is shown honestly: the circle is full exactly when it would be clean", () => {
    for (let time = -1.4; time < LAST_SWING; time += 0.013) {
      const clean = swing(SERVICES[0]!, time - BEST_SWING).met === "cleanly";
      expect(swingTiming(time, WINDOW) === 1).toBe(clean);
    }
  });

  it("puts a boot on the ball whenever it is met, from any run", () => {
    for (const service of SERVICES) {
      for (const off of [-0.2, -0.1, 0, 0.1, 0.2]) {
        const finish = swing(service, off);
        const { ankles } = finisherPose(0, service, finish);
        const near = Math.min(
          ...ankles.map((ankle) => distance(toWorld(service.line, ankle), service.chance.spot)),
        );
        expect(near).toBeLessThan(0.4);
      }
    }
  });

  it("moves without falling apart, met or missed", () => {
    const bones = (s: Skeleton) =>
      ([0, 1] as const).flatMap((i) => [
        [distance(s.hips[i], s.knees[i]), BONES.thigh],
        [distance(s.knees[i], s.ankles[i]), BONES.shin],
      ]);
    const speed = (a: Vec, b: Vec) => distance(a, b) * 120;
    for (const service of SERVICES.slice(0, 8)) {
      for (const off of [-0.6, 0, 0.3]) {
        const finish = swing(service, off);
        let last = finisherPose(-2.4, service, finish);
        for (let time = -2.4; time < 1.5; time += 1 / 120) {
          const now = finisherPose(time, service, finish);
          for (const [length, bone] of bones(now)) expect(length).toBeCloseTo(bone!, 5);
          expect(speed(now.pelvis, last.pelvis), `hips ${time}`).toBeLessThan(9);
          last = now;
        }
      }
    }
  });
});
