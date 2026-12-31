import { SITE_URL } from "@/lib/site";

/** Sharing goes through what the phone or the browser offers: nothing is sent by the game. */

export const canShareFile = (file: File): boolean =>
  typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

/** Opens what the phone has for sharing. Has to be called while something is being pressed. */
export async function shareFile(file: File): Promise<void> {
  await navigator.share({ files: [file], text: SITE_URL }).catch(ignore);
}

/** Shares a link, or copies it where there is nothing to share with. */
export async function shareLink(
  url: string,
  text: string,
): Promise<"shared" | "copied" | "failed"> {
  if (typeof navigator.share === "function") {
    await navigator.share({ url, text }).catch(ignore);
    return "shared";
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}

/** Closing it without sharing is an answer too. */
function ignore(): void {}
