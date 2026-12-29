import { RESPONSE_SCHEMAS, type StoryRequest } from "@/game/ai/schema";
import type { z } from "zod";

/** The browser's side of `/api/story`. */

type Answer<S extends StoryRequest["step"]> = z.infer<(typeof RESPONSE_SCHEMAS)[S]>;

export async function askStory<S extends StoryRequest["step"]>(
  request: StoryRequest & { step: S },
): Promise<Answer<S>> {
  let response: Response;
  try {
    response = await fetch("/api/story", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
  } catch {
    throw new Error("The story could not be reached. Check your connection.");
  }
  const body = (await response.json().catch(() => null)) as {
    answer?: unknown;
    error?: unknown;
  } | null;
  if (!response.ok) {
    throw new Error(
      typeof body?.error === "string" ? body.error : "The story could not be written.",
    );
  }
  const parsed = RESPONSE_SCHEMAS[request.step].safeParse(body?.answer);
  if (!parsed.success) throw new Error("The story could not be written.");
  return parsed.data as Answer<S>;
}

export async function storyAvailable(): Promise<boolean> {
  if (process.env.NEXT_PUBLIC_STATIC === "1") return false;
  try {
    const response = await fetch("/api/story");
    const body = (await response.json()) as { available?: unknown };
    return body.available === true;
  } catch {
    return false;
  }
}
