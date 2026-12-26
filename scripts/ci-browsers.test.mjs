import { describe, expect, it } from "vitest";
import { browsersFor } from "./ci-browsers.mjs";

const projects = (event, files) => [
  ...new Set(browsersFor(event, files).map(({ project }) => project)),
];
const GAME = ["docs/BRIEF.md", "src/game/game.ts"];

describe("the browsers that CI tests in", () => {
  it("needs none for documents alone", () => {
    expect(projects("push", ["docs/BRIEF.md", "README.md"])).toEqual([]);
    expect(projects("schedule", ["CHANGELOG.md"])).toEqual([]);
    expect(projects("schedule", [])).toEqual([]);
  });

  it("tests each change on a big and a small screen, in two engines", () => {
    for (const files of [GAME, ["package-lock.json"], [".github/workflows/ci.yml"], null]) {
      expect(projects("push", files)).toEqual(["desktop-chromium", "mobile-webkit"]);
      expect(projects("pull_request", files)).toEqual(["desktop-chromium", "mobile-webkit"]);
    }
  });

  it("tests in all of them every week with changes, and when asked", () => {
    expect(projects("schedule", GAME)).toHaveLength(5);
    expect(projects("workflow_dispatch", null)).toHaveLength(5);
  });

  it("leaves out no part of a browser that is split", () => {
    const parts = browsersFor("workflow_dispatch", null);
    for (const { project, part } of parts) {
      const total = Number(part.split("/")[1]);
      expect(parts.filter((other) => other.project === project)).toHaveLength(total);
    }
  });
});
