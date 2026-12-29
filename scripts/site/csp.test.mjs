import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { withPolicy } from "./csp.mjs";

const page = (inside) =>
  `<!DOCTYPE html><html><head><meta charSet="utf-8"/><title>x</title></head><body>${inside}</body></html>`;

describe("the policy of a page without a server", () => {
  it("allows the scripts it was built with, and no others", () => {
    const html = withPolicy(page('<script src="/a.js"></script><script>go()</script>'));
    const hash = createHash("sha256").update("go()").digest("base64");
    const scripts = /script-src ([^;]*);/.exec(html)?.[1];
    expect(scripts).toBe(`'self' 'sha256-${hash}'`);
    expect(html).not.toContain("unsafe");
    expect(html).toContain("default-src 'none'");
  });

  it("comes before anything it applies to", () => {
    const html = withPolicy(page("<script>go()</script>"));
    expect(html.indexOf("Content-Security-Policy")).toBeLessThan(html.indexOf("<title>"));
    expect(html.indexOf("charSet")).toBeLessThan(html.indexOf("Content-Security-Policy"));
  });

  it("refuses a page that it would break or could not protect", () => {
    expect(() => withPolicy(page('<button onclick="go()">x</button>'))).toThrow();
    expect(() => withPolicy("<html><body></body></html>")).toThrow();
  });
});
