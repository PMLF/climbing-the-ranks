import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetTips, learnTip, parseTips, readTips, subscribeToTips } from "./tips";

const KEY = "climbing-the-ranks:tips";

beforeEach(() => {
  forgetTips();
  window.localStorage.clear();
});
afterEach(() => vi.restoreAllMocks());

describe("what a new player has learnt", () => {
  it("is kept, each thing once, and can be forgotten again", () => {
    learnTip("choices");
    learnTip("choices");
    learnTip("energy");
    expect(parseTips(window.localStorage.getItem(KEY)!)).toEqual(["choices", "energy"]);
    forgetTips();
    expect(parseTips(readTips())).toEqual([]);
  });

  it("tells whoever is listening", () => {
    const heard = vi.fn();
    const stop = subscribeToTips(heard);
    learnTip("training");
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    learnTip("energy");
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("starts over when what is kept makes no sense", () => {
    for (const raw of ["", "{", "null", '{"choices":true}', "[1]", '["something else"]']) {
      expect(parseTips(raw), raw).toEqual([]);
    }
  });

  it("lasts for the visit when the browser keeps nothing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    learnTip("choices");
    expect(parseTips(readTips())).toEqual(["choices"]);
  });
});
