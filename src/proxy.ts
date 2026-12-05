import { NextResponse, type NextRequest } from "next/server";

/**
 * Sets a strict, nonce-based Content-Security-Policy on every page request.
 *
 * Trade-off (see docs/DECISIONS.md): a per-request nonce means pages are rendered
 * on demand instead of served as static files. If a project is purely static and
 * needs maximum caching, replace this with a hash-based CSP and static pages.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  // WebKit upgrades http://localhost sub-resources to https, which breaks local and CI
  // runs. Skip the upgrade only for plain-http loopback requests; everything else keeps it.
  const { protocol, hostname } = request.nextUrl;
  const isPlainHttpLoopback =
    protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(hostname);

  const csp = [
    "default-src 'self'",
    // 'unsafe-eval' is only needed by React's dev tooling, never in production.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isPlainHttpLoopback ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Skip static assets, the image optimiser, the favicon and prefetches.
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
