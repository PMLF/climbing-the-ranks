/**
 * Starts the local story model, shut in: no network, no access to personal files, one
 * private socket protected by a key that changes every time. macOS only.
 *
 *   node scripts/story-model/start.mjs
 *
 * Stop it with Ctrl+C. See docs/STORY_MODEL.md.
 */
import { execFileSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  chmodSync,
  createReadStream,
  existsSync,
  mkdirSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir, totalmem } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { memoryProblem } from "./memory.mjs";

/** Reviewed for known flaws on 2026-12-23. Check the advisories before changing it. */
const VERSION = "1.2.0";
const MODEL_FILE = "gemma-4-12b-it-qat-q4_0.gguf";
/** Published by Google at huggingface.co/google/gemma-4-12B-it-qat-q4_0-gguf. */
const MODEL_SHA256 = "93567e57a8fe10b23569b9d9ec38cd005deedf71e29477c421a4b83f418a538b";
const CONTEXT_TOKENS = 8192;

const base = join(homedir(), "Library", "Application Support", "climbing-the-ranks");
const model = join(base, "models", MODEL_FILE);
const run = join(base, "run");
const socket = join(run, "model.sock");
const key = join(run, "key");

function stop(message) {
  console.error(message);
  process.exit(1);
}

async function sha256(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path, { highWaterMark: 8 << 20 })) hash.update(chunk);
  return hash.digest("hex");
}

if (process.platform !== "darwin") stop("The shut-in model only runs on macOS.");
const link = "/opt/homebrew/bin/llama-server";
if (!existsSync(link)) stop("llama.cpp is not installed.");
const program = realpathSync(link);
if (!program.startsWith(`/opt/homebrew/Cellar/llama.cpp/${VERSION}/`)) {
  stop(`llama.cpp is not version ${VERSION}, the one that was reviewed. Not starting.`);
}
if (!existsSync(model)) stop(`The model is missing: ${model}`);
const problem = memoryProblem({
  output: execFileSync("/usr/bin/memory_pressure", ["-Q"], { encoding: "utf8" }),
  total: totalmem(),
  modelBytes: statSync(model).size,
});
if (problem) stop(problem);
console.log("Checking the model file...");
if ((await sha256(model)) !== MODEL_SHA256) stop("The model file is not the official one.");

mkdirSync(run, { recursive: true, mode: 0o700 });
chmodSync(run, 0o700);
if (existsSync(socket)) {
  try {
    execFileSync("/usr/sbin/lsof", ["-t", socket], { stdio: "ignore" });
    stop("The story model is already running.");
  } catch {
    rmSync(socket);
  }
}
writeFileSync(key, randomBytes(32).toString("hex"), { mode: 0o600 });

const child = spawn(
  "/usr/bin/sandbox-exec",
  [
    ...["-f", join(dirname(fileURLToPath(import.meta.url)), "sandbox.sb")],
    ...["-D", `PROGRAM=${program}`, "-D", `MODEL=${model}`],
    ...["-D", `SOCKET=${socket}`, "-D", `KEY=${key}`],
    program,
    ...["--model", model, "--host", socket, "--api-key-file", key],
    ...["--ctx-size", String(CONTEXT_TOKENS), "--parallel", "1"],
    ...["--reasoning", "off", "--timeout", "180"],
    // Everything the game does not need is off.
    ...["--offline", "--no-webui", "--no-slots", "--no-mmproj"],
    ...["--cors-origins", "localhost", "--log-verbosity", "1"],
  ],
  // A clean environment: nothing from the shell, such as keys, is passed on.
  { stdio: ["ignore", "inherit", "inherit"], cwd: "/", env: { PATH: "/usr/bin:/bin" } },
);
console.log(`Starting on ${socket}`);

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => child.kill("SIGTERM"));
}
child.on("exit", (code) => {
  rmSync(socket, { force: true });
  rmSync(key, { force: true });
  process.exit(code ?? 0);
});
