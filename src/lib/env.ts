import { z } from "zod";

/**
 * Validated environment variables. The app fails fast at startup if anything is
 * missing or malformed, instead of failing later in a confusing way.
 *
 * Add every new variable here, and to `.env.example` (never real values).
 * Server-only secrets must NOT start with NEXT_PUBLIC_ (those are sent to browsers).
 */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  /** Public base URL of the site, no trailing slash. Used for metadata, sitemap and robots. */
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  /** Set for the site without a server, where pages are files and there is no story model. */
  NEXT_PUBLIC_STATIC: z.literal("1").optional(),
  /** Optional: a service that speaks the OpenAI chat format, for generated stories. */
  LLM_BASE_URL: z.url().optional(),
  LLM_MODEL: z.string().max(100).optional(),
  /** Server-only secret. Not needed for a model running on this computer. */
  LLM_API_KEY: z.string().max(300).optional(),
  LLM_REASONING_EFFORT: z.enum(["none", "minimal", "low", "medium", "high"]).optional(),
});

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `- ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${problems}`);
  }
  return result.data;
}

export const env = parseEnv({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || undefined,
  NEXT_PUBLIC_STATIC: process.env.NEXT_PUBLIC_STATIC || undefined,
  LLM_BASE_URL: process.env.LLM_BASE_URL || undefined,
  LLM_MODEL: process.env.LLM_MODEL || undefined,
  LLM_API_KEY: process.env.LLM_API_KEY || undefined,
  LLM_REASONING_EFFORT: process.env.LLM_REASONING_EFFORT || undefined,
});
