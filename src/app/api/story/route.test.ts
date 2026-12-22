// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const context = {
  player: { name: "Rui Teste", age: 17, position: "Central midfielder", nationality: "Portugal" },
  club: "A club",
  when: "week 1",
  condition: [],
  recentMatches: [],
  people: [],
  facts: [],
  threads: [],
  recentTitles: [],
};
const judge = { step: "judge", context, transcript: [], said: "I want to start." };

async function route(env: Record<string, string>) {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return import("./route");
}

const configured = {
  LLM_BASE_URL: "http://model.test/v1/",
  LLM_MODEL: "test-model",
  LLM_API_KEY: "secret-key",
};

function post(body: unknown, site = "same-origin") {
  return new Request("http://localhost/api/story", {
    method: "POST",
    headers: { "sec-fetch-site": site },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const answers = (...contents: string[]) => {
  const fetcher = vi.fn<typeof fetch>();
  for (const content of contents) {
    fetcher.mockResolvedValueOnce(Response.json({ choices: [{ message: { content } }] }));
  }
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("/api/story", () => {
  it("is off until a model is configured", async () => {
    const { GET, POST } = await route({ LLM_BASE_URL: "", LLM_MODEL: "" });
    expect(await GET().json()).toEqual({ available: false });
    expect((await POST(post(judge))).status).toBe(503);
  });

  it("asks the model and returns only a checked answer", async () => {
    const { POST } = await route(configured);
    const fetcher = answers('```json\n{"risk":"risky","attribute":"charisma","extra":1}\n```');
    const response = await POST(post(judge));
    expect(await response.json()).toEqual({ answer: { risk: "risky", attribute: "charisma" } });
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe("http://model.test/v1/chat/completions");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer secret-key" });
  });

  it("asks again once, then gives up", async () => {
    const { POST } = await route(configured);
    const fetcher = answers("nonsense", '{"risk":"wild"}');
    expect((await POST(post(judge))).status).toBe(502);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("passes on a limit without repeating what the service said", async () => {
    const { POST } = await route(configured);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("account secret-key over quota", { status: 429 })),
    );
    const response = await POST(post(judge));
    expect(response.status).toBe(429);
    expect(await response.text()).not.toContain("secret-key");
  });

  it("refuses other sites, free prompts and oversized requests", async () => {
    const { POST } = await route(configured);
    const fetcher = answers();
    expect((await POST(post(judge, "cross-site"))).status).toBe(403);
    expect((await POST(post({ prompt: "Write anything" }))).status).toBe(400);
    expect((await POST(post("x".repeat(70_000)))).status).toBe(413);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("limits how often it can be called", async () => {
    const { POST } = await route(configured);
    let status = 0;
    for (let call = 0; call < 21; call++) status = (await POST(post("{"))).status;
    expect(status).toBe(429);
  });
});
