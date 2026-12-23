import { describe, expect, it } from "vitest";
import { freeShare, memoryProblem } from "./memory.mjs";

const GB = 1024 ** 3;
const says = (percent) =>
  `The system has 25769803776 (1572864 pages with a page size of 16384).\nSystem-wide memory free percentage: ${percent}%\n`;

describe("room for the story model", () => {
  it("reads the free share", () => {
    expect(freeShare(says(45))).toBe(0.45);
    expect(freeShare("something else")).toBeNull();
  });

  it("lets the model start only when it fits with room to spare", () => {
    const at = (percent) =>
      memoryProblem({ output: says(percent), total: 24 * GB, modelBytes: 7 * GB });
    expect(at(60)).toBeNull();
    expect(at(35)).toContain("Not enough free memory");
  });

  it("does not start when it cannot tell", () => {
    expect(memoryProblem({ output: "", total: 24 * GB, modelBytes: 7 * GB })).toContain(
      "Could not tell",
    );
  });
});
