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
});
