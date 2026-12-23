import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";
const S = process.argv[2];
const v = await createServer({
  root: ".",
  configFile: false,
  logLevel: "error",
  server: { port: 5199, host: "127.0.0.1" },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
await v.listen();
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal"] });
await Promise.all(
  process.argv.slice(3).map(async (a) => {
    const [name, qs] = a.split("|");
    const p = await b.newPage({ viewport: { width: 1800, height: 700 } });
    p.on("pageerror", (e) => console.log(name, String(e)));
    await p.goto("http://127.0.0.1:5199/sheet.html?" + qs);
    await p.waitForFunction(() => document.title === "done", null, { timeout: 30000 });
    await p.locator("canvas").screenshot({ path: `${S}/art/${name}.png` });
  }),
);
await b.close();
await v.close();
