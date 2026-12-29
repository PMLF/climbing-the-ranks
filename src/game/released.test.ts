import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { layOffFor, matchView } from "./matchplay";
import { submitLayOff } from "./game";
import { playSeason } from "./playthrough";
import { parseSave, type Save } from "./state";
import { parseRawSave } from "./storage";

/** Careers written by a version that people have played. They are never made again. */
const read = (name: string) => readFileSync(`src/game/released/${name}.json`, "utf8");

describe.each(["mid-match", "third-season"])("a career from a released version: %s", (name) => {
  it("opens as it was left, and goes on to the end of the season", () => {
    const save = parseRawSave(read(name))!;
    expect(save).toMatchObject(JSON.parse(read(name)) as Save);
    const over = playSeason(save);
    expect(over.phase).toBe("done");
    expect(parseSave(JSON.parse(JSON.stringify(over)))).not.toBeNull();
  });
});

it("can play the moment that was waiting in the middle of a match", () => {
  const save = parseRawSave(read("mid-match"))!;
  const { id } = matchView(save)!.moment!.moment.options.find((option) => "layOff" in option)!;
  const [x, , z] = layOffFor(save, id)!.at;
  for (const first of [{ grass: { x, z } }, { goal: { x: 0, y: 1 } }]) {
    const { save: after } = submitLayOff(save, id, { first })!;
    expect(after.match!.cursor).toBeGreaterThan(save.match!.cursor);
    expect(parseSave(JSON.parse(JSON.stringify(after)))).not.toBeNull();
  }
});
