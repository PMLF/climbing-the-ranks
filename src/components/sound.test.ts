import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type * as Sound from "./sound";

/** Whatever was started, by the name of its file. */
let started: string[] = [];
class FakeAudio {
  state = "suspended";
  currentTime = 0;
  destination = {};
  resume = vi.fn(async () => void (this.state = "running"));
  suspend = vi.fn(async () => void (this.state = "suspended"));
  decodeAudioData = async (data: unknown) => data;
  createGain = () => ({
    gain: { value: 0, setTargetAtTime: vi.fn() },
    connect: (to: unknown) => to,
  });
  createMediaStreamDestination = () => ({ stream: { getAudioTracks: () => ["track"] } });
  createBufferSource = () => {
    const source = {
      buffer: "",
      connect: (to: unknown) => to,
      start: () => void started.push(source.buffer),
    };
    return source;
  };
}

const settle = () => new Promise((done) => setTimeout(done, 0));
let sound: typeof Sound;
beforeEach(async () => {
  started = [];
  window.localStorage.clear();
  vi.resetModules();
  vi.stubGlobal("AudioContext", FakeAudio);
  vi.stubGlobal("fetch", async (url: string) => ({
    ok: true,
    arrayBuffer: async () => /(\w+)\.mp3$/.exec(url)![1],
  }));
  sound = await import("./sound");
});
afterEach(() => vi.unstubAllGlobals());

it("says nothing before anything was pressed, and nothing once it is off", async () => {
  sound.hear("kick");
  await settle();
  expect(started).toEqual([]);
  sound.wakeSound();
  sound.hear("kick");
  await settle();
  expect(started).toEqual(["kick"]);
  sound.setSound(false);
  sound.hear("kick");
  await settle();
  expect(started).toEqual(["kick"]);
  expect(sound.soundIsOn()).toBe(false);
});

it("can be put in a video, but only while it is on", async () => {
  expect(sound.soundTrack()).toBeNull();
  sound.wakeSound();
  await settle();
  expect(sound.soundTrack()!.track).toBe("track");
  sound.setSound(false);
  await settle();
  expect(sound.soundTrack()).toBeNull();
});

it("has a crowd only at a match", async () => {
  sound.wakeSound();
  sound.react("ooh");
  await settle();
  expect(started).toEqual([]);
  sound.setCrowd(0.5);
  await settle();
  sound.react("ooh");
  await settle();
  expect(started).toEqual(["crowd", "ooh"]);
});

it("cheers a goal once, though it is seen and then told", async () => {
  sound.wakeSound();
  sound.setCrowd(1);
  sound.cheerNow();
  await settle();
  sound.cheerTold(1);
  await settle();
  expect(started.filter((name) => name === "goal")).toHaveLength(1);
  sound.cheerTold(1);
  await settle();
  expect(started.filter((name) => name === "goal")).toHaveLength(2);
});

it("goes on in silence when a file cannot be had", async () => {
  vi.stubGlobal("fetch", async () => ({ ok: false }));
  sound.wakeSound();
  sound.hear("post");
  await settle();
  expect(started).toEqual([]);
});
