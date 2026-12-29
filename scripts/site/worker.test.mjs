import { expect, it, vi } from "vitest";
import { workerFor } from "./worker.mjs";

const SCOPE = "https://example.com/game/";

/** Runs a worker with a network that can be cut and caches that are plain maps. */
function run(files, version, stores = new Map()) {
  const listeners = new Map();
  const network = { up: true };
  const fetch = vi.fn(async (request) => {
    if (!network.up) throw new Error("offline");
    return `new ${request.url}`;
  });
  const caches = {
    open: async (name) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        addAll: async (urls) => urls.forEach((url) => store.set(url, `kept ${url}`)),
        match: async ({ url }) => store.get(url.split("?")[0]),
      };
    },
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
  };
  const self = {
    registration: { scope: SCOPE },
    caches,
    fetch,
    Response: { error: () => "error" },
    addEventListener: (name, listener) => listeners.set(name, listener),
  };
  // The text itself is what the browser gets.
  new Function("self", workerFor(files, version))(self);
  const send = async (name, event = {}) => {
    let answer;
    const keep = (promise) => (answer = promise);
    listeners.get(name)({ ...event, waitUntil: keep, respondWith: keep });
    return answer;
  };
  const ask = (path, method = "GET") =>
    send("fetch", { request: { method, url: new URL(path, SCOPE).href } });
  return { ask, send, network, fetch, stores };
}

it("opens a page from the network, and from what it kept without one", async () => {
  const { ask, send, network } = run(["./", "play/"], "1");
  await send("install");
  expect(await ask("play/?x=1")).toBe(`new ${SCOPE}play/?x=1`);
  network.up = false;
  expect(await ask("play/?x=1")).toBe(`kept ${SCOPE}play/`);
  expect(await ask("other/")).toBe("error");
});

it("does not ask again for a file that never changes", async () => {
  const { ask, send, fetch } = run(["_next/static/a.js"], "1");
  await send("install");
  expect(await ask("_next/static/a.js")).toBe(`kept ${SCOPE}_next/static/a.js`);
  expect(fetch).not.toHaveBeenCalled();
  expect(await ask("_next/static/b.js")).toBe(`new ${SCOPE}_next/static/b.js`);
});

it("leaves alone the rest of the address, and the caches of others", async () => {
  const stores = new Map([
    ["climbing-the-ranks:0", new Map()],
    ["roots:3", new Map()],
  ]);
  const { ask, send } = run(["./"], "1", stores);
  await send("install");
  await send("activate");
  expect([...stores.keys()]).toEqual(["roots:3", "climbing-the-ranks:1"]);
  expect(await ask("https://example.com/roots/")).toBeUndefined();
  expect(await ask("./", "POST")).toBeUndefined();
});
