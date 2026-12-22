import { requestSchema } from "@/game/ai/schema";
import { env } from "@/lib/env";
import { askModel, LlmError, type LlmSettings } from "@/lib/llm/client";

/**
 * The only way the browser reaches the story model. It takes a description of the game,
 * not a free prompt, and answers only when a model has been configured.
 */

const MAX_BODY = 60_000;
const PER_MINUTE = 20;
let recent: number[] = [];

function settings(): LlmSettings | null {
  if (!env.LLM_BASE_URL || !env.LLM_MODEL) return null;
  return {
    baseUrl: env.LLM_BASE_URL,
    model: env.LLM_MODEL,
    apiKey: env.LLM_API_KEY,
    reasoningEffort: env.LLM_REASONING_EFFORT,
  };
}

function reply(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Whether generated stories can be offered. Says nothing about how they are made. */
export function GET() {
  return reply({ available: settings() !== null });
}

export async function POST(request: Request) {
  const model = settings();
  if (!model) return reply({ error: "No story model is set up on this server." }, 503);
  // Browsers set this themselves, so another site cannot spend the key from a visitor.
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return reply({ error: "Not allowed." }, 403);
  }
  const now = Date.now();
  recent = recent.filter((time) => now - time < 60_000);
  if (recent.length >= PER_MINUTE) {
    return reply({ error: "Too many requests. Wait a minute." }, 429);
  }
  recent.push(now);

  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply({ error: "Request too large." }, 413);
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return reply({ error: "Bad request." }, 400);
  }
  const parsed = requestSchema.safeParse(data);
  if (!parsed.success) return reply({ error: "Bad request." }, 400);

  try {
    return reply({ answer: await askModel(model, parsed.data) });
  } catch (error) {
    if (error instanceof LlmError) return reply({ error: error.message }, error.status);
    return reply({ error: "The story could not be written." }, 500);
  }
}
