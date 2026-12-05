#!/usr/bin/env node
/**
 * Fails if any scaffold placeholder is still in the project. CI runs this once
 * `docs/START_HERE.md` has been deleted (i.e. the project has been set up).
 * Placeholders look like: TODO(start)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const MARKER = "TODO(start)";
const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".next",
  "coverage",
  "playwright-report",
  "test-results",
]);
const SKIP_FILES = new Set(["package-lock.json", "check-leftovers.mjs"]);

const hits = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(path);
    } else if (!SKIP_FILES.has(name) && statSync(path).size < 1_000_000) {
      const lines = readFileSync(path, "utf8").split("\n");
      lines.forEach((line, index) => {
        if (line.includes(MARKER))
          hits.push(`${relative(ROOT, path)}:${index + 1}: ${line.trim()}`);
      });
    }
  }
}

walk(ROOT);

if (hits.length > 0) {
  console.error(`Found ${hits.length} leftover placeholder(s). Replace or remove them:\n`);
  console.error(hits.join("\n"));
  process.exit(1);
}
console.log("No leftover placeholders.");
