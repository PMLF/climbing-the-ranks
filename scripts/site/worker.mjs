/**
 * Writes the service worker of the site without a server: `node scripts/site/worker.mjs out`. It
 * keeps every file of the game, so that it also opens without a connection.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { pathToFileURL } from "node:url";

const PREFIX = "climbing-the-ranks:";

/** What runs in the browser. It is written out as text, so it may use nothing from this file. */
function worker(self, prefix, version, files) {
  const name = prefix + version;
  const { scope } = self.registration;

  // The new version waits until the game has been closed, so that nothing changes while it is played.
  self.addEventListener("install", (event) => {
    event.waitUntil(
      self.caches
        .open(name)
        .then((cache) => cache.addAll(files.map((file) => new URL(file, scope).href))),
    );
  });

  self.addEventListener("activate", (event) => {
    // The other projects at this address have caches of their own.
    const old = (key) => key.startsWith(prefix) && key !== name;
    event.waitUntil(
      self.caches
        .keys()
        .then((keys) => Promise.all(keys.filter(old).map((key) => self.caches.delete(key)))),
    );
  });

  self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET" || !request.url.startsWith(scope)) return;
    const kept = () =>
      self.caches.open(name).then((cache) => cache.match(request, { ignoreSearch: true }));
    // A file with a hash in its name never changes. Anything else is asked for first.
    const forever = request.url.includes("/_next/static/");
    event.respondWith(
      forever
        ? kept().then((found) => found ?? self.fetch(request))
        : self.fetch(request).catch(() => kept().then((found) => found ?? self.Response.error())),
    );
  });
}

export function workerFor(files, version) {
  const given = [PREFIX, version, files].map((one) => JSON.stringify(one)).join(", ");
  return `(${worker})(self, ${given});\n`;
}

/** A page is asked for by its folder. */
const asAddress = (file) => file.replace(/(^|\/)index\.html$/, "$1") || "./";

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const out = process.argv[2] ?? "out";
  const files = readdirSync(out, { recursive: true })
    .filter((file) => statSync(join(out, file)).isFile() && file !== "sw.js")
    .map((file) => file.split(sep).join("/"))
    .sort();
  const hash = createHash("sha256");
  for (const file of files) hash.update(file).update(readFileSync(join(out, file)));
  // The page for a wrong address is only good for a wrong address.
  const wanted = files.filter((file) => !/^(404|_not-found)\b/.test(file)).map(asAddress);
  writeFileSync(join(out, "sw.js"), workerFor(wanted, hash.digest("hex").slice(0, 12)));
  console.log(`The service worker keeps ${wanted.length} files.`);
}
