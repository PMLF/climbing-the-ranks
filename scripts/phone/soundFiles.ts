import crowd from "../../public/sounds/crowd.mp3?inline";
import goal from "../../public/sounds/goal.mp3?inline";
import kick from "../../public/sounds/kick.mp3?inline";
import ooh from "../../public/sounds/ooh.mp3?inline";
import post from "../../public/sounds/post.mp3?inline";
import save from "../../public/sounds/save.mp3?inline";
import whistle from "../../public/sounds/whistle.mp3?inline";

export const SOUNDS = ["crowd", "goal", "ooh", "kick", "post", "save", "whistle"] as const;
export type SoundName = (typeof SOUNDS)[number];

/** The sounds of `src/components/soundFiles.ts`, inside the page. */
const FILES = new Map<SoundName, string>(
  Object.entries({ crowd, goal, ooh, kick, post, save, whistle }) as [SoundName, string][],
);

export async function readSound(name: SoundName): Promise<ArrayBuffer> {
  // Read by hand: the page is not allowed to fetch anything, not even from itself.
  const text = atob(FILES.get(name)?.split(",")[1] ?? "");
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0)).buffer;
}
