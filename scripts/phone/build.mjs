/**
 * Puts the whole game in one HTML file, to try it on a phone from a private page without a
 * server. `node scripts/phone/build.mjs <file>`. Stories written by a model need the server,
 * so here the game says that they are not available. Nothing of this goes into the real site.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const out = resolve(process.argv[2] ?? resolve(root, "out/phone.html"));

const result = await build({
  root: here,
  configFile: false,
  // It warns about every "use client", which means nothing here.
  logLevel: "error",
  resolve: {
    alias: [
      { find: "./soundFiles", replacement: resolve(here, "soundFiles.ts") },
      { find: "next/link", replacement: resolve(here, "link.tsx") },
      { find: "next/dynamic", replacement: resolve(here, "dynamic.tsx") },
      { find: "next/navigation", replacement: resolve(here, "router.ts") },
      { find: "@", replacement: resolve(root, "src") },
    ],
  },
  build: {
    write: false,
    cssCodeSplit: false,
    lib: { entry: resolve(here, "main.tsx"), formats: ["iife"], name: "game" },
  },
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_STATIC": '"0"',
    "process.env.NEXT_PUBLIC_BASE_PATH": '""',
    // What is shared from it leads to the game itself.
    "process.env.NEXT_PUBLIC_SITE_URL": '"https://pedrofonseca.dev/climbing-the-ranks"',
  },
});

const files = [result].flat().flatMap(({ output }) => output);
const script = files.find(({ type }) => type === "chunk").code.replaceAll("</script", "<\\/script");
const css = files.find(({ fileName }) => fileName.endsWith(".css")).source;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Climbing the Ranks</title>
<meta name="claude:search" content="Climbing the Ranks, a story-driven football career game played in the browser. The player makes choices with dice rolls, trains, and plays key moments of matches in 3D. A text-led career RPG with club badges, tables and a live match clock.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<style>${css}</style>
</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>
<div id="root"></div>
<script>${script}</script>
</body>
</html>
`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`${out}: ${(html.length / 1024 / 1024).toFixed(2)} MB`);
