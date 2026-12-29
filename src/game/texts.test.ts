import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const files = readdirSync("src/game", { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
  .map((file) => join("src/game", file));

/** Every line in the game's files that has this in it. */
const linesWith = (pattern: RegExp) =>
  files.flatMap((file) =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the game's own files
    readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line) && pattern.test(line))
      .map((line) => `${file}: ${line.trim()}`),
  );

it("never puts a or an before a name that is only known in the game", () => {
  expect(files.length).toBeGreaterThan(50);
  expect(linesWith(/\ban? \{\w+\}/i)).toEqual([]);
});

it("has no word twice, no gap before a comma and no two spaces in a sentence", () => {
  expect(linesWith(/"[^"]*\b(the|a|an|to|of|and|is|you|in|it) \1\b[^"]*"/i)).toEqual([]);
  expect(linesWith(/"[^"]*[a-z] [,.;!][ "]/)).toEqual([]);
  expect(linesWith(/"[^"]*[a-z,.] {2,}[A-Za-z][^"]*"/)).toEqual([]);
});
