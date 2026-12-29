import { afterEach, describe, expect, it, vi } from "vitest";
import { newGame } from "./game";
import { emptyPoints } from "./player";
import {
  MAX_IMPORT_BYTES,
  OUTDATED,
  hasDamagedSave,
  hasOutdatedSave,
  clearSave,
  exportSave,
  importSave,
  loadSave,
  parseRawSave,
  readRawSave,
  storeSave,
  subscribeToSave,
} from "./storage";

const save = newGame(
  {
    firstName: "Test",
    lastName: "Player",
    nationality: "Portugal",
    position: "CM",
    backgroundId: "academy",
    strengthId: "silky",
    flawId: "shy",
    points: { ...emptyPoints(), vision: 5 },
  },
  "torrense-sc",
  3,
);

afterEach(() => {
  clearSave();
  vi.restoreAllMocks();
});

describe("a save waiting on a scene that was removed", () => {
  const waiting = { eventId: "food-poisoning", cast: {} };

  it("moves past it during the season, playing the week", () => {
    storeSave({ ...save, preseason: null, phase: "scene", scene: waiting });
    const loaded = loadSave();
    expect(loaded?.scene).toBeNull();
    expect(loaded?.phase).not.toBe("scene");
  });

  it("moves past it in pre-season, and on import too", () => {
    const stuck = { ...save, scene: waiting };
    const imported = importSave(exportSave(stuck));
    expect(imported).toMatchObject({ save: { scene: null, preseason: null, phase: "training" } });
  });
});

describe("storage", () => {
  it("stores, loads and clears a save", () => {
    expect(loadSave()).toBeNull();
    expect(storeSave(save)).toBe("stored");
    expect(loadSave()).toEqual(save);
    clearSave();
    expect(loadSave()).toBeNull();
  });

  it("tells listeners when the save changes", () => {
    const listener = vi.fn();
    const stop = subscribeToSave(listener);
    storeSave(save);
    expect(listener).toHaveBeenCalled();
    stop();
    listener.mockClear();
    storeSave(save);
    expect(listener).not.toHaveBeenCalled();
  });

  it("goes on when the browser runs out of room in the middle of a career", () => {
    storeSave(save);
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const next = { ...save, week: 2 };
    expect(storeSave(next)).toBe("visit");
    expect(loadSave()?.week).toBe(2);
    full.mockRestore();
    expect(storeSave({ ...save, week: 3 })).toBe("stored");
    expect(loadSave()?.week).toBe(3);
  });

  it("never puts a save that cannot be opened in the place of one that can", () => {
    storeSave(save);
    expect(storeSave({ ...save, week: 99 })).toBe("refused");
    expect(loadSave()).toEqual(save);
  });

  it("knows a damaged save from an old one and from none", () => {
    expect(hasDamagedSave(null)).toBe(false);
    expect(hasDamagedSave(JSON.stringify(save))).toBe(false);
    expect(hasDamagedSave(JSON.stringify({ version: 1 }))).toBe(false);
    expect(hasDamagedSave(JSON.stringify({ ...save, week: 99 }))).toBe(true);
    expect(hasDamagedSave("{")).toBe(true);
  });

  it("does not open a career with a club that the game no longer has", () => {
    const states = { ...save.clubStates, "gone-fc": Object.values(save.clubStates)[0]! };
    const told = {
      type: "narration" as const,
      segments: [{ type: "club" as const, id: "gone-fc", text: "Gone" }],
    };
    for (const old of [
      { ...save, clubId: "gone-fc" },
      { ...save, clubStates: states },
      { ...save, feed: [...save.feed, told] },
    ]) {
      expect(parseRawSave(JSON.stringify(old))).toBeNull();
      expect(hasOutdatedSave(JSON.stringify(old))).toBe(true);
      expect(hasDamagedSave(JSON.stringify(old))).toBe(false);
      expect(importSave(JSON.stringify(old))).toEqual({ error: OUTDATED });
    }
  });

  it("keeps the game going for the visit when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(storeSave(save)).toBe("visit");
    expect(parseRawSave(readRawSave())).toEqual(save);
  });

  it("does not crash when storage cannot be read", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => loadSave()).not.toThrow();
  });

  it("ignores damaged saved text", () => {
    expect(parseRawSave("{not json")).toBeNull();
    expect(parseRawSave(JSON.stringify({ version: 1 }))).toBeNull();
    expect(hasOutdatedSave(JSON.stringify({ version: 4 }))).toBe(true);
    expect(importSave(JSON.stringify({ version: 4 }))).toEqual({ error: OUTDATED });
    for (const raw of [null, "{", "[]", "4", JSON.stringify(save)]) {
      expect(hasOutdatedSave(raw)).toBe(false);
    }
  });
});

describe("importing a save", () => {
  it("accepts an exported save", () => {
    expect(importSave(exportSave(save))).toEqual({ save });
  });

  it("refuses text that is not json", () => {
    expect(importSave("hello")).toHaveProperty("error");
  });

  it("refuses json that is not a save, or has been tampered with", () => {
    expect(importSave("{}")).toHaveProperty("error");
    const tampered = { ...save, player: { ...save.player, morale: 5000 } };
    expect(importSave(JSON.stringify(tampered))).toHaveProperty("error");
  });

  it("refuses very large files", () => {
    expect(importSave("x".repeat(MAX_IMPORT_BYTES + 1))).toHaveProperty("error");
  });
});
