import { describe, expect, it } from "vitest";
import {
  canRetire,
  currentScene,
  nextWeek,
  newGame,
  retire,
  startNextSeason,
  submitChoice,
  submitDrink,
  submitFullTime,
  submitKickOff,
  submitMoment,
  submitTraining,
} from "./game";
import { matchView } from "./matchplay";
import { INTENSITY_IDS, type Position } from "./player";
import { choices, startClub } from "./playthrough";
import { createRng, type Rng } from "./rng";
import { saveSchema, type Save } from "./state";

/**
 * Careers played by someone who presses anything at any time. Whatever they do, the save must
 * stay one that can be opened again, and there must always be a way forward.
 */

/** Every button there is, whether or not it belongs on this screen. */
function press(save: Save, rng: Rng): Save {
  const scene = currentScene(save)?.event.options ?? [];
  const moment = matchView(save)?.moment?.moment.options ?? [];
  const actions: (() => Save)[] = [
    () =>
      submitTraining(save, {
        intensity: rng.pick(INTENSITY_IDS),
        drill: rng.pick([undefined, 0, 3]),
      }),
    () => submitChoice(save, scene.length > 0 ? rng.pick(scene).id : "nothing"),
    () => submitKickOff(save),
    () => submitDrink(save, matchView(save)?.state.timeline[0]?.minute ?? 0),
    () => submitMoment(save, moment.length > 0 ? rng.pick(moment).id : "nothing"),
    () => submitFullTime(save),
    () => nextWeek(save),
    () => startNextSeason(save, rng.pick([save.clubId, ...save.offers, "no-such-club"])),
  ];
  return rng.pick(actions)();
}

/** Anything that would show up on screen as broken. */
const BROKEN = /undefined|NaN|\[object|\{[a-z0-9:]+\}/;

describe("a career played by pressing anything", () => {
  it.each<[Position, number]>([
    ["ST", 1],
    ["GK", 2],
    ["CB", 3],
    ["CM", 4],
  ])("holds together for a %s", (position, seed) => {
    const rng = createRng(seed);
    let save = newGame(choices(position), startClub, seed);
    let still = 0;
    let told = 0;
    for (let i = 0; i < 9000 && save.season < 3; i++) {
      const before = JSON.stringify(save).length;
      const next = press(save, rng);
      // The save that was passed in is never changed.
      if (i % 50 === 0) expect(JSON.stringify(save).length).toBe(before);
      still = next === save ? still + 1 : 0;
      expect(still, `stuck in ${save.phase} ${save.scene?.eventId}`).toBeLessThan(150);
      for (const item of next.feed.slice(-Math.min(next.feedTotal - told, next.feed.length))) {
        if (next.feedTotal > told) expect(JSON.stringify(item)).not.toMatch(BROKEN);
        // What a choice does to somebody is said once.
        if (item.type === "effects") {
          const about = item.items.map((text) => text.replace(/ (thinks|[+-]).*/, ""));
          expect(about).toEqual([...new Set(about)]);
        }
      }
      told = next.feedTotal;
      if (next !== save && i % 7 === 0) {
        const read = saveSchema.safeParse(JSON.parse(JSON.stringify(next)));
        expect(read.error?.issues ?? []).toEqual([]);
      }
      save = next;
    }
    expect(save.season).toBeGreaterThan(0);
  });

  it("can stop at the end, and then nothing changes any more", () => {
    let save = newGame(choices("CB"), startClub, 9);
    save = { ...save, phase: "done", week: 41, scene: null, preseason: null };
    expect(retire(save)).toBe(save);
    const old = { ...save, player: { ...save.player, age: 36 } };
    expect(canRetire(old)).toBe(true);
    const over = retire(old);
    expect(over.phase).toBe("retired");
    const rng = createRng(5);
    for (let i = 0; i < 60; i++) expect(press(over, rng)).toBe(over);
  });
});
