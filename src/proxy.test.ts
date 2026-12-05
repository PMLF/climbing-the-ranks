import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy } from "./proxy";

const request = () => new NextRequest("http://localhost:3000/");

describe("proxy (Content-Security-Policy)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sets a strict CSP without unsafe-eval in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const csp = proxy(request()).headers.get("Content-Security-Policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("unsafe-inline");
  });

  it("allows unsafe-eval only in development (React debugging tools)", () => {
    vi.stubEnv("NODE_ENV", "development");
    const csp = proxy(request()).headers.get("Content-Security-Policy") ?? "";
    expect(csp).toContain("'unsafe-eval'");
  });

  it("uses a different nonce for every request", () => {
    const nonceOf = () =>
      proxy(request())
        .headers.get("Content-Security-Policy")
        ?.match(/'nonce-([^']+)'/)?.[1];
    const first = nonceOf();
    expect(first).toBeTruthy();
    expect(first).not.toBe(nonceOf());
  });

  it("upgrades insecure requests on real hosts but not on plain-http localhost", () => {
    const cspFor = (url: string) =>
      proxy(new NextRequest(url)).headers.get("Content-Security-Policy") ?? "";
    expect(cspFor("https://example.com/")).toContain("upgrade-insecure-requests");
    expect(cspFor("http://example.com/")).toContain("upgrade-insecure-requests");
    expect(cspFor("http://localhost:3000/")).not.toContain("upgrade-insecure-requests");
    expect(cspFor("http://127.0.0.1:3000/")).not.toContain("upgrade-insecure-requests");
  });
});
