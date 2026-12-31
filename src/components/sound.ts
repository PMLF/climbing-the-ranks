import { readSound, SOUNDS, type SoundName } from "./soundFiles";

/**
 * What is heard on the pitch. Browsers only allow sound after the player has pressed something, so
 * nothing starts before `wakeSound`. Whatever fails here is silent: nothing is said by sound alone.
 */

const KEY = "climbing-the-ranks:sound";
/** How loud each is next to the others. */
const VOLUME: Record<SoundName, number> = {
  crowd: 0.7,
  goal: 0.9,
  ooh: 0.8,
  kick: 0.7,
  post: 0.8,
  save: 0.75,
  whistle: 0.3,
};
/** The beginning of the crowd is repeated at its end, so that going round is not heard. */
const LOOP = { from: 0.1, to: 20.1 };
const FADE = 0.8;

let memory: "on" | "off" = "on";
const listeners = new Set<() => void>();

let context: AudioContext | null = null;
/** Everything that is heard goes through here. */
let out: GainNode | null = null;
const buffers = new Map<SoundName, Promise<AudioBuffer | null>>();
let bed: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
/** How many people are there, from 0 for nobody to 1. */
let attendance = 0;
/** The crowd has already cheered a goal that the match has yet to tell. */
let cheered = false;

export function subscribeToSound(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function soundIsOn(): boolean {
  try {
    return (window.localStorage.getItem(KEY) ?? memory) !== "off";
  } catch {
    return memory !== "off";
  }
}

export function setSound(on: boolean): void {
  memory = on ? "on" : "off";
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    // It is still known for as long as the page is open.
  }
  if (on) wakeSound();
  else void context?.suspend().catch(() => {});
  for (const listener of listeners) listener();
}

/** Has to be called while something is being pressed. */
export function wakeSound(): void {
  if (!soundIsOn() || typeof AudioContext === "undefined") return;
  if (!context) {
    context = new AudioContext();
    out = context.createGain();
    out.connect(context.destination);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void context?.suspend().catch(() => {});
      else if (soundIsOn()) void context?.resume().catch(() => {});
    });
  }
  if (context.state !== "running") void context.resume().catch(() => {});
  void fillStadium();
}

function bufferOf(name: SoundName): Promise<AudioBuffer | null> {
  const known = buffers.get(name);
  if (known) return known;
  const on = context!;
  const read = readSound(name)
    .then((data) => on.decodeAudioData(data))
    .catch(() => {
      // It is tried again the next time.
      buffers.delete(name);
      return null;
    });
  buffers.set(name, read);
  return read;
}

async function start(name: SoundName, loud: number): Promise<void> {
  if (!context || !soundIsOn()) return;
  const asked = context.currentTime;
  const buffer = await bufferOf(name);
  // What arrives late belongs to something that is over.
  if (!buffer || !context || context.currentTime - asked > 0.5) return;
  const gain = context.createGain();
  gain.gain.value = VOLUME[name] * loud;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(gain).connect(out!);
  source.start();
}

/** Brings the murmur of the crowd to as loud as there are people. */
async function fillStadium(): Promise<void> {
  if (!context) return;
  if (attendance > 0) {
    for (const name of SOUNDS) void bufferOf(name);
    const buffer = await bufferOf("crowd");
    if (buffer && !bed && attendance > 0) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = LOOP.from;
      source.loopEnd = LOOP.to;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(out!);
      source.start(0, LOOP.from);
      bed = { source, gain };
    }
  }
  bed?.gain.gain.setTargetAtTime(attendance * VOLUME.crowd, context.currentTime, FADE);
}

export function setCrowd(size: number): void {
  if (size === attendance) return;
  attendance = size;
  // Nothing that was cheered is still to be told: a penalty in a shoot-out never is.
  if (size === 0) cheered = false;
  void fillStadium();
}

/** What is heard from now on, for a video. Null if the sound is off. */
export function soundTrack(): { track: MediaStreamTrack; stop: () => void } | null {
  if (!context || !out || context.state !== "running") return null;
  const from = out;
  const to = context.createMediaStreamDestination();
  from.connect(to);
  return { track: to.stream.getAudioTracks()[0]!, stop: () => from.disconnect(to) };
}

/** The ball and the referee. */
export const hear = (name: "kick" | "post" | "save" | "whistle", loud = 1): void =>
  void start(name, loud);

/** The crowd, if there is one. The bigger it is, the louder. */
export function react(name: "goal" | "ooh", loud = 1): void {
  if (attendance > 0) void start(name, loud * (0.5 + attendance / 2));
}

/** A goal the player sees go in. The match tells it afterwards, and it is not cheered twice. */
export function cheerNow(): void {
  if (attendance === 0) return;
  cheered = true;
  react("goal");
}

/** A goal the match tells about. */
export function cheerTold(loud: number): void {
  if (!cheered) react("goal", loud);
  cheered = false;
}
