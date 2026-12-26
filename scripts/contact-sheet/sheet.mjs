/**
 * Draws a movement as a sheet of frames, to judge how natural it looks.
 *
 *   node scripts/contact-sheet/sheet.mjs OUT_DIR "name|from=-0.5&to=0.05&view=side" ...
 *
 * The striker by default; add x and y (where the ball crosses the line) for the keeper.
 * Add tackle (the time it starts) for a tackle, with the defender in green, and stand for one
 * made standing up.
 * Add header (seconds the jump is late, 0 for a perfect one) for a header.
 * Add kick (when the ball is struck, in seconds of running) for a run with the ball, with
 * yaw (degrees to the right), inside for a pass and rate for the speed.
 * `view` is side, front or behind; `n` is the number of frames. A development tool: it is not part of the game.
 */
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const [out, ...sheets] = process.argv.slice(2);
if (!out || sheets.length === 0) {
  console.error('Usage: node scripts/contact-sheet/sheet.mjs OUT_DIR "name|from=-0.5&to=0.05"');
  process.exit(1);
}

const root = fileURLToPath(new URL("../..", import.meta.url));
const server = await createServer({
  root,
  configFile: false,
  logLevel: "error",
  server: { host: "127.0.0.1" },
  resolve: { alias: { "@": join(root, "src") } },
});
await server.listen();
const base = server.resolvedUrls.local[0];
// The same settings as the browser tests: see playwright.config.ts.
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || undefined,
  executablePath: process.env.PW_EXECUTABLE || undefined,
});
try {
  for (const sheet of sheets) {
    const [name, query] = sheet.split("|");
    const page = await browser.newPage({ viewport: { width: 1800, height: 700 } });
    page.on("pageerror", (error) => console.error(name, String(error)));
    await page.goto(`${base}scripts/contact-sheet/sheet.html?${query}`);
    await page.waitForFunction(() => document.title === "done", null, { timeout: 60_000 });
    await page.locator("canvas").screenshot({ path: join(out, `${name}.png`) });
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
