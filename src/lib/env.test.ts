import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("applies safe defaults when nothing is set", () => {
    const env = parseEnv({});
    expect(env.NODE_ENV).toBe("development");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
  });

  it("accepts valid values", () => {
    const env = parseEnv({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://example.com" });
    expect(env.NODE_ENV).toBe("production");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://example.com");
  });

  it("fails fast with a clear message when a value is invalid", () => {
    expect(() => parseEnv({ NEXT_PUBLIC_SITE_URL: "not a url" })).toThrow(
      /Invalid environment variables[\s\S]*NEXT_PUBLIC_SITE_URL/,
    );
  });

  it("rejects an unknown NODE_ENV", () => {
    expect(() => parseEnv({ NODE_ENV: "staging" })).toThrow(/NODE_ENV/);
  });
});
