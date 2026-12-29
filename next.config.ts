import type { NextConfig } from "next";

/**
 * Static security headers. The Content-Security-Policy is NOT set here: it needs
 * a fresh nonce per request, so it lives in `src/proxy.ts`.
 */
const securityHeaders = [
  // Force HTTPS for two years, including subdomains.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Deny powerful browser features by default; enable per project when needed.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

/** Without a server, for GitHub Pages: `npm run build:site`. See docs/DECISIONS.md, 115. */
const site: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH,
  trailingSlash: true,
  // Leaves out what needs a server: the proxy, the API, and the sitemap and robots of a whole site.
  pageExtensions: ["tsx"],
};

const server: NextConfig = {
  // The practice pages are only there for the browser tests, which play every 3D moment on them.
  pageExtensions: process.env.PRACTICE_PAGES === "1" ? ["practice.tsx", "tsx", "ts"] : undefined,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't advertise the framework.
  poweredByHeader: false,
  ...(process.env.NEXT_PUBLIC_STATIC === "1" ? site : server),
};

export default nextConfig;
