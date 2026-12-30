export const SOUNDS = ["crowd", "goal", "ooh", "kick", "post", "save", "whistle"] as const;
export type SoundName = (typeof SOUNDS)[number];

/** The page for a phone has its own version of this, with the files inside it. */
export async function readSound(name: SoundName): Promise<ArrayBuffer> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/sounds/${name}.mp3`);
  if (!response.ok) throw new Error(`No sound: ${name}`);
  return response.arrayBuffer();
}
