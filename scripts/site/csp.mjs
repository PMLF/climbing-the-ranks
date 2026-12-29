/**
 * Puts a strict Content-Security-Policy in every page of the site without a server, where no
 * header can be sent: `node scripts/site/csp.mjs out`. The only scripts allowed in a page are the
 * ones it was built with, by their hash. What a page cannot say about itself (`frame-ancestors`)
 * is missing: see docs/THREAT_MODEL.md.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const hash = (text) => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

/** The contents of the inline elements of a kind. */
const KINDS = {
  script: /<script\b([^>]*)>([\s\S]*?)<\/script>/g,
  style: /<style\b([^>]*)>([\s\S]*?)<\/style>/g,
};
const inline = (html, kind) =>
  [...html.matchAll(kind)]
    .filter(([, attributes]) => !/\ssrc=/.test(attributes))
    .map(([, , text]) => text);

export function withPolicy(html) {
  if (/\son[a-z]+="/.test(html.replace(/<script\b[\s\S]*?<\/script>/g, ""))) {
    throw new Error("A page has an inline event handler, which the policy would block.");
  }
  const allowed = (kind) => [...new Set(inline(html, kind).map(hash))].join(" ");
  const policy = [
    "default-src 'none'",
    `script-src 'self' ${allowed(KINDS.script)}`,
    `style-src 'self' ${allowed(KINDS.style)}`,
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "upgrade-insecure-requests",
  ]
    .map((rule) => rule.trim())
    .join("; ");
  const tags =
    `<meta http-equiv="Content-Security-Policy" content="${policy}"/>` +
    `<meta name="referrer" content="strict-origin-when-cross-origin"/>`;
  // Before anything it should apply to, but after the encoding, which has to come early.
  const start = /<head\b[^>]*><meta charSet="[^"]*"\/>/i;
  if (!start.test(html)) throw new Error("A page does not begin with its encoding.");
  return html.replace(start, (found) => found + tags);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const out = process.argv[2] ?? "out";
  const pages = readdirSync(out, { recursive: true }).filter((file) => file.endsWith(".html"));
  if (pages.length === 0) throw new Error(`No pages in ${out}.`);
  for (const page of pages) {
    const file = join(out, page);
    writeFileSync(file, withPolicy(readFileSync(file, "utf8")));
  }
  console.log(`A policy is in ${pages.length} pages: ${pages.join(", ")}`);
}
