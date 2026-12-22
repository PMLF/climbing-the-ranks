import { RESPONSE_SCHEMAS, type StoryRequest } from "@/game/ai/schema";
import { buildMessages } from "./prompt";

/**
 * Talks to any service that speaks the OpenAI chat format: Gemini, Groq, OpenRouter or a
 * model running on this computer. Server-side only, so the key never reaches the browser.
 */

export interface LlmSettings {
  baseUrl: string;
  model: string;
  apiKey?: string;
  reasoningEffort?: string;
}

export class LlmError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 45_000;

/** Some models wrap their JSON in a code fence or add a sentence around it. */
export function extractJson(content: string): unknown {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(content.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function complete(settings: LlmSettings, request: StoryRequest): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${settings.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(settings.apiKey ? { Authorization: `Bearer ${settings.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: settings.model,
        messages: buildMessages(request),
        temperature: request.step === "judge" ? 0.2 : 0.9,
        response_format: { type: "json_object" },
        ...(settings.reasoningEffort ? { reasoning_effort: settings.reasoningEffort } : {}),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new LlmError("The story model did not answer. Check that it is running.", 502);
  }
  if (response.status === 429) {
    throw new LlmError("The story model has reached its limit. Try again in a while.", 429);
  }
  if (!response.ok) {
    // The body can contain account details, so only the status is reported.
    throw new LlmError(`The story model refused the request (${response.status}).`, 502);
  }
  const data = (await response.json().catch(() => null)) as {
    choices?: { message?: { content?: unknown } }[];
  } | null;
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new LlmError("The story model sent nothing back.", 502);
  return content;
}

/** Asks, checks the answer against the expected shape, and asks once more if it fails. */
export async function askModel(settings: LlmSettings, request: StoryRequest): Promise<unknown> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const answer = RESPONSE_SCHEMAS[request.step].safeParse(
      extractJson(await complete(settings, request)),
    );
    if (answer.success) return answer.data;
  }
  throw new LlmError("The story model's answer did not make sense. Try again.", 502);
}
