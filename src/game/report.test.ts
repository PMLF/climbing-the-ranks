import { describe, expect, it } from "vitest";
import { verdictFor } from "./report";

const match = (score: string) => ({ homeId: "us", awayId: "them", score });

describe("how a match went for the player's team", () => {
  it("reads the score from the side the player is on", () => {
    expect(verdictFor(match("2–1"), ["us"])).toBe("Won");
    expect(verdictFor(match("2–1"), ["them"])).toBe("Lost");
    expect(verdictFor(match("10–10"), ["them"])).toBe("Drew");
  });

  it("goes by the penalties when there were any", () => {
    expect(verdictFor(match("1–1 (3–4 on penalties)"), ["us"])).toBe("Lost");
    expect(verdictFor(match("1–1 (3–4 on penalties)"), ["them"])).toBe("Won");
  });

  it("says nothing when it cannot be sure", () => {
    expect(verdictFor(match("2–1"), ["us", "them"])).toBeNull();
    expect(verdictFor(match("2–1"), ["others"])).toBeNull();
    expect(verdictFor(match("postponed"), ["us"])).toBeNull();
  });
});
